import {
  ITEMS, Msg, RARITY_COLOR, RARITY_NAME, RARITIES, COIN_IRON, COIN_OBOL, MARKET_PRICE, MARKET_CURRENCY_NAME, minListingPrice, MARKET_FEE_PCT, MARKET_DAYS, MARKET_MIN_PRICE, MARKET_MAX_PRICE, MARKET_MAX_ACTIVE, priceHeadline, sortByUnitPrice,
  EQUIP_SLOT_NAME, CLASS_DEFS, itemValue, listingFee, suggestedPrice,
  type InventorySnapshot, type ItemDef, type NpcDef, type MarketPage, type MarketMineEvent, type MarketDoneEvent, type MarketFilter, type MarketPricesEvent, type MyListing, type MarketCurrency, type CharClass, type ItemKind, type Rarity, arteDoItem } from "@frixep/shared";
import { bindItemTip, openItemTip, hideItemTip, type ItemTipData } from "./itemtip";
import { button, el, empty, grid, itemCard, list, money, mountNpcPanel, setVoltaMissoes, num, preview, row, title, type NpcPanel } from "./npcpanel";

/**
 * Janela do leiloeiro (mercado dos jogadores), em DOM. O servidor decide tudo (taxa, custódia, limites, quem comprou primeiro):
 * aqui só se mostram as listagens e se pedem as ações. Abas: Comprar, Vender e Minhas vendas.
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
.mk-pline{display:grid;grid-template-columns:36px 1fr auto;gap:6px;align-items:center;min-height:44px;padding:3px 6px;border:1px solid var(--line);border-radius:3px;background:var(--card);color:var(--tx);font-size:12px;text-align:left}
.mk-pline.mine{border-color:var(--ac)}
.mk-pline span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mk-pline .mk-pu{font-weight:700;color:var(--ok)}
.mk-pnote{font-size:11px;color:var(--mut)}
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
  let draft: { slot: number; id: string; qty: number; cur: MarketCurrency; price: number } | null = null; // sobrevive ao redesenho
  let busy = false; // esperando a resposta do servidor a uma ação (evita clique duplo)
  let tick: ReturnType<typeof setInterval> | undefined;
  let browseTimer: ReturnType<typeof setTimeout> | undefined;
  let priceTick: ReturnType<typeof setInterval> | undefined; // atualiza a janela de preços enquanto o formulário está aberto
  // formulário de venda aberto: item, moeda, quantidade atual e como preencher o preço ao tocar numa linha
  let formCtx: { itemId: string; cur: () => MarketCurrency; qty: () => number; panel: HTMLElement; fill: (unit: number) => void } | null = null;

  const close = () => { back.classList.remove("open"); npc = null; clearInterval(tick); clearInterval(priceTick); clearTimeout(browseTimer); busy = false; formCtx = null; };
  const send = (type: string, extra: Record<string, unknown> = {}) => { if (npc) opts.send(type, { npc: npc.id, ...extra }); };
  const browse = () => send(Msg.MarketBrowse, { filter });
  const askMine = () => send(Msg.MarketMy);
  const askPrices = () => { if (formCtx) send(Msg.MarketPrices, { itemId: formCtx.itemId, currency: formCtx.cur() }); };
  const browseSoon = () => { clearTimeout(browseTimer); browseTimer = setTimeout(browse, 250); };
  const equippedOf = (kind: string): ItemDef | null => { const id = (snap.equip as Record<string, string | null>)[kind]; return id ? ITEMS[id] ?? null : null; };

  function open(n: NpcDef, voltarMissoes?: () => void) {
    setVoltaMissoes(card, voltarMissoes);
    npc = n; tab = "buy"; listSlot = -1; pickedId = null; draft = null; busy = false; page = null; mine = null;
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

  /** ficha completa do item na prévia: passar o mouse mostra, clicar fixa; no celular, segurar o dedo */
  function show(bench: HTMLElement, id: string, name: string, lines: string[], extra: Pick<ItemTipData, "af" | "rf" | "gm">) {
    const d = ITEMS[id];
    const p = preview(icon(id), name, lines, color(id));
    bench.append(p);
    if (!d) return;
    const tipData = (): ItemTipData => ({ def: d, af: extra.af, rf: extra.rf, gm: extra.gm, cmp: d.kind !== "potion" ? equippedOf(d.kind) : null });
    bindItemTip(p, tipData);
    p.style.cursor = "help";
    // clique do mouse (não toque: o toque curto não abre, o segurar já faz isso) fixa a ficha
    p.addEventListener("click", (e) => { if ((e as PointerEvent).pointerType !== "touch") openItemTip(p, tipData()); });
  }

  // ---------------------------------------------------------------- estrutura
  function render() {
    if (!npc) return;
    hideItemTip(); // a lista é recriada: a ficha do elemento antigo ficaria solta na tela
    if (tab !== "sell") formCtx = null;
    // não refaz a tela enquanto o jogador digita num campo (perderia o foco)
    const ae = document.activeElement as HTMLInputElement | null;
    const keep = ae && card.contains(ae) && ae.dataset.k ? { k: ae.dataset.k, at: ae.selectionStart } : null;
    const pending = mine ? mine.listings.filter((l) => l.status !== "active").length : 0;
    const panel = mountNpcPanel(card, {
      name: `${npc.name}, o ${npc.title}`,
      say: tab === "buy" ? "Compre dos outros jogadores. Sem taxa sobre a venda." : tab === "sell" ? `Taxa de listagem: ${MARKET_FEE_PCT}% na moeda do preço, e ela não volta.` : "O dinheiro das vendas fica guardado até você recolher.",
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
      input("min", "Preço mínimo", "p", "number", filter.minPrice ? String(filter.minPrice) : "", "Preço mín.", (v) => setF({ minPrice: Math.max(0, Math.floor(Number(v) || 0)) })),
      input("max", "Preço máximo", "p", "number", filter.maxPrice < MARKET_MAX_PRICE ? String(filter.maxPrice) : "", "Preço máx.", (v) => setF({ maxPrice: v === "" ? MARKET_MAX_PRICE : Math.max(0, Math.floor(Number(v) || 0)) })),
    );
    const order = el("div", "np-chips");
    for (const [v, label] of [["price_asc", "Mais barato"], ["price_desc", "Mais caro"], ["rarity", "Raridade"]] as const) {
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
        lines: [`${l.mine ? "Sua venda · " : ""}expira em ${timeLeft(l.expiresAt)}`], end: money(coinIcon(l.currency), l.price, !l.mine && poor),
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
    bench.append(title("Preço total"), el("p", "np-box", `${num(l.price)} ${MARKET_CURRENCY_NAME[l.currency]}`));
    if (l.currency === "iron") bench.append(el("p", "np-text", `Valor médio de referência: ${num(suggestedPrice(l.itemId, l.qty))} Tostões.`));
    if (!l.mine && poor) act.append(el("p", "bad", `${MARKET_CURRENCY_NAME[l.currency]} insuficientes.`));
    act.append(button("np-go", l.mine ? "Sua listagem" : `Comprar · ${num(l.price)}`, () => { busy = true; send(Msg.MarketBuy, { id: l.id }); render(); }, !(l.mine || poor || busy)));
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
    if (!draft || draft.slot !== slot || draft.id !== id) draft = { slot, id, qty: max, cur: "iron", price: suggestedPrice(id, max) };
    const df = draft;
    df.qty = Math.min(df.qty, max);
    const form = el("div", "np-fields");
    form.style.marginTop = "8px";
    const sum = el("p");
    const go = button("np-go", "Pôr à venda", () => { busy = true; send(Msg.MarketList, { slot, qty: df.qty, price: df.price, currency: df.cur }); paint(); });
    const pricePanel = el("div", "mk-prices");
    pricePanel.setAttribute("aria-live", "polite");
    pricePanel.append(el("div", "mk-ph", "Consultando preços…"));
    let askTimer: ReturnType<typeof setTimeout> | undefined;
    const askSoon = () => { clearTimeout(askTimer); askTimer = setTimeout(askPrices, 300); };
    function paint() {
      const lim = MARKET_PRICE[df.cur], cn = MARKET_CURRENCY_NAME[df.cur];
      const have = df.cur === "obols" ? snap.obols : snap.iron;
      const minP = Math.max(lim.min, minListingPrice(id, df.qty, df.cur));
      const low = Number.isInteger(df.price) && df.price < minP;
      const bad = !(Number.isInteger(df.price) && df.price >= minP && df.price <= lim.max) || df.qty < 1 || df.qty > max;
      const fee = bad ? 0 : listingFee(df.price);
      sum.className = bad || have < fee ? "bad" : "";
      sum.textContent = bad ? (low ? `Preço mínimo para este item: ${num(minP)} ${cn}.` : `Preço de ${num(minP)} a ${num(lim.max)} ${cn}.`)
        : `Taxa de listagem: ${num(fee)} ${cn} · você recebe ${num(df.price)} (o preço inteiro) quando vender.${df.cur === "iron" ? ` Valor médio: ${num(itemValue(id) * df.qty)}.` : ""}${have < fee ? ` ${cn} insuficientes para a taxa.` : ""}`;
      go.disabled = bad || have < fee || busy;
    }
    const field = (label: string, control: HTMLElement) => { const l = el("label", "", label); l.append(control); form.append(l); };
    if (max > 1) {
      const iq = el("input"); iq.type = "number"; iq.min = "1"; iq.max = String(max); iq.value = String(df.qty); iq.dataset.k = "lq";
      iq.oninput = () => { df.qty = Math.max(1, Math.min(max, Math.floor(Number(iq.value) || 1))); paint(); askSoon(); };
      field("Quantidade", iq);
    }
    const sc = el("select"); sc.dataset.k = "lc"; sc.setAttribute("aria-label", "Moeda do preço");
    for (const [v, t] of [["iron", "Tostões"], ["obols", "Óbolos de Sangue"]] as const) { const o = el("option", "", t); o.value = v; o.selected = v === df.cur; sc.append(o); }
    field("Moeda", sc);
    const ip = el("input"); ip.type = "number"; ip.min = String(MARKET_PRICE[df.cur].min); ip.max = String(MARKET_PRICE[df.cur].max); ip.value = String(df.price); ip.dataset.k = "lp"; ip.inputMode = "numeric";
    ip.oninput = () => { df.price = Math.floor(Number(ip.value)); paint(); };
    sc.onchange = () => { df.cur = sc.value as MarketCurrency; df.price = df.cur === "obols" ? 1 : suggestedPrice(id, df.qty); ip.value = String(df.price); ip.min = String(MARKET_PRICE[df.cur].min); ip.max = String(MARKET_PRICE[df.cur].max); paint(); askPrices(); };
    field("Preço total", ip);
    bench.append(form, pricePanel);
    act.append(sum, go);
    // tocar numa linha da janela: preço = preço por unidade x quantidade escolhida (o servidor confere o resto)
    formCtx = { itemId: id, cur: () => df.cur, qty: () => df.qty, panel: pricePanel, fill: (unit) => { df.price = Math.max(0, Math.round(unit * df.qty)); ip.value = String(df.price); paint(); } };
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
      color: l.status === "active" ? "#2f6b24" : l.status === "sold" ? "#c9a45c" : "#a32414", end: money(coinIcon(l.currency), l.price),
      selected: l.id === pickedId, onClick: () => { pickedId = l.id; render(); },
    }))));
    const l = ls.find((x) => x.id === pickedId);
    if (l) {
      const d = ITEMS[l.itemId];
      show(bench, l.itemId, (d?.name ?? l.itemId) + (l.qty > 1 ? ` ×${l.qty}` : ""), [d ? brief(d) : "", status(l)], l);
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
      const c = formCtx;
      if (!c || c.itemId !== p.itemId || c.cur() !== p.currency) return; // resposta de outro item ou moeda: ignora
      const cn = MARKET_CURRENCY_NAME[p.currency];
      const f = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
      c.panel.replaceChildren(el("div", "mk-ph", priceHeadline(p, cn)));
      if (!p.rows.length) return;
      const list = el("div", "mk-pl");
      for (const r of sortByUnitPrice(p.rows, p.currency)) {
        const line = el("button", "mk-pline" + (r.row.mine ? " mine" : ""));
        line.type = "button";
        line.title = `Usar ${f(r.unit)} ${cn} por unidade (x ${c.qty()}) no preço`;
        line.setAttribute("aria-label", `${r.qty} por ${num(r.price)} ${cn}, ${f(r.unit)} por unidade, vendedor ${r.row.seller}`);
        line.append(el("span", "", `x${r.qty}`), el("span", "", `${num(r.price)} · ${r.row.seller}${r.row.mine ? " (você)" : ""}`), el("span", "mk-pu", `${f(r.unit)}/un`));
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
