import {
  ITEMS, Msg, RARITY_COLOR, RARITY_NAME, COIN_IRON, COIN_OBOL, BREAK_CONFIRM_FROM, rarityIndex, itemValue, buyPrice, sellPrice, shopStock,
  type CharClass, type InventorySnapshot, type ItemDef, type NpcDef, arteDoItem } from "@frixep/shared";
import { bindItemTip, hideItemTip } from "./itemtip";
import { button, el, empty, grid, itemCard, matTile, mats, mountNpcPanel, num, preview, title } from "./npcpanel";

/** Loja do comerciante, na moldura dos NPCs. Só apresentação: preços e regras são os do servidor. */
const icon = (id: string) => `/assets/items/item_${arteDoItem(id)}.png`;

/** resumo curto dos atributos de um item */
export function brief(d: ItemDef): string {
  const o: string[] = [];
  if (d.dmgPct) o.push(`+${d.dmgPct}% poder`);
  if (d.hp) o.push(`+${d.hp} vida`);
  if (d.crit) o.push(`+${d.crit}% crít.`);
  if (d.dr) o.push(`−${d.dr}% dano`);
  if (d.cdr) o.push(`−${d.cdr}% recarga`);
  if (d.mana) o.push(`+${d.mana} rec.`);
  if (d.regen) o.push(`+${d.regen}/s`);
  if (d.heal) o.push(`cura ${d.heal}`);
  return `${RARITY_NAME[d.rarity]} · nv ${d.minLevel}${o.length ? " · " + o.join(" · ") : ""}`;
}

export function createComerciante(opts: { card: HTMLElement; send(type: string, payload: unknown): void; getClass(): CharClass; onClose(): void }) {
  let tab: "buy" | "sell" = "buy";
  let buyId = "";
  let sellSlot = -1;
  let confirming = false; // venda de item raro: pede um segundo clique
  let npc: NpcDef | null = null;
  let snap: InventorySnapshot;
  /** venda enviada ao servidor: ao chegar o novo inventário, a seleção acompanha a mochila */
  let pendingSell: { slot: number; snap: InventorySnapshot } | null = null;

  const equippedOf = (kind: string): ItemDef | null => { const id = (snap.equip as Record<string, string | null>)[kind]; return id ? ITEMS[id] ?? null : null; };
  const owned = (id: string) => snap.inv.reduce((n, s) => n + (s?.id === id ? s.qty : 0), 0);

  function render(n: NpcDef, s: InventorySnapshot) {
    npc = n;
    snap = s;
    hideItemTip();
    const panel = mountNpcPanel(opts.card, {
      name: `${n.name}, o ${n.title}`,
      say: tab === "buy" ? "Compro barato, vendo caro. Nada é de graça no submundo." : "Mostre o que traz. Pago pouco, mas pago na hora.",
      portrait: "/assets/placeholder/npc_merchant.png",
      services: [{ id: "buy", label: "Comprar", icon: icon(COIN_IRON.id) }, { id: "sell", label: "Vender", icon: icon("coin_bag") }],
      current: tab,
      coins: [{ icon: icon(COIN_IRON.id), value: num(s.iron), label: COIN_IRON.name }, { icon: icon(COIN_OBOL.id), value: num(s.obols), label: COIN_OBOL.name }],
      onService: (id) => { tab = id as typeof tab; sellSlot = -1; confirming = false; redraw(); },
      onClose: opts.onClose,
    });
    if (tab === "buy") buy(panel); else sell(panel);
    panel.restoreScroll();
  }
  const redraw = () => { if (npc) render(npc, snap); };

  /** ficha completa do item (atributos, classe, nível), igual à da mochila */
  function show(bench: HTMLElement, d: ItemDef, extra: string) {
    const p = preview(icon(d.id), d.name, [d.kind === "potion" ? d.desc : brief(d), extra], RARITY_COLOR[d.rarity]);
    bindItemTip(p, () => ({ def: d, cmp: d.kind !== "potion" ? equippedOf(d.kind) : null }));
    bench.append(p);
  }

  function buy({ pick, bench, act }: ReturnType<typeof mountNpcPanel>) {
    const stock = shopStock(opts.getClass());
    if (!stock.includes(buyId)) buyId = stock[0] ?? "";
    pick.append(title("O que vai levar?"), grid(stock.map((id) => itemCard({
      icon: icon(id), name: ITEMS[id].name, color: RARITY_COLOR[ITEMS[id].rarity], tag: num(buyPrice(id)),
      selected: id === buyId, onClick: () => { buyId = id; redraw(); },
    }))));
    pick.append(el("p", "np-text", "O comerciante só vende poções. Equipamento se coleta e fabrica com a Brasa, ou vem de inimigos e chefes."));
    const d = ITEMS[buyId];
    if (!d) return;
    const p = buyPrice(buyId);
    const missing = snap.iron < p;
    show(bench, d, `Na mochila: ${owned(buyId)}`);
    bench.append(title("Preço"), mats([matTile({ icon: icon(COIN_IRON.id), name: COIN_IRON.name, qty: `${num(snap.iron)} / ${num(p)}`, missing })]));
    if (missing) act.append(el("p", "bad", `Faltam ${num(p - snap.iron)} ${COIN_IRON.short}.`));
    const send = (qty: number) => opts.send(Msg.ShopBuy, { npc: npc!.id, id: buyId, qty });
    act.append(button("np-go", `Comprar · ${num(p)}`, () => send(1), !missing));
    if (d.kind === "potion") act.append(button("np-go alt", `Comprar 5 · ${num(p * 5)}`, () => send(5), snap.iron >= p * 5));
  }

  /** item válido (existe e tem definição) na posição da mochila */
  const sellable = (i: number) => { const st = snap.inv[i]; return !!st && !!ITEMS[st.id]; };

  /**
   * Depois de uma venda, escolhe o próximo item: o que ocupou a mesma posição; se era o último, o anterior.
   * Pilha que ainda tem unidades fica no mesmo slot (cai no primeiro caso). Mochila vazia: sem seleção.
   */
  function followSale(slot: number) {
    if (sellable(slot)) { sellSlot = slot; return; }
    for (let i = slot + 1; i < snap.inv.length; i++) if (sellable(i)) { sellSlot = i; return; }
    for (let i = Math.min(slot, snap.inv.length) - 1; i >= 0; i--) if (sellable(i)) { sellSlot = i; return; }
    sellSlot = -1;
  }

  function sell({ pick, bench, act }: ReturnType<typeof mountNpcPanel>) {
    if (pendingSell && snap !== pendingSell.snap) {
      followSale(pendingSell.slot);
      confirming = false;
      pendingSell = null;
    }
    if (!sellable(sellSlot)) { sellSlot = -1; confirming = false; }
    const cards: HTMLElement[] = [];
    snap.inv.forEach((st, i) => {
      if (!st || !ITEMS[st.id]) return;
      cards.push(itemCard({
        icon: icon(st.id), name: ITEMS[st.id].name, color: RARITY_COLOR[ITEMS[st.id].rarity], tag: st.qty > 1 ? `×${st.qty}` : undefined,
        selected: i === sellSlot, onClick: () => { sellSlot = i; confirming = false; redraw(); },
      }));
    });
    pick.append(title("Sua mochila"), cards.length ? grid(cards) : empty("Sua mochila está vazia."));
    pick.append(el("p", "np-text", "Só o que está na mochila se vende (equipado, não). O comerciante paga bem menos que o valor médio."));
    const st = snap.inv[sellSlot];
    const d = st ? ITEMS[st.id] : null;
    if (!st || !d) { bench.append(empty("Escolha um item para ver quanto ele paga.")); return; }
    const slot = sellSlot;
    const each = sellPrice(st.id);
    show(bench, d, `Valor médio ${num(itemValue(st.id))}`);
    bench.append(title("Você recebe"), mats([matTile({ icon: icon(COIN_IRON.id), name: "Por unidade", qty: num(each) })]));
    const strong = rarityIndex(d.rarity) >= BREAK_CONFIRM_FROM;
    if (confirming) act.append(el("p", "bad", `${d.name} é um item ${RARITY_NAME[d.rarity].toLowerCase()}. Toque de novo para vender.`));
    act.append(button("np-go", confirming ? "Confirmar venda?" : `Vender · ${num(each)}`, () => {
      if (strong && !confirming) { confirming = true; redraw(); return; }
      confirming = false;
      pendingSell = { slot, snap };
      opts.send(Msg.ShopSell, { npc: npc!.id, slot, qty: 1 });
    }));
    if (st.qty > 1) act.append(button("np-go alt", `Vender tudo (${st.qty}) · ${num(each * st.qty)}`, () => { confirming = false; pendingSell = { slot, snap }; opts.send(Msg.ShopSell, { npc: npc!.id, slot, qty: st.qty }); }));
  }

  return { render, reset() { tab = "buy"; buyId = ""; sellSlot = -1; confirming = false; pendingSell = null; } };
}
