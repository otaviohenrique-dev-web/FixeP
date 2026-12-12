// Teste da migração 029 (preço por unidade do mercado), PGlite em memória: converte as listagens que JÁ EXISTEM (preço antigo = total do lote)
// sem mexer no total, na taxa, no status nem no prazo gravado. Volta o esquema ao anterior (sem unit_price), grava listagens "antigas" só com
// o total e roda o arquivo SQL da migração de verdade; depois confere o arredondamento e o que o comprador paga e o vendedor recolhe.
// Uso (em packages/server): npx tsx test/market-migracao.unit.ts
process.env.PGLITE_DIR = "memory";
process.env.NODE_ENV = "test";

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { emptyInventory, addItem } from "../src/game/inventory.js";
import { Market, type MarketActor } from "../src/game/market.js";
import { openDb } from "../src/db/index.js";
import { Repo } from "../src/db/repo.js";

const results: boolean[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`);
};

const db = await openDb();
const repo = new Repo(db);
const DAY = 86_400_000;
let clock = 1_800_000_000_000;
const market = new Market(db, repo, () => clock);

const mkActor = async (iron: number): Promise<MarketActor> => {
  const name = "Mg" + Math.random().toString(36).slice(2, 8);
  const acc = await repo.upsertAccount("guest", randomUUID(), name);
  const r = await repo.createCharacter(acc.id, name, "warrior");
  if (!r.ok) throw new Error("personagem");
  const inv = emptyInventory();
  inv.iron = iron;
  await repo.saveInventory(r.character.id, inv);
  return { charId: r.character.id, name, inv };
};

console.log("\n== Esquema antigo: sem unit_price, só o preço total ==");
await db.exec("alter table market_listings drop column unit_price"); // a restrição (>= 1) cai junto
const colunas = async () => (await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_name = 'market_listings'")).rows.map((r) => r.column_name);
check("sem a coluna unit_price (esquema anterior à migração)", !(await colunas()).includes("unit_price"));

const vend = await mkActor(1_000_000);
const MAT = "mat_couro_curtido";
interface Caso { nome: string; qty: number; total: number; unit: number; cur?: "iron" | "obols"; status?: "active" | "sold" | "closed"; dias?: number; aprox: boolean }
const casos: Caso[] = [
  { nome: "avulso", qty: 1, total: 1000, unit: 1000, aprox: false },
  { nome: "lote exato", qty: 4, total: 4000, unit: 1000, aprox: false },
  { nome: "1.000 por 24 (41,67)", qty: 24, total: 1000, unit: 42, aprox: true },
  { nome: "100 por 3 (33,33)", qty: 3, total: 100, unit: 33, aprox: true },
  { nome: "25 por 2 (12,5: meio para cima)", qty: 2, total: 25, unit: 13, aprox: true },
  { nome: "25 por 999 (0,025: nunca abaixo de 1)", qty: 999, total: 25, unit: 1, aprox: true },
  { nome: "teto por 7", qty: 7, total: 99_999_999, unit: 14_285_714, aprox: true },
  { nome: "Óbolos 100 por 3", qty: 3, total: 100, unit: 33, cur: "obols", aprox: true },
  { nome: "vendida a recolher (1.000 por 24)", qty: 24, total: 1000, unit: 42, status: "sold", aprox: true },
  { nome: "encerrada (histórico)", qty: 10, total: 500, unit: 50, status: "closed", aprox: false },
  { nome: "vencida (prazo já passou)", qty: 5, total: 250, unit: 50, dias: -2, aprox: false },
  { nome: "prazo antigo de 7 dias (faltam 3)", qty: 2, total: 80, unit: 40, dias: 3, aprox: false },
];
const ids: string[] = [];
for (const c of casos) {
  const id = randomUUID();
  ids.push(id);
  const exp = new Date(clock + (c.dias ?? 3) * DAY).toISOString();
  await db.query(
    "insert into market_listings (id, seller_id, seller_name, item_id, qty, price, currency, fee, status, expires_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    [id, vend.charId, vend.name, MAT, c.qty, c.total, c.cur ?? "iron", Math.max(1, Math.round(c.total * 0.04)), c.status ?? "active", exp]);
}
const snap = async () => (await db.query<Record<string, unknown>>("select id, qty, price, fee, currency, status, (extract(epoch from expires_at) * 1000)::bigint::text as exp from market_listings order by id")).rows;
const antes = JSON.stringify(await snap());

console.log("\n== Aplica o arquivo da migração 029 ==");
const sql = await readFile(fileURLToPath(new URL("../migrations/029_mercado_preco_unitario.sql", import.meta.url)), "utf8");
await db.tx(async (t) => { await t.exec(sql); });
check("a coluna unit_price existe", (await colunas()).includes("unit_price"));
const depois = (await db.query<{ id: string; unit_price: number; qty: number; price: number }>("select id, unit_price, qty, price from market_listings")).rows;
const porId = new Map(depois.map((r) => [r.id, r]));
for (let i = 0; i < casos.length; i++) {
  const c = casos[i], r = porId.get(ids[i])!;
  check(`${c.nome}: preço por unidade = ${c.unit} (total / quantidade, arredondado ao mais próximo, mínimo 1)`, r.unit_price === c.unit, `${r.unit_price}`);
}
check("o total (price), a taxa, a moeda, o status e o prazo gravado NÃO mudaram em nenhuma listagem", JSON.stringify(await snap()) === antes);
check("a coluna é obrigatória e não aceita zero (restrição >= 1)", await (async () => {
  const f1 = await db.query("insert into market_listings (id, seller_id, seller_name, item_id, qty, price, currency, fee, expires_at) values ($1,$2,$3,$4,1,100,'iron',4,now())", [randomUUID(), vend.charId, vend.name, MAT]).then(() => false, () => true);
  const f2 = await db.query("update market_listings set unit_price = 0 where id = $1", [ids[0]]).then(() => false, () => true);
  return f1 && f2;
})());
check("só as listagens de total não múltiplo da quantidade têm unit_price x qty diferente do total (a tela mostra ≈)", casos.every((c, i) => { const r = porId.get(ids[i])!; return (r.unit_price * r.qty !== r.price) === c.aprox; }));

console.log("\n== O servidor novo lê as listagens antigas sem mudar valores ==");
const mine = await market.mine(vend.charId);
const m24 = mine.find((m) => m.id === ids[2])!;
check("minhas listagens: unidade aproximada e total exato (1.000)", m24.unit === 42 && m24.price === 1000 && m24.qty === 24);
check("o prazo antigo é mantido (faltam exatamente 3 dias)", mine.find((m) => m.id === ids[11])!.expiresAt === clock + 3 * DAY);
check("a vencida continua vencida", mine.find((m) => m.id === ids[10])!.status === "expired");
const pag = await market.browse({ q: "Couro", currency: "iron", sort: "price_asc" }, "");
check("a busca ordena pela unidade (inclui as antigas) e mostra o total exato", pag.items.length >= 5 && pag.items.every((i, k, a) => k === 0 || a[k - 1].unit <= i.unit) && pag.items.find((i) => i.id === ids[2])?.price === 1000);

const comp = await mkActor(5000);
const f0 = comp.inv.iron;
const rb = await market.buy(comp, ids[2]);
check("comprar a listagem antiga de 24 cobra EXATAMENTE o total de antes (1.000), não 24 x 42", rb.ok && f0 - comp.inv.iron === 1000 && comp.inv.slots.some((s) => s?.id === MAT && s.qty === 24), JSON.stringify(rb));
const dono = vend.inv.iron;
const rc = await market.claim(vend, ids[2]);
check("o vendedor recolhe exatamente o total gravado (1.000)", rc.ok && vend.inv.iron === dono + 1000, JSON.stringify(rc));
const f1 = comp.inv.iron;
const rb2 = await market.buy(comp, ids[3]);
check("a de 100 por 3 também: paga 100 (não 3 x 33 = 99)", rb2.ok && f1 - comp.inv.iron === 100, JSON.stringify(rb2));
const vendida = await market.claim(vend, ids[8]);
check("a venda antiga já feita (a recolher) paga o total de antes (1.000)", vendida.ok && /1\.000/.test(vendida.msg), JSON.stringify(vendida));

await db.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passaram`);
process.exit(failed ? 1 : 0);
