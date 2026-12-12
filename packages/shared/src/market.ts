import { ITEMS, RARITIES, rarityIndex, type ItemKind, type Rarity } from "./items";
import { itemValue } from "./economy";
import type { CharClass } from "./index";

/**
 * Mercado dos jogadores (o leiloeiro). Inspirado no mercado do Albion Online:
 *  - o vendedor põe o item (ou uma pilha) à venda definindo o preço de UMA UNIDADE (em Tostões de Ferro ou Óbolos de Sangue); o servidor
 *    calcula o total do lote (unidade x quantidade). O item sai da mochila e fica em CUSTÓDIA no servidor;
 *  - o comprador leva o LOTE INTEIRO (não há compra parcial) e paga o total;
 *  - cobra-se só uma TAXA DE LISTAGEM (percentual do TOTAL do lote, não reembolsável); o resto do lucro é todo do vendedor (sem taxa de venda);
 *  - a listagem expira e o item volta; o dinheiro das vendas fica guardado até o vendedor recolher (mesmo que estivesse offline).
 */
export const MARKET_FEE_PCT = 4; // % do total do lote, cobrado ao listar e nunca devolvido (também desencoraja listagens-fantasma)
export const MARKET_DAYS = 30; // duração de uma NOVA listagem (as antigas mantêm o prazo que já estava gravado: migração 029 não mexe em expires_at)
export const MARKET_MAX_ACTIVE = 20; // listagens ativas por jogador
export const MARKET_MAX_OPEN = 40; // ativas + vendas ainda não recolhidas por jogador
export const MARKET_MIN_PRICE = 25; // piso do TOTAL do lote (nas duas moedas): com 4% a taxa é exatamente 1, então a % cobrada é fiel
export const MARKET_MAX_PRICE = 99_999_999; // teto do TOTAL do lote (tostões); o do preço por unidade deriva dele (maxUnitPrice)
export type MarketCurrency = "iron" | "obols";
/** Qualquer item pode ser vendido em Tostões ou em Óbolos de Sangue (a moeda rara: ideal para itens míticos e lendários). Limites do TOTAL do lote, por moeda. */
export const MARKET_PRICE: Record<MarketCurrency, { min: number; max: number }> = { iron: { min: MARKET_MIN_PRICE, max: MARKET_MAX_PRICE }, obols: { min: MARKET_MIN_PRICE, max: 99_999 } };
/** Preço mínimo de um item = metade do valor médio de mercado (x quantidade), nunca abaixo do piso: vender mais barato que isso nem cobriria a taxa e o comerciante já paga ~35%. É o mínimo do TOTAL do lote. */
export const MARKET_MIN_RATIO = 0.5;
export const minListingPrice = (id: string, qty: number, cur: MarketCurrency = "iron") =>
  cur === "obols" ? MARKET_PRICE.obols.min : Math.max(MARKET_PRICE.iron.min, Math.ceil(itemValue(id) * Math.max(1, qty) * MARKET_MIN_RATIO));
export const MARKET_CURRENCY_NAME: Record<MarketCurrency, string> = { iron: "Tostões", obols: "Óbolos" };
export const MARKET_PAGE = 8; // listagens por página
/** Taxa = MARKET_FEE_PCT % do TOTAL do lote, arredondada para o tostão (o piso de preço garante que nunca fica abaixo de 1 distorcendo a %). */
export const listingFee = (total: number) => Math.max(1, Math.round((total * MARKET_FEE_PCT) / 100));

// ------------------------------------------------------------ preço por unidade
const wholeQty = (qty: number) => Math.max(1, Math.floor(Number.isFinite(qty) ? qty : 1));
/** Menor preço por unidade aceito para `qty` unidades: o menor inteiro cujo total (x qty) ainda cobre o mínimo do lote (metade do valor médio, piso de 25 no total). */
export const minUnitPrice = (id: string, qty: number, cur: MarketCurrency = "iron") => {
  const q = wholeQty(qty);
  return Math.max(1, Math.ceil(minListingPrice(id, q, cur) / q));
};
/** Maior preço por unidade: o teto do TOTAL do lote dividido pela quantidade (para baixo). Garante unidade x qty <= teto: o total nunca estoura (nem o inteiro do banco). */
export const maxUnitPrice = (qty: number, cur: MarketCurrency = "iron") => Math.floor(MARKET_PRICE[cur].max / wholeQty(qty));

export type UnitPriceWhy = "invalid" | "low" | "high" | "none";
export type UnitPriceCheck =
  | { ok: true; unit: number; total: number; fee: number; net: number; min: number; max: number }
  | { ok: false; why: UnitPriceWhy; min: number; max: number };
/**
 * A regra única do preço de venda (o servidor decide com ela; o formulário mostra o mesmo resultado ao vivo):
 *  - `unit` precisa ser um inteiro seguro >= 1 (sem fração, texto, NaN ou Infinity);
 *  - entre `min` e `max` por unidade (mínimo e teto do total do lote, ver minUnitPrice e maxUnitPrice);
 *  - total = unit x qty (inteiro, <= teto da moeda), taxa = listingFee(total), líquido = total - taxa
 *    (a taxa sai da carteira ao listar; ao vender o vendedor recebe o total inteiro).
 * `why: "none"` = o lote vale mais que o teto do mercado (min > max): não dá para listar essa quantidade.
 */
export function checkUnitPrice(id: string, qty: number, unit: unknown, cur: MarketCurrency = "iron"): UnitPriceCheck {
  const min = minUnitPrice(id, qty, cur), max = maxUnitPrice(qty, cur);
  if (min > max) return { ok: false, why: "none", min, max };
  if (typeof unit !== "number" || !Number.isSafeInteger(unit) || unit < 1) return { ok: false, why: "invalid", min, max };
  if (unit < min) return { ok: false, why: "low", min, max };
  if (unit > max) return { ok: false, why: "high", min, max };
  const total = unit * wholeQty(qty); // unit <= max, logo total <= teto: seguro
  const fee = listingFee(total);
  return { ok: true, unit, total, fee, net: total - fee, min, max };
}

/** Mensagem de recusa do preço por unidade (a mesma no servidor e no formulário). */
export function unitPriceMessage(c: Extract<UnitPriceCheck, { ok: false }>, cur: MarketCurrency): string {
  const cn = MARKET_CURRENCY_NAME[cur], f = (n: number) => n.toLocaleString("pt-BR");
  switch (c.why) {
    case "none": return "Este lote vale mais que o limite do mercado: ponha menos unidades à venda.";
    case "low": return `Preço mínimo por unidade para este item: ${f(c.min)} ${cn}.`;
    case "high": return `Preço máximo por unidade: ${f(c.max)} ${cn} (o total do lote vai até ${f(MARKET_PRICE[cur].max)}).`;
    default: return `Informe o preço por unidade (de ${f(c.min)} a ${f(c.max)} ${cn}).`;
  }
}

/** Preço por unidade sugerido ao abrir o formulário: o valor médio do item (Tostões) ou o mínimo aceito (o valor médio não existe em Óbolos). */
export const suggestedUnitPrice = (id: string, qty: number, cur: MarketCurrency = "iron") => {
  const min = minUnitPrice(id, qty, cur);
  return cur === "iron" ? Math.min(Math.max(min, itemValue(id)), Math.max(min, maxUnitPrice(qty, cur))) : min;
};

/**
 * Barra deslizante do preço por unidade (opcional; o campo numérico continua valendo para qualquer valor permitido).
 * Referência da faixa, em ordem: (1) o MENOR preço por unidade das listagens ativas do mesmo item e moeda ("market");
 * (2) sem listagens, em Tostões, o valor-base do item ("base"); (3) sem listagens, em Óbolos, nenhuma ("none": o item não tem valor-base em Óbolos).
 * Faixa: de metade ao dobro da referência, sempre dentro dos limites do mercado; sem referência, do mínimo a 20 vezes o mínimo.
 * Os pontos da barra são múltiplos de um passo "redondo" (1, 2, 5, 10, 20, 50...) para ter ~200 posições em qualquer escala.
 */
export interface PriceSliderPlan {
  min: number; // valor da ponta esquerda (>= mínimo por unidade) e múltiplo de `step`
  max: number; // valor da ponta direita (<= máximo por unidade) e múltiplo de `step`
  step: number;
  ref: number | null; // preço de referência por unidade (null = sem referência)
  refKind: "market" | "base" | "none";
}
const niceStep = (raw: number) => {
  if (raw <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
};
export const PRICE_SLIDER_POSITIONS = 200;
export function priceSliderPlan(id: string, qty: number, cur: MarketCurrency, cheapest: number | null): PriceSliderPlan {
  const lo = minUnitPrice(id, qty, cur), hi = Math.max(lo, maxUnitPrice(qty, cur));
  let ref: number | null = null;
  let refKind: PriceSliderPlan["refKind"] = "none";
  if (cheapest !== null && Number.isFinite(cheapest) && cheapest > 0) { ref = Math.round(cheapest); refKind = "market"; }
  else if (cur === "iron") { ref = Math.max(1, itemValue(id)); refKind = "base"; }
  let a: number, b: number;
  if (ref !== null) {
    const rc = Math.min(hi, Math.max(lo, ref)); // referência fora dos limites (ex.: lote muito maior): a faixa gruda na ponta permitida
    a = Math.max(lo, Math.floor(rc / 2));
    b = Math.min(hi, Math.max(Math.ceil(rc * 2), a + 1));
  } else { a = lo; b = Math.min(hi, lo * 20); }
  const step = niceStep((b - a) / PRICE_SLIDER_POSITIONS);
  const min = Math.ceil(a / step) * step, max = Math.floor(b / step) * step;
  return min <= max ? { min, max, step, ref, refKind } : { min: a, max: b, step: 1, ref, refKind };
}
/** Texto curto da referência, sob a barra. */
export function priceRefLabel(p: Pick<PriceSliderPlan, "ref" | "refKind">, cur: MarketCurrency): string {
  if (p.ref === null) return "Sem referência de preço: use o campo.";
  return `Ref.: ${p.ref.toLocaleString("pt-BR")} ${MARKET_CURRENCY_NAME[cur]}/un · ${p.refKind === "market" ? "menor preço à venda" : "valor-base do item"}`;
}

export type MarketSort = "price_asc" | "price_desc" | "newest" | "rarity";
export const MARKET_SORTS: readonly MarketSort[] = ["price_asc", "price_desc", "newest", "rarity"];
export const MARKET_SORT_NAME: Record<MarketSort, string> = { price_asc: "Menor preço", price_desc: "Maior preço", newest: "Mais recentes", rarity: "Raridade" };

export interface MarketFilter {
  q?: string; // parte do nome
  cls?: CharClass | "all"; // classe do equipamento
  kind?: ItemKind | "all"; // tipo (arma, elmo, poção...)
  rarity?: Rarity | "all";
  currency?: MarketCurrency | "all"; // moeda do preço
  minPrice?: number; // faixa de preço POR UNIDADE
  maxPrice?: number;
  sort?: MarketSort; // price_asc / price_desc ordenam pelo preço por unidade
  page?: number; // 0, 1, 2...
}
/**
 * Uma listagem à venda. `unit` é o preço de UMA unidade (o que o vendedor definiu, em destaque na tela) e `price` é o TOTAL do lote (unit x qty, o que o comprador paga).
 * Em listagens anteriores ao preço por unidade o total pode não ser múltiplo da quantidade: `unit` vem arredondado e `price` continua exato (a tela mostra "≈" quando unit x qty != price).
 */
export interface MarketListing { id: string; itemId: string; qty: number; unit: number; price: number; currency: MarketCurrency; seller: string; expiresAt: number; mine: boolean; af?: string[]; rf?: number; gm?: string[]; gmv?: boolean } // extras do item (afixos, refino, gemas), para a ficha
export interface MarketPage { items: MarketListing[]; page: number; pages: number; total: number }
export type MyListingStatus = "active" | "sold" | "expired";
export interface MyListing { id: string; itemId: string; qty: number; unit: number; price: number; currency: MarketCurrency; fee: number; status: MyListingStatus; expiresAt: number; buyer?: string; af?: string[]; rf?: number; gm?: string[]; gmv?: boolean }
export interface MarketMineEvent { listings: MyListing[]; open: number; max: number }
/** Uma listagem na janela de preços: só o necessário para comparar (sem dados privados do vendedor além do nome). `unit` = preço por unidade; `price` = total do lote. */
export interface MarketPriceRow { id: string; qty: number; price: number; currency: MarketCurrency; unit: number; seller: string; mine: boolean }
/** Resposta a MarketPrices: as 30 listagens mais baratas (por unidade) e o mais caro, da moeda pedida. `cheapest`/`dearest` são preços por unidade. */
export interface MarketPricesEvent { itemId: string; currency: MarketCurrency; rows: MarketPriceRow[]; total: number; cheapest: number | null; dearest: number | null }
export interface MarketDoneEvent { ok: boolean; text: string; kind: "list" | "buy" | "cancel" | "claim" }

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Limpa e limita um filtro vindo do cliente (nunca confia: o servidor refaz tudo). */
export function cleanFilter(raw: unknown): Required<Pick<MarketFilter, "cls" | "kind" | "rarity" | "currency" | "sort" | "page">> & { q: string; minPrice: number; maxPrice: number } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (typeof v === "string" && (ok as readonly string[]).includes(v) ? (v as T) : d);
  const price = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(MARKET_MAX_PRICE, Math.floor(v))) : d);
  const page = typeof r.page === "number" && Number.isFinite(r.page) ? Math.max(0, Math.min(500, Math.floor(r.page))) : 0;
  return {
    q: typeof r.q === "string" ? r.q.slice(0, 30) : "",
    cls: pick<CharClass | "all">(r.cls, ["all", "warrior", "archer", "cleric", "mage"], "all"),
    kind: pick<ItemKind | "all">(r.kind, ["all", "weapon", "offhand", "helmet", "armor", "boots", "cape", "potion"], "all"),
    rarity: pick<Rarity | "all">(r.rarity, ["all", ...RARITIES], "all"),
    currency: pick<MarketCurrency | "all">(r.currency, ["all", "iron", "obols"], "all"),
    minPrice: price(r.minPrice, 0),
    maxPrice: price(r.maxPrice, MARKET_MAX_PRICE),
    sort: pick(r.sort, MARKET_SORTS, "newest"),
    page,
  };
}

/** Ids de item que combinam com o filtro (o servidor consulta só esses; ordenados do mais raro ao mais comum para a ordenação por raridade). */
export function filterItemIds(f: ReturnType<typeof cleanFilter>): string[] {
  const q = norm(f.q.trim());
  return Object.values(ITEMS)
    .filter((d) => (f.cls === "all" || d.cls === f.cls) && (f.kind === "all" || d.kind === f.kind) && (f.rarity === "all" || d.rarity === f.rarity) && (!q || norm(d.name).includes(q)))
    .sort((a, b) => rarityIndex(b.rarity) - rarityIndex(a.rarity) || a.name.localeCompare(b.name, "pt"))
    .map((d) => d.id);
}

