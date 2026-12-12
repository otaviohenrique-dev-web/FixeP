import {
  ITEMS, Msg, RARITY_COLOR, RARITY_NAME, RARITIES, COIN_IRON, COIN_OBOL, MARKET_CURRENCY_NAME, MARKET_FEE_PCT, MARKET_DAYS, MARKET_MAX_PRICE, MARKET_MAX_ACTIVE, priceHeadline, sortByUnitPrice,
  EQUIP_SLOT_NAME, CLASS_DEFS, itemValue, suggestedUnitPrice, checkUnitPrice, unitPriceMessage, priceSliderPlan, priceRefLabel, type PriceSliderPlan,
  type InventorySnapshot, type ItemDef, type NpcDef, type MarketPage, type MarketMineEvent, type MarketDoneEvent, type MarketFilter, type MarketPricesEvent, type MyListing, type MarketCurrency, type CharClass, type ItemKind, type Rarity, arteDoItem } from "@frixep/shared";
import { type ItemTipData } from "./itemtip";
import { bindJanelaItem } from "./item-janela";
import { button, el, empty, grid, img, itemCard, list, mountNpcPanel, setVoltaMissoes, num, preview, row, title, type NpcPanel } from "./npcpanel";

/**
 * Janela do leiloeiro (mercado dos jogadores), em DOM. O servidor decide tudo (taxa, custódia, limites, quem comprou primeiro):
 * aqui só se mostram as listagens e se pedem as ações. Abas: Comprar, Vender e Minhas vendas.
 * O PREÇO é sempre POR UNIDADE (em destaque); o total do lote (unidade x quantidade) aparece em segundo plano. A compra é do lote inteiro.
 */
export interface MarketUi {
  open(npc: NpcDef, voltarMissoes?: () => void): void;
  close(): void;
  isOpen(): boolean;
  setSnapshot(s: InventorySnapshot): void;
  setPage(p: MarketPage): void;
  setMine(m: MarketMineEvent): void;
  setDone(d: MarketDoneEvent): void;
  setPrices(p: MarketPricesEvent): void;
}

const CSS = `
.np-fields>.mk-search{flex:2 1 100%;display:flex;gap:4px}
.mk-search input{flex:1;width:100%}
.mk-search button{flex:none;width:52px}
.mk-pager{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:12px}
.mk-pager button{flex:none;width:52px}
.mk-prices{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.mk-ph{font:700 12px/1.35 "Cinzel",Georgia,serif}
.mk-pl{display:flex;flex-direction:column;gap:3px}
.mk-pline{display:grid;grid-template-columns:minmax(64px,auto) 1fr;gap:8px;align-items:center;min-height:44px;padding:3px 6px;border:1px solid var(--line);border-radius:3px;background:var(--card);color:var(--tx);font-size:12px;text-align:left}
.mk-pline.mine{border-color:var(--ac)}
.mk-pline span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mk-pline .mk-pu{font-weight:700;font-size:13px;color:var(--ok)}
.mk-pline .mk-pm{color:var(--mut)}
.mk-pnote{font-size:11px;color:var(--mut)}
.np-end.mk-pe{flex-direction:column;align-items:flex-end;gap:2px}
.mk-pe1{display:flex;align-items:center;gap:4px}
.np-row .mk-pe1 small{display:inline;font:400 11px/1 Georgia,serif;color:var(--mut)}
.np-row .mk-pe2{font:400 10.5px/1.1 Georgia,serif;color:var(--mut)}
.np-end.no .mk-pe2{color:var(--no)}
.np-fields>.mk-price{flex:1 1 100%}
.mk-pgrid{display:grid;grid-template-columns:minmax(96px,128px) minmax(0,1fr);gap:2px 10px;align-items:center}
.mk-pgrid input[type=number]{width:100%}
.np input.mk-range{-webkit-appearance:none;appearance:none;width:100%;min-height:44px;padding:0;border:0;background:transparent;accent-color:var(--ac);touch-action:pan-y;cursor:pointer}
.mk-range::-webkit-slider-runnable-track{height:8px;border-radius:4px;border:1px solid var(--wood2);background:linear-gradient(90deg,var(--line),var(--brass))}
.mk-range::-moz-range-track{height:8px;border-radius:4px;border:1px solid var(--wood2);background:linear-gradient(90deg,var(--line),var(--brass))}
.mk-range::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-12px;border-radius:50%;border:3px solid var(--brass);background:var(--ac);box-shadow:0 2px 0 #0006}
.mk-range::-moz-range-thumb{width:24px;height:24px;border-radius:50%;border:3px solid var(--brass);background:var(--ac);box-shadow:0 2px 0 #0006}
.mk-range:disabled{opacity:.4;cursor:default}
.mk-range:focus-visible{outline:3px solid var(--brass);outline-offset:2px}
.mk-ends[hidden]{display:none}
.mk-ends{grid-column:2;display:flex;justify-content:space-between;font:400 10.5px/1 Georgia,serif;color:var(--mut)}
.mk-ref{grid-column:1/-1;margin-top:2px;font:400 11.5px/1.3 Georgia,serif;color:var(--mut)}
.mk-calc{display:flex;flex-direction:column;gap:3px;margin:4px 0 8px;padding:6px 8px;border:1px solid var(--line);border-radius:3px;background:var(--card)}
.mk-cr{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 8px;font-size:12px}
.mk-cr b{margin-left:auto;font:700 12.5px/1.35 Georgia,serif;text-align:right}
.mk-cr.mk-big b{font-size:15px}
.mk-cr.mk-net{margin-top:2px;padding-top:3px;border-top:1px dotted var(--line)}
.mk-cr.mk-net b{color:var(--ok)}
.mk-cr.dim{color:var(--mut)}
`;

const icon = (id: string) => `/assets/items/item_${arteDoItem(id)}.png`;
const coinIcon = (cur: MarketCurrency) => icon(cur === "obols" ? COIN_OBOL.id : COIN_IRON.id);
const color = (id: string) => (ITEMS[id] ? RARITY_COLOR[ITEMS[id].rarity] : "#8a6a3c");

function brief(d: ItemDef): string {
  const o: string[] = [];
  if (d.dmgPct) o.push(`+${d.dmgPct}% poder`);
  if (d.hp) o.push(`+${d.hp} vida`);
  if (d.crit) o.push(`+${d.crit}% crít.`);
  if (d.dr) o.push(`−${d.dr}% dano`);
  if (d.cdr) o.push(`−${d.cdr}% recarga`);
  if (d.mana) o.push(`+${d.mana} rec.`);
  if (d.regen) o.push(`+${d.regen}/s`);
  if (d.heal) o.push(`cura ${d.heal}`);
  const where = d.kind === "potion" ? "Poção" : d.kind === "material" ? "Material" : EQUIP_SLOT_NAME[d.kind as keyof typeof EQUIP_SLOT_NAME];
  return `${RARITY_NAME[d.rarity]} · ${where}${d.cls ? " · " + CLASS_DEFS[d.cls].name : ""} · nv ${d.minLevel}${o.length ? " · " + o.join(" · ") : ""}`;
}
function timeLeft(ms: number): string {
  const s = Math.max(0, Math.floor((ms - Date.now()) / 1000));
  if (s <= 0) return "vencida";
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : m ? `${m}min` : `${s}s`;
}
/** Canto direito de uma linha: preço por UNIDADE em destaque e, em segundo plano, o total do lote ("≈" quando a listagem é antiga e o total não é múltiplo da quantidade). */
function priceEnd(cur: MarketCurrency, unit: number, qty: number, total: number, missing = false): HTMLElement {
  const w = el("span", "np-end mk-pe" + (missing ? " no" : ""));
  const top = el("span", "mk-pe1");
  top.append(img(coinIcon(cur)), document.createTextNode(`${unit * qty !== total ? "≈ " : ""}${num(unit)}`));
  if (qty > 1) top.append(el("small", "", "/un"));
  w.append(top);
  if (qty > 1) w.append(el("small", "mk-pe2", `total ${num(total)}`));
  return w;
}
/** Quadro de contas (rótulo e valor por linha); `set` troca só os valores, para a conta ao vivo do formulário. */
function calcBlock(rows: [label: string, value: string, cls?: string][]): { box: HTMLElement; set(values: string[]): void } {
  const box = el("div", "mk-calc");
  const vals = rows.map(([label, value, cls]) => {
    const r = el("div", "mk-cr" + (cls ? " " + cls : ""));
    const v = el("b", "", value);
    r.append(el("span", "", label), v);
    box.append(r);
    return v;
  });
  return { box, set: (values) => vals.forEach((v, i) => { v.textContent = values[i] ?? ""; }) };
}
export function mountMarket(opts: { send(type: string, payload: unknown): void; toast(text: string, color?: string): void; getClass(): CharClass }): MarketUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  const back = el("div", "ec-back");
  const card = el("div");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  back.append(card);
  document.body.append(back);

  let npc: NpcDef | null = null;
  let tab: "buy" | "sell" | "mine" = "buy";
  let snap: InventorySnapshot = { inv: [], equip: { weapon: null, offhand: null, helmet: null, armor: null, boots: null, cape: null }, iron: 0, obols: 0 };
  let filter: Required<Pick<MarketFilter, "q" | "cls" | "kind" | "rarity" | "currency" | "sort" | "page">> & { minPrice: number; maxPrice: number } = { q: "", cls: "all", kind: "all", rarity: "all", currency: "all", sort: "price_asc", page: 0, minPrice: 0, maxPrice: MARKET_MAX_PRICE };
  let page: MarketPage | null = null;
  let mine: MarketMineEvent | null = null;
  let listSlot = -1; // aba Vender: espaço escolhido
  let pickedId: unknown = null; // abas Comprar e Vendas: listagem aberta na bancada
  let draft: { slot: number; id: string; qty: number; cur: MarketCurrency; unit: number } | null = null; // sobrevive ao redesenho; `unit` = preço de UMA unidade
  let cheapestSeen: { itemId: string; cur: MarketCurrency; unit: number | null } | null = null; // último "menor preço por unidade à venda" que o servidor mandou (referência da barra)
  let busy = false; // esperando a resposta do servidor a uma ação (evita clique duplo)
  let tick: ReturnType<typeof setInterval> | undefined;
  let browseTimer: ReturnType<typeof setTimeout> | undefined;
  let priceTick: ReturnType<typeof setInterval> | undefined; // atualiza a janela de preços enquanto o formulário está aberto
  // formulário de venda aberto: item, moeda, onde mostrar a janela de preços, como preencher o preço por unidade ao tocar numa linha e como refazer a faixa da barra
  let formCtx: { itemId: string; cur: () => MarketCurrency; panel: HTMLElement; fill: (unit: number) => void; replan: () => void } | null = null;

  const close = () => { back.classList.remove("open"); npc = null; clearInterval(tick); clearInterval(priceTick); clearTimeout(browseTimer); busy = false; formCtx = null; };
  const send = (type: string, extra: Record<string, unknown> = {}) => { if (npc) opts.send(type, { npc: npc.id, ...extra }); };
  const browse = () => send(Msg.MarketBrowse, { filter });
  const askMine = () => send(Msg.MarketMy);
  const askPrices = () => { if (formCtx) send(Msg.MarketPrices, { itemId: formCtx.itemId, currency: formCtx.cur() }); };
  const browseSoon = () => { clearTimeout(browseTimer); browseTimer = setTimeout(browse, 250); };
  const equippedOf = (kind: string): ItemDef | null => { const id = (snap.equip as Record<string, string | null>)[kind]; return id ? ITEMS[id] ?? null : null; };

  function open(n: NpcDef, voltarMissoes?: () => void) {
    setVoltaMissoes(card, voltarMissoes);
    npc = n; tab = "buy"; listSlot = -1; pickedId = null; draft = null; busy = false; page = null; mine = null; cheapestSeen = null;
    delete card.dataset.service;
    back.classList.add("open");
    browse(); askMine();
    clearInterval(tick);
    tick = setInterval(() => { if (tab !== "sell" && !card.contains(document.activeElement as Node) ) render(); }, 30_000); // atualiza "expira em"
    clearInterval(priceTick);
    priceTick = setInterval(() => { if (tab === "sell") askPrices(); }, 15_000);
    render();
  }
  back.onclick = (e) => { if (e.target === back) close(); };

  /** ficha completa do item: clicar/tocar na prévia abre a janela pergaminho (sem dica escura) */
  function show(bench: HTMLElement, id: string, name: string, lines: string[], extra: Pick<ItemTipData, "af" | "rf" | "gm">) {
    const d = ITEMS[id];
    const p = preview(icon(id), name, lines, color(id));
    bench.append(p);
    if (!d) return;
    const tipData = (): ItemTipData => ({ def: d, af: extra.af, rf: extra.rf, gm: extra.gm, cmp: d.kind !== "potion" ? equippedOf(d.kind) : null });
    p.title = "Clique para ver os detalhes";
    bindJanelaItem(p, () => ({ ...tipData(), qty: undefined }));
  }

  // ---------------------------------------------------------------- estrutura
  function render() {
    if (!npc) return;
    if (tab !== "sell") formCtx = null;
    // não refaz a tela enquanto o jogador digita num campo (perderia o foco)
    const ae = document.activeElement as HTMLInputElement | null;
    const keep = ae && card.contains(ae) && ae.dataset.k ? { k: ae.dataset.k, at: ae.selectionStart } : null;
    const pending = mine ? mine.listings.filter((l) => l.status !== "active").length : 0;
    const panel = mountNpcPanel(card, {
      name: `${npc.name}, o ${npc.title}`,
      say: tab === "buy" ? "Compre o lote inteiro dos outros jogadores. O preço em destaque é o de cada unidade." : tab === "sell" ? `Defina o preço de cada unidade. Taxa de listagem: ${MARKET_FEE_PCT}% do total, e ela não volta.` : "O dinheiro das vendas fica guardado até você recolher.",
      portrait: "/assets/placeholder/npc_auctioneer.png",
      services: [{ id: "buy", label: "Comprar", icon: icon(COIN_IRON.id) }, { id: "sell", label: "Vender", icon: icon("coin_bag") }, { id: "mine", label: pending ? `Vendas (${pending})` : "Vendas", icon: icon("mat_couro_curtido") }],
      current: tab,
      coins: [{ icon: icon(COIN_IRON.id), value: num(snap.iron), label: COIN_IRON.name }, { icon: icon(COIN_OBOL.id), value: num(snap.obols), label: COIN_OBOL.name }],
      onService: (k) => { tab = k as typeof tab; listSlot = -1; pickedId = null; draft = null; if (k === "mine") askMine(); if (k === "buy") browse(); render(); },
      onClose: close,
    });
    if (tab === "buy") renderBuy(panel); else if (tab === "sell") renderSell(panel); else renderMine(panel);
    panel.restoreScroll();
    if (keep) {
      const inp = card.querySelector<HTMLInputElement>(`[data-k="${keep.k}"]`);
      if (inp) { inp.focus(); try { inp.setSelectionRange(keep.at, keep.at); } catch { /* number */ } }
    }
  }

  // ---------------------------------------------------------------- comprar
  function select(k: string, label: string, cls: string, entries: [string, string][], value: string, onChange: (v: string) => void) {
    const s = el("select", cls);
    s.setAttribute("aria-label", label);
    s.dataset.k = k;
    for (const [v, text] of entries) { const o = el("option", "", text); o.value = v; if (v === value) o.selected = true; s.append(o); }
    s.onchange = () => onChange(s.value);
    return s;
  }
  function input(k: string, label: string, cls: string, type: "text" | "number", value: string, ph: string, onInput: (v: string) => void) {
    const i = el("input", cls);
    i.type = type; i.value = value; i.placeholder = ph; i.dataset.k = k; i.setAttribute("aria-label", label);
    if (type === "number") { i.min = "0"; i.step = "1"; i.inputMode = "numeric"; }
    i.oninput = () => onInput(i.value);
    return i;
  }

  function renderBuy({ pick, bench, act }: NpcPanel) {
    const f = el("div", "np-fields");
    const setF = (patch: Partial<typeof filter>) => { filter = { ...filter, ...patch, page: patch.page ?? 0 }; browseSoon(); };
    // linha 1: busca por nome (com lupa) + dropdowns compactos; quebram para a linha de baixo no celular
    const search = el("div", "mk-search");
    const q = input("q", "Procurar pelo nome", "q", "text", filter.q, "Procurar…", (v) => setF({ q: v.slice(0, 30) }));
    q.enterKeyHint = "search";
    q.onkeydown = (e) => { if (e.key === "Enter") { clearTimeout(browseTimer); browse(); } };
    const lupa = el("button", "np-go alt");
    lupa.type = "button"; lupa.setAttribute("aria-label", "Buscar");
    lupa.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>';
    lupa.onclick = () => { clearTimeout(browseTimer); browse(); };
    search.append(q, lupa);
    f.append(
      search,
      select("kind", "Categoria", "c", [["all", "Categoria"], ...(["weapon", "offhand", "helmet", "armor", "boots", "cape", "potion"] as ItemKind[]).map((k) => [k, k === "potion" ? "Poção" : EQUIP_SLOT_NAME[k as keyof typeof EQUIP_SLOT_NAME]] as [string, string])], filter.kind, (v) => { setF({ kind: v as typeof filter.kind }); render(); }),
      select("cls", "Classe", "c",[["all", "Todas as classes"], ...(["warrior", "archer", "cleric", "mage"] as CharClass[]).map((c) => [c, CLASS_DEFS[c].name] as [string, string])], filter.cls, (v) => { setF({ cls: v as typeof filter.cls }); render(); }),
      select("rarity", "Raridade", "c", [["all", "Raridade"], ...RARITIES.map((r) => [r, RARITY_NAME[r]] as [string, string])], filter.rarity, (v) => { setF({ rarity: v as Rarity | "all" }); render(); }),
      select("cur", "Moeda", "c", [["all", "Moeda"], ["iron", "Tostões"], ["obols", "Óbolos de Sangue"]], filter.currency, (v) => { setF({ currency: v as typeof filter.currency }); render(); }),
      input("min", "Preço mínimo por unidade", "p", "number", filter.minPrice ? String(filter.minPrice) : "", "Mín./un.", (v) => setF({ minPrice: Math.max(0, Math.floor(Number(v) || 0)) })),
      input("max", "Preço máximo por unidade", "p", "number", filter.maxPrice < MARKET_MAX_PRICE ? String(filter.maxPrice) : "", "Máx./un.", (v) => setF({ maxPrice: v === "" ? MARKET_MAX_PRICE : Math.max(0, Math.floor(Number(v) || 0)) })),
    );
    const order = el("div", "np-chips");
    for (const [v, label] of [["price_asc", "Mais barato (un.)"], ["price_desc", "Mais caro (un.)"], ["rarity", "Raridade"]] as const) {
      const b = button("", label, () => { filter = { ...filter, sort: v, page: 0 }; render(); browse(); });
      b.setAttribute("aria-pressed", String(filter.sort === v));
      order.append(b);
    }
    pick.append(f, order);
    if (!page) pick.append(empty("Consultando o mercado…"));
    else if (!page.items.length) pick.append(empty("Nenhuma listagem com esses filtros."));
    pick.append(list((page?.items ?? []).filter((l) => ITEMS[l.itemId]).map((l) => {
      const poor = (l.currency === "obols" ? snap.obols : snap.iron) < l.price;
      return row({
        icon: icon(l.itemId), name: ITEMS[l.itemId].name + (l.qty > 1 ? ` ×${l.qty}` : ""), color: color(l.itemId),
        lines: [`${l.mine ? "Sua venda · " : ""}expira em ${timeLeft(l.expiresAt)}`], end: priceEnd(l.currency, l.unit, l.qty, l.price, !l.mine && poor), // o saldo que importa é o do TOTAL
        selected: l.id === pickedId, onClick: () => { pickedId = l.id; render(); },
      });
    })));
    if (page && page.pages > 1) {
      const pg = el("div", "mk-pager");
      const prev = button("np-go alt", "‹", () => { filter = { ...filter, page: page!.page - 1 }; browse(); }, page.page > 0);
      prev.setAttribute("aria-label", "Página anterior");
      const next = button("np-go alt", "›", () => { filter = { ...filter, page: page!.page + 1 }; browse(); }, page.page < page.pages - 1);
      next.setAttribute("aria-label", "Próxima página");
      pg.append(prev, el("span", "", `Página ${page.page + 1} de ${page.pages} · ${num(page.total)}`), next);
      pick.append(pg);
    }
    // sem escolha automática: depois de uma compra, um segundo toque não pode levar o item seguinte
    const l = page?.items.find((x) => x.id === pickedId);
    const d = l ? ITEMS[l.itemId] : null;
    if (!l || !d) { bench.append(empty("Escolha uma listagem para ver o item.")); return; }
    const poor = (l.currency === "obols" ? snap.obols : snap.iron) < l.price;
    show(bench, l.itemId, d.name + (l.qty > 1 ? ` ×${l.qty}` : ""), [brief(d), `Expira em ${timeLeft(l.expiresAt)}`], l);
    const cn = MARKET_CURRENCY_NAME[l.currency];
    bench.append(calcBlock([
      ["Preço por unidade", `${l.unit * l.qty !== l.price ? "≈ " : ""}${num(l.unit)} ${cn}`, "mk-big"],
      ...(l.qty > 1 ? [["Quantidade do lote", `×${num(l.qty)}`] as [string, string], ["Total do lote", `${num(l.price)} ${cn}`, "mk-net"] as [string, string, string]] : []),
    ]).box);
    if (l.currency === "iron") bench.append(el("p", "np-text", `Valor-base do item: ${num(itemValue(l.itemId))} Tostões por unidade.`));
    if (l.qty > 1) bench.append(el("p", "np-text", "A compra é do lote inteiro."));
    if (!l.mine && poor) act.append(el("p", "bad", `${cn} insuficientes.`));
    act.append(button("np-go", l.mine ? "Sua listagem" : l.qty > 1 ? `Comprar lote ×${num(l.qty)} · ${num(l.price)}` : `Comprar · ${num(l.price)}`, () => { busy = true; send(Msg.MarketBuy, { id: l.id }); render(); }, !(l.mine || poor || busy)));
  }

  // ---------------------------------------------------------------- vender
  function renderSell({ pick, bench, act }: NpcPanel) {
    formCtx = null;
    if (!snap.inv[listSlot]) { listSlot = -1; draft = null; }
    const cards: HTMLElement[] = [];
    snap.inv.forEach((st, i) => {
      if (!st || !ITEMS[st.id]) return;
      cards.push(itemCard({
        icon: icon(st.id), name: ITEMS[st.id].name, color: color(st.id), tag: st.qty > 1 ? `×${st.qty}` : undefined,
        selected: i === listSlot, onClick: () => { listSlot = i; draft = null; render(); },
      }));
    });
    pick.append(title("Sua mochila"), cards.length ? grid(cards) : empty("Sua mochila está vazia."));
    pick.append(el("p", "np-text", `O item sai da mochila e fica guardado até vender, vencer (${MARKET_DAYS} dias) ou você cancelar. Máx. ${MARKET_MAX_ACTIVE} listagens ativas. Equipado não se vende.`));
    const st = snap.inv[listSlot];
    if (!st || !ITEMS[st.id]) { bench.append(empty("Escolha um item para definir o preço.")); return; }
    show(bench, st.id, ITEMS[st.id].name + (st.qty > 1 ? ` ×${st.qty}` : ""), [brief(ITEMS[st.id])], st);
    listForm(listSlot, st.id, st.qty, bench, act);
  }

  function listForm(slot: number, id: string, max: number, bench: HTMLElement, act: HTMLElement) {
    if (!draft || draft.slot !== slot || draft.id !== id) draft = { slot, id, qty: max, cur: "iron", unit: suggestedUnitPrice(id, max, "iron") };
    const df = draft;
    df.qty = Math.min(df.qty, max);
    const form = el("div", "np-fields");
    form.style.marginTop = "8px";
    const sum = el("p");
    const go = button("np-go", "Pôr à venda", () => { busy = true; send(Msg.MarketList, { slot, qty: df.qty, unitPrice: df.unit, currency: df.cur }); paint(); });
    const pricePanel = el("div", "mk-prices");
    pricePanel.setAttribute("aria-live", "polite");
    pricePanel.append(el("div", "mk-ph", "Consultando preços…"));
    let askTimer: ReturnType<typeof setTimeout> | undefined;
    const askSoon = () => { clearTimeout(askTimer); askTimer = setTimeout(askPrices, 300); };

    // preço por unidade: campo numérico + barra deslizante (opcional) com o mesmo valor, sempre em sincronia
    const ip = el("input"); ip.type = "number"; ip.step = "1"; ip.value = String(df.unit); ip.dataset.k = "lp"; ip.inputMode = "numeric"; ip.setAttribute("aria-label", "Preço por unidade");
    const sl = el("input", "mk-range"); sl.type = "range"; sl.dataset.k = "ls"; sl.setAttribute("aria-label", "Ajustar o preço por unidade com a barra");
    const endMin = el("span"), endMax = el("span");
    const ends = el("div", "mk-ends"); ends.append(endMin, endMax);
    const ref = el("div", "mk-ref");
    const calc = calcBlock([["Total do lote", ""], [`Taxa do mercado (${MARKET_FEE_PCT}% do total)`, "", "dim"], ["Líquido para você", "", "mk-net mk-big"]]);
    let plan: PriceSliderPlan = priceSliderPlan(id, df.qty, df.cur, null);
    const known = () => (cheapestSeen && cheapestSeen.itemId === id && cheapestSeen.cur === df.cur ? cheapestSeen.unit : null);
    const syncSlider = () => { if (Number.isFinite(df.unit)) sl.value = String(Math.min(plan.max, Math.max(plan.min, df.unit))); };
    /** faixa da barra e limites do campo: dependem da quantidade, da moeda e do menor preço à venda; o preço digitado nunca é mexido aqui */
    function replan() {
      plan = priceSliderPlan(id, df.qty, df.cur, known());
      const lim = checkUnitPrice(id, df.qty, df.unit, df.cur);
      ip.min = String(lim.min); ip.max = String(lim.max);
      sl.min = String(plan.min); sl.max = String(plan.max); sl.step = String(plan.step);
      sl.disabled = plan.min >= plan.max;
      endMin.textContent = num(plan.min); endMax.textContent = num(plan.max);
      ends.hidden = sl.disabled;
      ref.textContent = priceRefLabel(plan, df.cur);
      syncSlider();
    }
    function paint() {
      const cn = MARKET_CURRENCY_NAME[df.cur];
      const have = df.cur === "obols" ? snap.obols : snap.iron;
      const qtyOk = Number.isInteger(df.qty) && df.qty >= 1 && df.qty <= max;
      const chk = checkUnitPrice(id, df.qty, df.unit, df.cur); // a mesma regra do servidor
      const bad = !chk.ok || !qtyOk;
      const fee = chk.ok ? chk.fee : 0;
      sum.className = bad || have < fee ? "bad" : "";
      sum.textContent = !qtyOk ? `Quantidade de 1 a ${num(max)}.` : !chk.ok ? unitPriceMessage(chk, df.cur)
        : have < fee ? `${cn} insuficientes para a taxa de listagem (${num(fee)}).`
        : `A taxa (${num(fee)} ${cn}) é paga agora e não volta; ao vender você recolhe o total inteiro.`;
      calc.set(chk.ok && qtyOk
        ? [`${num(df.qty)} × ${num(chk.unit)} = ${num(chk.total)} ${cn}`, `− ${num(chk.fee)} ${cn}`, `${num(chk.net)} ${cn}`]
        : ["—", "—", "—"]);
      go.disabled = bad || have < fee || busy;
    }
    const field = (label: string, control: HTMLElement) => { const l = el("label", "", label); l.append(control); form.append(l); };
    if (max > 1) {
      const iq = el("input"); iq.type = "number"; iq.min = "1"; iq.max = String(max); iq.value = String(df.qty); iq.dataset.k = "lq";
      iq.oninput = () => { df.qty = Math.max(1, Math.min(max, Math.floor(Number(iq.value) || 1))); replan(); paint(); askSoon(); };
      field("Quantidade", iq);
    }
    const sc = el("select"); sc.dataset.k = "lc"; sc.setAttribute("aria-label", "Moeda do preço");
    for (const [v, t] of [["iron", "Tostões"], ["obols", "Óbolos de Sangue"]] as const) { const o = el("option", "", t); o.value = v; o.selected = v === df.cur; sc.append(o); }
    field("Moeda", sc);
    ip.oninput = () => { df.unit = Math.floor(Number(ip.value)); syncSlider(); paint(); };
    sl.oninput = () => { df.unit = Number(sl.value); ip.value = String(df.unit); paint(); };
    sc.onchange = () => { df.cur = sc.value as MarketCurrency; df.unit = suggestedUnitPrice(id, df.qty, df.cur); ip.value = String(df.unit); replan(); paint(); askPrices(); };
    const price = el("label", "mk-price", "Preço por unidade");
    const pg = el("div", "mk-pgrid");
    pg.append(ip, sl, ends, ref);
    price.append(pg);
    form.append(price);
    bench.append(form, calc.box, pricePanel);
    act.append(sum, go);
    // tocar numa linha da janela de preços: o preço por UNIDADE dela vira o seu (o servidor confere o resto)
    formCtx = { itemId: id, cur: () => df.cur, panel: pricePanel, replan: () => { replan(); paint(); }, fill: (unit) => { df.unit = Math.max(0, Math.round(unit)); ip.value = String(df.unit); syncSlider(); paint(); } };
    replan();
    paint();
    askPrices();
  }

  // ---------------------------------------------------------------- minhas vendas
  const status = (l: MyListing) => (l.status === "active" ? `À venda · ${timeLeft(l.expiresAt)}` : l.status === "sold" ? `Vendido${l.buyer ? " para " + l.buyer : ""}` : "Vencida");

  function renderMine({ pick, bench, act }: NpcPanel) {
    const ls = mine?.listings ?? [];
    pick.append(title(`Listagens abertas: ${mine ? mine.open : 0} de ${mine?.max ?? 40}`));
    if (!mine) pick.append(empty("Carregando…"));
    else if (!ls.length) pick.append(empty("Você não tem listagens. Use a aba Vender."));
    pick.append(list(ls.map((l) => row({
      icon: icon(l.itemId), name: (ITEMS[l.itemId]?.name ?? l.itemId) + (l.qty > 1 ? ` ×${l.qty}` : ""), lines: [status(l)],
      color: l.status === "active" ? "#2f6b24" : l.status === "sold" ? "#c9a45c" : "#a32414", end: priceEnd(l.currency, l.unit, l.qty, l.price),
      selected: l.id === pickedId, onClick: () => { pickedId = l.id; render(); },
    }))));
    const l = ls.find((x) => x.id === pickedId);
    if (l) {
      const d = ITEMS[l.itemId];
      show(bench, l.itemId, (d?.name ?? l.itemId) + (l.qty > 1 ? ` ×${l.qty}` : ""), [d ? brief(d) : "", status(l)], l);
      const cn = MARKET_CURRENCY_NAME[l.currency];
      bench.append(calcBlock([
        ["Preço por unidade", `${l.unit * l.qty !== l.price ? "≈ " : ""}${num(l.unit)} ${cn}`, "mk-big"],
        ...(l.qty > 1 ? [["Quantidade do lote", `×${num(l.qty)}`] as [string, string]] : []),
        ["Total do lote", `${num(l.price)} ${cn}`],
        ["Taxa paga ao listar", `${num(l.fee)} ${cn}`, "dim"],
        ...(l.status !== "expired" ? [[l.status === "sold" ? "Líquido da venda" : "Líquido se vender", `${num(l.price - l.fee)} ${cn}`, "mk-net"] as [string, string, string]] : []),
      ]).box);
      bench.append(el("p", "np-text", l.status === "active" ? "Cancelar devolve o item à mochila; a taxa de listagem não volta." : l.status === "sold" ? "Recolha para receber o dinheiro da venda." : "Receba o item de volta."));
      act.append(button("np-go", l.status === "active" ? "Cancelar venda" : l.status === "sold" ? "Recolher" : "Devolver", () => { busy = true; send(l.status === "sold" ? Msg.MarketClaim : Msg.MarketCancel, { id: l.id }); render(); }, !busy));
    } else bench.append(empty("Escolha uma listagem."));
    const ready = ls.filter((x) => x.status !== "active");
    act.append(el("p", "", ready.length ? `${ready.length} pronta(s) para recolher.` : "Nada a recolher no momento."));
    act.append(button("np-go alt", "Recolher tudo", () => { busy = true; send(Msg.MarketClaim, { id: "all" }); render(); }, !!ready.length && !busy));
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && back.classList.contains("open")) { e.stopImmediatePropagation(); e.preventDefault(); close(); }
  }, true);

  return {
    open,
    close,
    isOpen: () => back.classList.contains("open"),
    setSnapshot(s) { snap = s; if (npc) render(); },
    setPage(p) { page = p; if (p.page !== filter.page) filter = { ...filter, page: p.page }; if (npc) render(); },
    setMine(m) { mine = m; if (npc) render(); },
    setPrices(p) {
      cheapestSeen = { itemId: p.itemId, cur: p.currency, unit: p.cheapest }; // referência da barra (fica guardada: refazer a tela não a perde)
      const c = formCtx;
      if (!c || c.itemId !== p.itemId || c.cur() !== p.currency) return; // resposta de outro item ou moeda: ignora
      c.replan();
      const cn = MARKET_CURRENCY_NAME[p.currency];
      const f = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
      c.panel.replaceChildren(el("div", "mk-ph", priceHeadline(p, cn)));
      if (!p.rows.length) return;
      const list = el("div", "mk-pl");
      for (const r of sortByUnitPrice(p.rows, p.currency)) {
        const line = el("button", "mk-pline" + (r.row.mine ? " mine" : ""));
        line.type = "button";
        line.title = `Usar ${f(r.unit)} ${cn} por unidade no preço`;
        line.setAttribute("aria-label", `${f(r.unit)} por unidade, lote de ${r.qty} por ${num(r.price)} ${cn}, vendedor ${r.row.seller}`);
        line.append(el("span", "mk-pu", `${f(r.unit)}/un`), el("span", "mk-pm", `×${r.qty} · total ${num(r.price)} · ${r.row.seller}${r.row.mine ? " (você)" : ""}`));
        line.onclick = () => c.fill(r.unit);
        list.append(line);
      }
      c.panel.append(list);
      if (p.total > p.rows.length) c.panel.append(el("div", "mk-pnote", `+ ${num(p.total - p.rows.length)} listagens mais caras não mostradas.`));
    },
    setDone(d) {
      busy = false;
      opts.toast(d.text, d.ok ? "#9fe0a8" : "#ffb3a6");
      if (d.ok && d.kind === "list") listSlot = -1;
      if (npc) { browse(); askMine(); render(); }
    },
  };
}
