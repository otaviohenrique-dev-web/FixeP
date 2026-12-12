// DURABILIDADE (unitário): perda por queda, estados de cor, quebra remove bônus, reparo e custo, persistência.
// Uso: npx tsx test/durabilidade.unit.ts  (a partir de packages/server)
process.env.PGLITE_DIR = "memory";
process.env.NODE_ENV = "test";
import { randomUUID } from "node:crypto";
import {
  ITEMS, PERDA_QUEDA, DU_AMARELO, DU_VERMELHO, estadoDu, duValido, custoReparo, gearBonuses, RARITIES, familiasArma, aplicarSets, type EquipSlot,
} from "@frixep/shared";
import { emptyInventory, addItem, equipFromSlot, unequip, bonuses, snapshot, equipAtivo, setEquipDu } from "../src/game/inventory.js";
import { perderDurabilidadeQueda, repararItens } from "../src/game/durabilidade.js";
import { openDb } from "../src/db/index.js";
import { Repo } from "../src/db/repo.js";

let falhas = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };

const ARMA = `${familiasArma("warrior")[0]}_epic`;
const ARMADURA = "warrior_armor_rare";
function veste() {
  const inv = emptyInventory();
  addItem(inv, ARMA, 1, []); addItem(inv, ARMADURA, 1, ["vigor"]);
  equipFromSlot(inv, 0, 99, "warrior"); equipFromSlot(inv, 1, 99, "warrior");
  inv.iron = 100000;
  return inv;
}

console.log("== Estados e valores");
check("ausente/inválido = 100%", duValido(undefined) === 100 && duValido("x") === 100 && duValido(1.5) === 100 && duValido(-5) === 0 && duValido(500) === 100);
check("amarelo em <=20, vermelho em <=15, quebrado em 0", estadoDu(100) === "ok" && estadoDu(21) === "ok" && estadoDu(DU_AMARELO) === "amarelo" && estadoDu(16) === "amarelo" && estadoDu(DU_VERMELHO) === "vermelho" && estadoDu(1) === "vermelho" && estadoDu(0) === "quebrado");

console.log("\n== Perda por queda");
{
  const inv = veste();
  check("equipou arma e armadura", !!inv.equip.weapon && !!inv.equip.armor);
  const r = perderDurabilidadeQueda(inv);
  check("cada peça vestida perde PERDA_QUEDA", r.gastas.length === 2 && inv.equipDu?.weapon === 100 - PERDA_QUEDA && inv.equipDu?.armor === 100 - PERDA_QUEDA);
  check("peça fora do corpo (mochila) não gasta", (() => { addItem(inv, "warrior_helmet_common", 1); return inv.slots.every((s) => !s || s.du === undefined); })());
  check("a fotografia enviada ao cliente leva a durabilidade", snapshot(inv).equipDu?.weapon === 100 - PERDA_QUEDA);
  inv.equipGmv = { weapon: true };
  setEquipDu(inv, "weapon", undefined);
  const r2 = perderDurabilidadeQueda(inv);
  check("item do GM (vinculado) não gasta", !r2.gastas.includes("weapon") && inv.equipDu?.weapon === undefined);
  // levar até quebrar
  const inv3 = veste();
  let quebrou: EquipSlot[] = [];
  for (let i = 0; i < 20 && !quebrou.length; i++) quebrou = perderDurabilidadeQueda(inv3).quebradas;
  check("chega a 0 e avisa a quebra, sem passar de 0", quebrou.length === 2 && perderDurabilidadeQueda(inv3).gastas.length === 0);
  check("a peça que chega a 0 some do slot, sem sobrar extras", !inv3.equip.weapon && !inv3.equip.armor && inv3.equipDu?.armor === undefined);
}

console.log("\n== Quebra remove todos os bônus");
{
  const inv = veste();
  const cheio = bonuses(inv, "warrior");
  check("peça intacta dá bônus", cheio.hp > 0 || cheio.dmgPct > 0);
  inv.equipRf = { weapon: 3, armor: 3 };
  setEquipDu(inv, "armor", 0); setEquipDu(inv, "weapon", 0);
  const b = bonuses(inv, "warrior");
  check("tudo quebrado: stats, afixos, refino e kit zerados", b.hp === 0 && b.dmgPct === 0 && b.dr === 0 && b.af.reflect === 0, JSON.stringify({ hp: b.hp, dmg: b.dmgPct, dr: b.dr }));
  check("equipAtivo tira a peça quebrada (set não conta)", equipAtivo(inv).armor === null && equipAtivo(inv).weapon === null && inv.equip.armor === ARMADURA);
  setEquipDu(inv, "armor", 1);
  check("peça com 1% ainda dá bônus; volta a valer ao consertar", bonuses(inv, "warrior").hp > 0);
  void gearBonuses; void aplicarSets;
}

console.log("\n== Durabilidade viaja com o item");
{
  const inv = veste();
  perderDurabilidadeQueda(inv);
  const du = inv.equipDu!.armor!;
  unequip(inv, "armor");
  check("desequipar leva a durabilidade para a mochila", inv.slots.some((s) => s?.id === ARMADURA && s.du === du) && inv.equipDu?.armor === undefined);
  const idx = inv.slots.findIndex((s) => s?.id === ARMADURA);
  equipFromSlot(inv, idx, 99, "warrior");
  check("equipar traz a durabilidade de volta", inv.equipDu?.armor === du);
}

console.log("\n== Custo e reparo");
{
  check("custo cresce com o dano", custoReparo(90, "armor", "rare")! < custoReparo(50, "armor", "rare")! && custoReparo(100, "armor", "rare") === null);
  check("custo cresce com a raridade (mesmo dano)", RARITIES.every((r, i) => i === 0 || custoReparo(50, "armor", r)! >= custoReparo(50, "armor", RARITIES[i - 1])!) && custoReparo(50, "armor", "ancestral")! > custoReparo(50, "armor", "common")!);
  check("poção e material não têm reparo", custoReparo(10, "potion", "common") === null && custoReparo(10, "material", "common") === null);
  const inv = veste();
  for (let i = 0; i < 3; i++) perderDurabilidadeQueda(inv);
  const ferro = inv.iron;
  const custoEsperado = custoReparo(inv.equipDu!.armor, "armor", ITEMS[ARMADURA].rarity)!;
  const r = repararItens(inv, { origem: "equip", slot: "armor" });
  check("consertar uma peça cobra o custo e leva a 100%", r.ok && inv.iron === ferro - custoEsperado && inv.equipDu?.armor === undefined && inv.equipDu?.weapon === 100 - 3 * PERDA_QUEDA, JSON.stringify(r));
  const sem = emptyInventory(); sem.equip.armor = ARMADURA; setEquipDu(sem, "armor", 40); sem.iron = 3;
  const rs = repararItens(sem, { origem: "equip", slot: "armor" });
  check("sem Tostões suficientes não conserta nem cobra", !rs.ok && sem.iron === 3 && sem.equipDu?.armor === 40);
  check("pedido inválido é recusado", !repararItens(inv, { origem: "mochila", slot: 999 }).ok && !repararItens(inv, { origem: "equip", slot: "anel" }).ok && !repararItens(inv, {}).ok);
  const mo = veste(); addItem(mo, "warrior_boots_common", 1); mo.slots[0]!.du = 30;
  perderDurabilidadeQueda(mo);
  const t = repararItens(mo, { todos: true });
  check("consertar tudo pega vestido e mochila e zera os avisos", t.ok && mo.slots[0]!.du === undefined && !mo.equipDu?.weapon && !mo.equipDu?.armor && snapshot(mo).equipDu && Object.keys(snapshot(mo).equipDu!).length === 0, JSON.stringify(t));
  check("nada danificado: recusa", !repararItens(mo, { todos: true }).ok);
  const quebrada = veste(); setEquipDu(quebrada, "weapon", 0);
  check("peça quebrada volta a dar bônus depois de consertada", bonuses(quebrada, "warrior").dmgPct < bonuses((() => { repararItens(quebrada, { origem: "equip", slot: "weapon" }); return quebrada; })(), "warrior").dmgPct || ITEMS[ARMA].dmgPct === undefined);
}

console.log("\n== Persistência");
{
  const db = await openDb(); const repo = new Repo(db);
  const acct = await repo.upsertAccount("guest", randomUUID(), "Dura");
  const c = await repo.createCharacter(acct.id, "Dura" + Math.random().toString(36).slice(2, 7), "warrior");
  if (!c.ok) throw new Error("sem personagem");
  const inv = veste();
  perderDurabilidadeQueda(inv); perderDurabilidadeQueda(inv);
  addItem(inv, "warrior_boots_common", 1); inv.slots[0]!.du = 12;
  await db.tx(async (t) => repo.writeInventoryTx(t.query, c.character.id, repo.inventoryRows(inv)));
  const re = await repo.loadInventory(c.character.id);
  check("equipado e mochila voltam com a durabilidade", re.equipDu?.weapon === 100 - 2 * PERDA_QUEDA && re.equipDu?.armor === 100 - 2 * PERDA_QUEDA && re.slots.find((s) => s?.id === "warrior_boots_common")?.du === 12);
  const re2 = await repo.loadInventory(c.character.id);
  check("peça intacta não grava valor (100% = ausente)", !("du" in (re2.slots.find((s) => s && s.id !== "warrior_boots_common") ?? {})));
  await db.close();
}

console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo");
process.exit(falhas ? 1 : 0);
