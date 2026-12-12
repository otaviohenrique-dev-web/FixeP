import { extrasDoBanco, extrasParaBanco } from "../db/extras.js";
import { randomUUID } from "node:crypto";
import {
  ITEMS, MAX_COINS, MARKET_MAX_ACTIVE, MARKET_MAX_OPEN, MARKET_CURRENCY_NAME, checkUnitPrice, unitPriceMessage, MARKET_DAYS, MARKET_PAGE,
  cleanFilter, filterItemIds, type MarketPage, type MyListing, type MarketCurrency, type MarketPricesEvent,
} from "@frixep/shared";
import { addItem, canFit, validSlot, type Inventory } from "./inventory.js";
import { bloqueioGm } from "../gm/modoDeus.js";
import type { Db } from "../db/index.js";
import type { Repo } from "../db/repo.js";

/**
 * Mercado dos jogadores: toda a regra e todo o SQL. O item fica em custódia na linha da listagem; cada operação é UMA transação:
 *   listar   = valida o preço POR UNIDADE (shared: checkUnitPrice), calcula o total do lote (unidade x quantidade) e grava a listagem
 *              (unit_price + price = total) + a mochila já sem o item e sem a taxa (4% do total);
 *   comprar  = "reivindica" a listagem (update ... where status='active': só UMA compra ganha) + grava a mochila do comprador;
 *   cancelar / recolher = fecha a listagem + grava a mochila de quem recolheu.
 * A mochila em memória só muda depois que o banco aceitou a reivindicação, e é desfeita se a gravação falhar.
 * Quem chama (ZoneRoom) serializa as operações de um mesmo jogador na fila de salvamento dele (nada grava por cima).
 */
export interface MarketActor { charId: string; name: string; inv: Inventory }
export type MarketResult = { ok: true; msg: string } | { ok: false; error: string };

class Abort extends Error {}
const abort = (m: string): never => { throw new Abort(m); };

interface Row { id: string; seller_id: string; seller_name: string; item_id: string; qty: number; unit_price: number; price: number; currency: string; fee: number; status: string; buyer_name: string | null; expires_ms: string | number; af: string | null; rf: number | null; gm: string | null; gmv: boolean; du: number | null }
const COLS = "id, seller_id, seller_name, item_id, qty, unit_price, price, currency, fee, status, buyer_name, (extract(epoch from expires_at) * 1000)::bigint as expires_ms, af, rf, gm, gmv, du";
/** extras do item da listagem (afixos, refino, gemas), para a ficha no mercado e para devolver o item igual (PD-16) */
const extrasDaLinha = (r: { id: string; item_id: string; af: string | null; rf: number | null; gm: string | null; gmv: boolean; du: number | null }) => extrasDoBanco(r.item_id, r, `mercado:${r.id}`);

export class Market {
  private lastSweep = 0;
  constructor(private db: Db, private repo: Repo, private now: () => number = Date.now, private ttlMs = MARKET_DAYS * 86_400_000) {}

  private iso(ms: number) { return new Date(ms).toISOString(); }

  /** Desfaz a mudança em memória (só quando a gravação falhou depois de a mochila já ter sido alterada). */
  private takeBack(inv: Inventory, did: { coin?: [MarketCurrency, number]; item?: { id: string; qty: number } }) {
    if (did.coin) inv[did.coin[0]] = Math.max(0, Math.min(MAX_COINS, inv[did.coin[0]] - did.coin[1]));
    if (did.item) {
      let left = did.item.qty;
      for (let i = inv.slots.length - 1; i >= 0 && left > 0; i--) {
        const s = inv.slots[i];
        if (s && s.id === did.item.id) { const t = Math.min(left, s.qty); s.qty -= t; left -= t; if (s.qty <= 0) inv.slots[i] = null; }
      }
    }
  }

  private async persist(q: Parameters<Parameters<Db["tx"]>[0]>[0]["query"], a: MarketActor) {
    await this.repo.writeInventoryTx(q, a.charId, this.repo.inventoryRows(a.inv));
  }

  /** Roda `body` numa transação; Abort vira erro amigável (e desfaz o banco), qualquer outra falha vira erro genérico. */
  private async run(body: (q: Parameters<Parameters<Db["tx"]>[0]>[0]["query"]) => Promise<MarketResult>): Promise<MarketResult> {
    try {
      return await this.db.tx(({ query: q }) => body(q));
    } catch (e) {
      if (e instanceof Abort) return { ok: false, error: e.message };
      console.error("[mercado] falha:", (e as Error).message);
      return { ok: false, error: "O mercado não respondeu. Tente de novo." };
    }
  }

  // ---------------------------------------------------------------- listar
  /** `unitPrice` é o preço de UMA unidade (inteiro); o total do lote (unitPrice x qty) e a taxa saem dele aqui, nunca do cliente. */
  async list(a: MarketActor, slot: unknown, qty: unknown, unitPrice: unknown, currencyRaw: unknown = "iron"): Promise<MarketResult> {
    const cur: MarketCurrency = currencyRaw === "obols" ? "obols" : "iron";
    if (currencyRaw !== undefined && currencyRaw !== "iron" && currencyRaw !== "obols") return { ok: false, error: "Moeda inválida." };
    const cn = MARKET_CURRENCY_NAME[cur];
    if (!validSlot(slot)) return { ok: false, error: "Espaço inválido." };
    const st0 = a.inv.slots[slot];
    if (!st0 || !ITEMS[st0.id]) return { ok: false, error: "Espaço vazio." };
    const travado = bloqueioGm(st0); // item do Modo Deus não vai ao mercado
    if (travado) return { ok: false, error: travado };
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > st0.qty) return { ok: false, error: "Quantidade inválida." };
    const pc = checkUnitPrice(st0.id, qty, unitPrice, cur); // inteiro seguro, entre o mínimo e o teto por unidade; total <= teto da moeda (sem estouro)
    if (!pc.ok) return { ok: false, error: unitPriceMessage(pc, cur) };
    const { unit, total, fee } = pc;
    if (a.inv[cur] < fee) return { ok: false, error: `${cn} insuficientes para a taxa de listagem (${fee}).` };
    const id = randomUUID();
    return this.run(async (q) => {
      await q("select pg_advisory_xact_lock(hashtext($1))", [`mk:${a.charId}`]);
      const c = (await q<{ act: string; open: string }>("select count(*) filter (where status = 'active')::text as act, count(*) filter (where status in ('active','sold'))::text as open from market_listings where seller_id = $1", [a.charId])).rows[0];
      if (Number(c.act) >= MARKET_MAX_ACTIVE) abort(`Você já tem ${MARKET_MAX_ACTIVE} listagens ativas.`);
      if (Number(c.open) >= MARKET_MAX_OPEN) abort("Recolha suas vendas e itens vencidos antes de listar mais.");
      // a mochila pode ter mudado enquanto esperava: confere de novo, em seguida aplica (tudo síncrono, sem espera no meio)
      const st = a.inv.slots[slot];
      if (!st || st.id !== st0.id || st.qty < qty || a.inv[cur] < fee) abort("A mochila mudou. Tente de novo.");
      const itemId = st!.id;
      const ex = extrasParaBanco(st!); // afixos, refino e gemas vão junto para a listagem (PD-16)
      const exMem = { af: st!.af, rf: st!.rf, gm: st!.gm, gmv: !!st!.gmv, du: st!.du };
      st!.qty -= qty;
      if (st!.qty <= 0) a.inv.slots[slot] = null;
      a.inv[cur] -= fee;
      try {
        await q("insert into market_listings (id, seller_id, seller_name, item_id, qty, unit_price, price, currency, fee, expires_at, af, rf, gm, gmv, du) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)", [id, a.charId, a.name, itemId, qty, unit, total, cur, fee, this.iso(this.now() + this.ttlMs), ex.af, ex.rf, ex.gm, ex.gmv, ex.du]);
        await this.persist(q, a);
      } catch (e) {
        addItem(a.inv, itemId, qty, exMem.af, exMem.rf, exMem.gm, exMem.gmv, exMem.du); a.inv[cur] += fee; // devolve na memória, com os extras
        throw e;
      }
      return { ok: true as const, msg: `${ITEMS[itemId].name}${qty > 1 ? ` x${qty}` : ""} à venda: ${unit.toLocaleString("pt-BR")} ${cn}${qty > 1 ? ` cada, total ${total.toLocaleString("pt-BR")}` : ""} (taxa: ${fee}).` };
    });
  }

  // ---------------------------------------------------------------- comprar
  async buy(a: MarketActor, id: unknown): Promise<MarketResult> {
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Listagem inválida." };
    return this.run(async (q) => {
      const now = this.iso(this.now());
      // reivindica: só UMA compra consegue virar 'sold' (as outras veem 0 linhas e perdem com a mensagem abaixo)
      const got = (await q<{ id: string; item_id: string; qty: number; unit_price: number; price: number; currency: MarketCurrency; seller_id: string; af: string | null; rf: number | null; gm: string | null; gmv: boolean; du: number | null }>(
        "update market_listings set status = 'sold', buyer_id = $2, buyer_name = $3, sold_at = $4 where id = $1 and status = 'active' and expires_at > $4 and seller_id <> $2 returning id, item_id, qty, unit_price, price, currency, seller_id, af, rf, gm, gmv, du", [id, a.charId, a.name, now])).rows;
      if (!got.length) {
        const r = (await q<{ status: string; seller_id: string; expires_ms: string }>("select status, seller_id, (extract(epoch from expires_at)*1000)::bigint as expires_ms from market_listings where id = $1", [id])).rows[0];
        if (r && r.seller_id === a.charId) abort("Você não pode comprar a própria listagem.");
        abort(r && r.status === 'active' ? "Essa listagem expirou." : "Alguém foi mais rápido: essa listagem não está mais à venda.");
      }
      const l = got[0]!;
      if (a.inv[l.currency] < l.price) abort(`${MARKET_CURRENCY_NAME[l.currency]} insuficientes (precisa de ${l.price.toLocaleString("pt-BR")}).`);
      if (!canFit(a.inv, l.item_id, l.qty)) abort("Mochila cheia.");
      a.inv[l.currency] -= l.price;
      { const x = extrasDaLinha(l); addItem(a.inv, l.item_id, l.qty, x.af, x.rf, x.gm, !!x.gmv, x.du); } // com afixos, refino e gemas (PD-16)
      try { await this.persist(q, a); } catch (e) { this.takeBack(a.inv, { item: { id: l.item_id, qty: l.qty } }); a.inv[l.currency] += l.price; throw e; }
      // a compra é do LOTE INTEIRO: paga-se o total gravado (price), igual ao que a listagem mostrava
      return { ok: true as const, msg: `Comprou ${ITEMS[l.item_id].name}${l.qty > 1 ? ` x${l.qty}` : ""} por ${l.price.toLocaleString("pt-BR")} ${MARKET_CURRENCY_NAME[l.currency]}${l.qty > 1 ? ` (${l.unit_price * l.qty !== l.price ? "≈ " : ""}${l.unit_price.toLocaleString("pt-BR")} cada)` : ""}.` };
    });
  }

  // ---------------------------------------------------------------- cancelar / recolher o item (listagem ativa ou vencida)
  async cancel(a: MarketActor, id: unknown): Promise<MarketResult> {
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Listagem inválida." };
    return this.run(async (q) => {
      const got = (await q<{ id: string; item_id: string; qty: number; af: string | null; rf: number | null; gm: string | null; gmv: boolean; du: number | null }>("update market_listings set status = 'closed', closed_at = $3 where id = $1 and seller_id = $2 and status = 'active' returning id, item_id, qty, af, rf, gm, gmv", [id, a.charId, this.iso(this.now())])).rows;
      if (!got.length) abort("Essa listagem não está mais ativa.");
      const l = got[0]!;
      if (!canFit(a.inv, l.item_id, l.qty)) abort("Mochila cheia: abra espaço para receber o item.");
      { const x = extrasDaLinha(l); addItem(a.inv, l.item_id, l.qty, x.af, x.rf, x.gm, !!x.gmv, x.du); } // com afixos, refino e gemas (PD-16)
      try { await this.persist(q, a); } catch (e) { this.takeBack(a.inv, { item: { id: l.item_id, qty: l.qty } }); throw e; }
      return { ok: true as const, msg: `${ITEMS[l.item_id].name}${l.qty > 1 ? ` x${l.qty}` : ""} voltou para a mochila.` };
    });
  }

  // ---------------------------------------------------------------- recolher os tostões de uma venda
  async claim(a: MarketActor, id: unknown): Promise<MarketResult> {
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Listagem inválida." };
    return this.run(async (q) => {
      const cur = (await q<{ price: number; currency: MarketCurrency }>("select price, currency from market_listings where id = $1 and seller_id = $2 and status = 'sold'", [id, a.charId])).rows[0];
      if (!cur) abort("Não há nada a recolher nessa venda.");
      if (a.inv[cur!.currency] + cur!.price > MAX_COINS) abort(`Saldo cheio de ${MARKET_CURRENCY_NAME[cur!.currency].toLowerCase()}.`);
      const got = (await q<{ price: number; currency: MarketCurrency }>("update market_listings set status = 'closed', closed_at = $3 where id = $1 and seller_id = $2 and status = 'sold' returning price, currency", [id, a.charId, this.iso(this.now())])).rows;
      if (!got.length) abort("Essa venda já foi recolhida.");
      const price = got[0]!.price, cc = got[0]!.currency;
      a.inv[cc] += price;
      try { await this.persist(q, a); } catch (e) { this.takeBack(a.inv, { coin: [cc, price] }); throw e; }
      return { ok: true as const, msg: `Recolheu ${price.toLocaleString("pt-BR")} ${MARKET_CURRENCY_NAME[cc]} da venda.` };
    });
  }

  /** Recolhe tudo que está pronto: dinheiro das vendas e itens de listagens vencidas (um a um; para quando a mochila enche). */
  async claimAll(a: MarketActor): Promise<MarketResult> {
    const mine = await this.mine(a.charId);
    const coins: Record<MarketCurrency, number> = { iron: 0, obols: 0 };
    let items = 0, stop = "";
    for (const l of mine) {
      if (l.status === "sold") { const r = await this.claim(a, l.id); if (r.ok) coins[l.currency] += l.price; else { stop = r.error; if (/cheio/i.test(r.error)) break; } }
      else if (l.status === "expired") { const r = await this.cancel(a, l.id); if (r.ok) items++; else { stop = r.error; if (/cheio/i.test(r.error)) break; } }
    }
    if (!coins.iron && !coins.obols && !items) return { ok: false, error: stop || "Nada a recolher." };
    return { ok: true, msg: `Recolhido: ${[coins.iron ? `${coins.iron.toLocaleString("pt-BR")} Tostões` : "", coins.obols ? `${coins.obols.toLocaleString("pt-BR")} Óbolos` : "", items ? `${items} item(ns)` : ""].filter(Boolean).join(" e ")}.${stop ? " " + stop : ""}` };
  }

  // ---------------------------------------------------------------- consultas
  async mine(charId: string): Promise<MyListing[]> {
    const now = this.now();
    const { rows } = await this.db.query<Row>(`select ${COLS} from market_listings where seller_id = $1 and status in ('active','sold') order by created_at desc limit 100`, [charId]);
    return rows.map((r) => {
      const exp = Number(r.expires_ms);
      const status = r.status === "sold" ? "sold" : exp <= now ? "expired" : "active";
      return { id: r.id, itemId: r.item_id, qty: r.qty, unit: r.unit_price, price: r.price, currency: r.currency as MarketCurrency, fee: r.fee, status, expiresAt: exp, buyer: r.buyer_name ?? undefined, ...extrasDaLinha(r) } as MyListing;
    });
  }

  async browse(rawFilter: unknown, viewerCharId: string): Promise<MarketPage> {
    void this.sweep();
    const f = cleanFilter(rawFilter);
    const ids = filterItemIds(f);
    if (!ids.length) return { items: [], page: 0, pages: 1, total: 0 };
    const now = this.iso(this.now());
    // preço, ordenação e faixa de preço são POR UNIDADE (o total do lote vem junto só para mostrar)
    const order = f.sort === "price_asc" ? "unit_price asc, price asc, created_at asc" : f.sort === "price_desc" ? "unit_price desc, price desc, created_at asc" : f.sort === "rarity" ? "array_position($1::text[], item_id), unit_price asc, price asc" : "created_at desc";
    const where = "status = 'active' and expires_at > $2 and item_id = any($1::text[]) and unit_price >= $3 and unit_price <= $4 and ($5 = 'all' or currency = $5)";
    const args = [ids, now, f.minPrice, f.maxPrice, f.currency];
    const total = Number((await this.db.query<{ n: string }>(`select count(*)::text as n from market_listings where ${where}`, args)).rows[0].n);
    const pages = Math.max(1, Math.ceil(total / MARKET_PAGE));
    const page = Math.min(f.page, pages - 1);
    const { rows } = await this.db.query<Row>(`select ${COLS} from market_listings where ${where} order by ${order} limit ${MARKET_PAGE} offset ${page * MARKET_PAGE}`, args);
    return { items: rows.map((r) => ({ id: r.id, itemId: r.item_id, qty: r.qty, unit: r.unit_price, price: r.price, currency: r.currency as MarketCurrency, seller: r.seller_name, expiresAt: Number(r.expires_ms), mine: r.seller_id === viewerCharId, ...extrasDaLinha(r) })), page, pages, total };
  }

  /** Janela de preços do formulário de venda: listagens ativas de UM item e UMA moeda, pelo preço por unidade (unit_price, o que o vendedor definiu).
   *  Devolve as 30 mais baratas e o mais caro (a consulta ordena no banco com a mesma regra de shared/mercado_precos.ts). */
  async prices(itemIdRaw: unknown, currencyRaw: unknown, viewerCharId: string): Promise<MarketPricesEvent | null> {
    if (typeof itemIdRaw !== "string" || !ITEMS[itemIdRaw]) return null;
    if (currencyRaw !== "iron" && currencyRaw !== "obols") return null;
    const cur: MarketCurrency = currencyRaw;
    const now = this.iso(this.now());
    const where = "status = 'active' and expires_at > $1 and item_id = $2 and currency = $3";
    const args = [now, itemIdRaw, cur];
    const total = Number((await this.db.query<{ n: string }>(`select count(*)::text as n from market_listings where ${where}`, args)).rows[0].n);
    const { rows } = await this.db.query<{ id: string; seller_id: string; seller_name: string; qty: number; price: number; unit_price: number }>(
      `select id, seller_id, seller_name, qty, price, unit_price from market_listings where ${where} order by unit_price asc, price asc, created_at asc, id asc limit 30`, args);
    const dear = (await this.db.query<{ unit_price: number | null }>(`select max(unit_price) as unit_price from market_listings where ${where}`, args)).rows[0];
    return {
      itemId: itemIdRaw,
      currency: cur,
      total,
      cheapest: rows.length ? rows[0].unit_price : null,
      dearest: dear?.unit_price != null ? Number(dear.unit_price) : null,
      rows: rows.map((r) => ({ id: r.id, qty: r.qty, price: r.price, currency: cur, unit: r.unit_price, seller: r.seller_name, mine: r.seller_id === viewerCharId })),
    };
  }

  /** Limpeza preguiçosa (no máximo 1x por hora): apaga listagens encerradas há mais de 3 dias. */
  async sweep(): Promise<void> {
    const t = this.now();
    if (t - this.lastSweep < 3_600_000) return;
    this.lastSweep = t;
    try { await this.db.query("delete from market_listings where status = 'closed' and closed_at < $1", [this.iso(t - 3 * 86_400_000)]); } catch (e) { console.error("[mercado] limpeza falhou:", (e as Error).message); }
  }
}
