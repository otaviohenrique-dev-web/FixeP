import { isTypingTarget } from "./keys";
import { ICONS } from "./inventory";
import { bindItemTip, bindDoubleTap, dicaDeToqueAberta, hideItemTip, type ItemTipData } from "./itemtip";
import { button, el, mountNpcPanel, num, title } from "./npcpanel";
import { ITEMS,INV_SLOTS, Msg, RARITY_COLOR, RARITY_NAME, COIN_IRON, COIN_OBOL, VAULT_PAGE, VAULT_PAGES, VAULT_SLOTS, type InventorySnapshot, type VaultSnapshot, type ItemDef, arteDoItem } from "@frixep/shared";

/**
 * Baú de armazenamento da cidade (DOM). O servidor decide tudo (distância, espaço, saldo): aqui só se mostra a fotografia e se pedem as ações.
 * Toque/clique seleciona; com um item da mochila selecionado, "Guardar" o leva ao baú (e vice-versa). Arrastar também funciona (computador).
 */
export interface VaultUi {
  setInventory(s: InventorySnapshot): void;
  setVault(v: VaultSnapshot): void;
  open(): void;
  close(): void;
  isOpen(): boolean;
  /** jogador ao alcance do baú: mostra o botão "Abrir o baú" (toque e tecla G) */
  setNear(near: boolean): void;
}

const CSS = `
.vt-near{position:fixed;left:50%;bottom:calc(max(96px,env(safe-area-inset-bottom)) + 70px);transform:translateX(-50%);z-index:18;display:none;min-height:42px;padding:0 18px;border-radius:21px;cursor:pointer;
  font:700 12px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;color:#fbe9bf;background:rgba(58,36,16,.9);border:2px solid #e0b565;box-shadow:0 4px 14px rgba(0,0,0,.6),0 0 18px rgba(255,170,70,.3);touch-action:manipulation}
.vt-near.show{display:block}
.vt-near kbd{margin-right:8px;font:inherit;opacity:.7}
@media (max-width:620px){.vt-near{bottom:calc(max(96px,env(safe-area-inset-bottom)) + 150px)}.vt-near kbd{display:none}}
.vt-back{position:fixed;inset:0;z-index:22;display:none;align-items:center;justify-content:center;background:rgba(14,8,4,.62);padding:10px}
.vt-back.open{display:flex}
.vt-grid{display:grid;gap:5px;margin-bottom:8px}
.vt-grid.v{grid-template-columns:repeat(6,minmax(0,1fr))}
.vt-grid.b{grid-template-columns:repeat(5,minmax(0,1fr))}
.vt-slot{position:relative;aspect-ratio:1;min-width:0;border-radius:3px;display:grid;place-items:center;padding:0;color:#e8d5ab;background:radial-gradient(circle,#4a3420,#1f140b 80%);border:2px solid var(--line);touch-action:manipulation}
.vt-slot[aria-pressed=true]{border-color:#fff2c0!important;box-shadow:0 0 0 2px var(--ac)}
.vt-slot.over{box-shadow:0 0 0 3px var(--ok)}
.vt-slot img{width:76%;height:76%;pointer-events:none}
.vt-qty{position:absolute;right:3px;bottom:2px;font:700 11px/1 "Cinzel",Georgia,serif;color:#fff;text-shadow:0 1px 3px #000}
.vt-coin{margin-bottom:12px}
.vt-coin>b{display:flex;align-items:center;gap:8px;font:700 13px/1.2 "Cinzel",Georgia,serif}
.vt-coin img{width:24px;height:24px}
.vt-qtyrow{width:100%}
`;

function brief(d: ItemDef): string {
  const o: string[] = [];
  if (d.dmgPct) o.push(`+${d.dmgPct}% poder`);
  if (d.hp) o.push(`+${d.hp} vida`);
  if (d.crit) o.push(`+${d.crit}% crít.`);
  if (d.dr) o.push(`−${d.dr}% dano`);
  if (d.heal) o.push(`cura ${d.heal}`);
  return `${RARITY_NAME[d.rarity]} · nv ${d.minLevel}${o.length ? " · " + o.join(" · ") : ""}`;
}

export function mountVault(opts: { send(type: string, payload: unknown): void }): VaultUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  let inv: InventorySnapshot = { inv: Array.from({ length: INV_SLOTS }, () => null), equip: { weapon: null, offhand: null, helmet: null, armor: null, boots: null, cape: null }, iron: 0, obols: 0 };
  let vault: VaultSnapshot = { slots: Array.from({ length: VAULT_SLOTS }, () => null), iron: 0, obols: 0 };
  let page = 0;
  let tab: "itens" | "moedas" = "itens";
  let sel: { side: "bag" | "vault"; i: number } | null = null;
  let qty = 1;
  let isNear = false;

  const near = el("button", "vt-near");
  near.type = "button";
  near.replaceChildren(el("kbd", "", "G"), document.createTextNode("Abrir o baú"));
  document.body.append(near);

  const back = el("div", "vt-back");
  const card = el("div");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  back.append(card);
  document.body.append(back);

  const isOpen = () => back.classList.contains("open");
  const close = () => { back.classList.remove("open"); sel = null; near.classList.toggle("show", isNear); };
  const open = () => { page = Math.min(page, VAULT_PAGES - 1); tab = "itens"; delete card.dataset.service; back.classList.add("open"); near.classList.remove("show"); opts.send(Msg.VaultOpen, {}); render(); };
  near.onclick = open;
  back.onclick = (e) => { if (e.target === back) close(); };

  const stackOf = (side: "bag" | "vault", i: number) => (side === "bag" ? inv.inv[i] : vault.slots[i]) ?? null;

  function slotBtn(side: "bag" | "vault", i: number): HTMLButtonElement {
    const st = stackOf(side, i);
    const b = el("button", "vt-slot");
    b.type = "button";
    const def = st ? ITEMS[st.id] : undefined;
    b.setAttribute("aria-pressed", String(!!sel && sel.side === side && sel.i === i));
    b.setAttribute("aria-label", def ? `${def.name}${st!.qty > 1 ? ` x${st!.qty}` : ""}` : "Espaço vazio");
    if (def && st) {
      b.style.borderColor = RARITY_COLOR[def.rarity] + "88";
      const im = el("img");
      im.src = `/assets/items/item_${arteDoItem(def.id)}.png`; im.alt = ""; im.draggable = false;
      // sem o PNG final: mostra o mesmo desenho provisório da mochila (antes ficava vazio)
      im.onerror = () => {
        const span = el("span", "vt-fb");
        span.style.cssText = `color:${RARITY_COLOR[def.rarity]};display:contents`;
        span.innerHTML = ICONS[def.kind as keyof typeof ICONS] ?? "";
        im.replaceWith(span);
      };
      b.append(im);
      if (st.qty > 1) b.append(el("span", "vt-qty", String(st.qty)));
      b.draggable = true;
      b.ondragstart = (e) => { e.dataTransfer?.setData("text/plain", `${side}:${i}`); sel = { side, i }; };
      // inspecionar: a mesma dica da mochila (PC: passar o mouse; celular: segurar)
      bindItemTip(b, () => tipDo(side, i));
      // um toque com a dica aberta (celular) só fecha a dica, sem selecionar nem mover o item
      b.addEventListener("click", (e) => { if (dicaDeToqueAberta(b)) { e.stopImmediatePropagation(); e.preventDefault(); hideItemTip(); } }, true);
    }
    // alvo de soltar: bolsa -> baú (espaço escolhido), baú -> bolsa, baú -> baú
    b.ondragover = (e) => { e.preventDefault(); b.classList.add("over"); };
    b.ondragleave = () => b.classList.remove("over");
    b.ondrop = (e) => {
      e.preventDefault();
      b.classList.remove("over");
      const [fs, fi] = String(e.dataTransfer?.getData("text/plain") ?? "").split(":");
      const from = Number(fi);
      if (!Number.isInteger(from)) return;
      const st0 = stackOf(fs as "bag" | "vault", from);
      if (fs === "bag" && side === "vault") opts.send(Msg.VaultDeposit, { slot: from, qty: st0?.qty, to: i });
      else if (fs === "vault" && side === "bag") opts.send(Msg.VaultWithdraw, { slot: from, qty: st0?.qty, to: i });
      else if (fs === "vault" && side === "vault") opts.send(Msg.VaultMove, { from, to: i });
      sel = null;
    };
    b.onclick = (e) => {
      if (e.shiftKey && st) { // Shift+clique (PC): manda a pilha inteira para o outro lado (mochila -> baú, baú -> mochila)
        if (side === "bag") opts.send(Msg.VaultDeposit, { slot: i, qty: st.qty });
        else opts.send(Msg.VaultWithdraw, { slot: i, qty: st.qty });
        sel = null;
        movidoEm = Date.now();
        return;
      }
      if (sel && sel.side === "vault" && side === "vault" && sel.i !== i && stackOf("vault", sel.i)) { // item do baú selecionado + outro espaço do baú: reorganiza
        opts.send(Msg.VaultMove, { from: sel.i, to: i });
        sel = null;
        return render();
      }
      if (Date.now() - movidoEm < 600) return; // o 2º toque do duplo toque já moveu: não seleciona o espaço
      if (sel && sel.side === side && sel.i === i) { sel = null; return render(); }
      sel = st ? { side, i } : null;
      qty = st ? st.qty : 1;
      render();
    };
    // duplo toque (celular) ou duplo clique (PC) move a pilha inteira; a chave identifica o espaço mesmo com o botão recriado
    bindDoubleTap(b, `${side}:${i}`, () => { if (st) move(side, i, st.qty); });
    return b;
  }

  /** dados da dica de um item do baú ou da mochila (na mochila, compara com a peça equipada do mesmo tipo) */
  function tipDo(side: "bag" | "vault", i: number): ItemTipData {
    const st = stackOf(side, i)!;
    const def = ITEMS[st.id];
    const slot = def.kind as keyof InventorySnapshot["equip"];
    const eq = slot in inv.equip ? ITEMS[inv.equip[slot] ?? ""] ?? null : null;
    return { def, cmp: eq && eq.id !== def.id ? eq : null, af: st.af, rf: st.rf, gm: st.gm };
  }

  let movidoEm = 0;
  function move(side: "bag" | "vault", i: number, n: number) {
    opts.send(side === "bag" ? Msg.VaultDeposit : Msg.VaultWithdraw, { slot: i, qty: n });
    sel = null;
    movidoEm = Date.now();
  }

  function coinRow(kind: "iron" | "obols"): HTMLElement {
    const c = kind === "iron" ? COIN_IRON : COIN_OBOL;
    const box = el("div", "np-box vt-coin");
    const label = el("b");
    const im = el("img"); im.src = `/assets/items/item_${arteDoItem(c.id)}.png`; im.alt = ""; im.onerror = () => { im.style.visibility = "hidden"; };
    label.append(im, document.createTextNode(c.name));
    const input = el("input");
    input.type = "number"; input.min = "1"; input.inputMode = "numeric"; input.placeholder = "Quantia";
    input.setAttribute("aria-label", `Quantia de ${c.name}`);
    const go = (dir: "in" | "out") => { const v = Math.floor(Number(input.value)); if (v >= 1) { opts.send(Msg.VaultCoins, { coin: kind, amount: v, dir }); input.value = ""; } };
    const row = el("div", "np-fields");
    row.append(input, button("np-go alt", "Guardar", () => go("in")), button("np-go alt", "Retirar", () => go("out")));
    box.append(label, el("p", "np-text", `Na mochila ${num(inv[kind])} · No baú ${num(vault[kind])}`), row);
    return box;
  }

  function render() {
    if (!isOpen()) return;
    hideItemTip(); // a grade é refeita: a dica antiga apontaria para um botão que já não existe
    const keep = document.activeElement instanceof HTMLInputElement ? { v: document.activeElement.value, label: document.activeElement.getAttribute("aria-label") } : null;
    const icon = (id: string) => `/assets/items/item_${arteDoItem(id)}.png`;
    const panel = mountNpcPanel(card, {
      name: "Baú de Brasalume",
      say: "Seu baú pessoal: o que você guarda aqui só você pega.",
      services: [{ id: "itens", label: "Itens", icon: icon("coin_bag") }, { id: "moedas", label: "Moedas", icon: icon(COIN_IRON.id) }],
      current: tab,
      coins: [{ icon: icon(COIN_IRON.id), value: num(inv.iron), label: COIN_IRON.name }, { icon: icon(COIN_OBOL.id), value: num(inv.obols), label: COIN_OBOL.name }],
      onService: (id) => { tab = id as typeof tab; sel = null; render(); },
      onClose: close,
    });
    if (tab === "itens") itens(panel.pick, panel.bench, panel.act);
    else {
      panel.pick.append(title("Guardar ou retirar moedas"), coinRow("iron"), coinRow("obols"));
      panel.bench.append(title("Guardado no baú"), el("p", "np-box", `${num(vault.iron)} ${COIN_IRON.short} · ${num(vault.obols)} ${COIN_OBOL.short}`));
    }
    panel.restoreScroll();
    if (keep?.label) { const inp = card.querySelector<HTMLInputElement>(`input[aria-label="${keep.label}"]`); if (inp) { inp.value = keep.v; inp.focus(); } }
  }

  function itens(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    const used = vault.slots.filter(Boolean).length;
    const pages = el("div", "np-chips");
    for (let p = 0; p < VAULT_PAGES; p++) {
      const cnt = vault.slots.slice(p * VAULT_PAGE, (p + 1) * VAULT_PAGE).filter(Boolean).length;
      const b = button("", `${p + 1} · ${cnt}/${VAULT_PAGE}`, () => { page = p; render(); });
      b.setAttribute("aria-pressed", String(p === page));
      pages.append(b);
    }
    const gv = el("div", "vt-grid v");
    for (let i = page * VAULT_PAGE; i < (page + 1) * VAULT_PAGE; i++) gv.append(slotBtn("vault", i));
    pick.append(title(`Baú · ${used}/${VAULT_SLOTS}`), pages, gv);

    const gb = el("div", "vt-grid b");
    for (let i = 0; i < INV_SLOTS; i++) gb.append(slotBtn("bag", i));
    bench.append(title(`Mochila · ${inv.inv.filter(Boolean).length}/${INV_SLOTS}`), gb);

    const st = sel ? stackOf(sel.side, sel.i) : null;
    if (!sel || !st || !ITEMS[st.id]) {
      act.append(el("p", "", "Toque num item. Duplo toque move a pilha inteira; segure para ver a dica."));
      return;
    }
    const d = ITEMS[st.id];
    const side = sel.side, idx = sel.i;
    act.append(el("p", "", `${d.name}${st.qty > 1 ? ` ×${st.qty}` : ""} · ${brief(d)}`));
    if (st.qty > 1) {
      const inp = el("input", "vt-qtyrow"); inp.type = "number"; inp.min = "1"; inp.max = String(st.qty); inp.value = String(Math.min(qty, st.qty)); inp.setAttribute("aria-label", "Quantidade");
      inp.oninput = () => { qty = Math.max(1, Math.min(st.qty, Math.floor(Number(inp.value)) || 1)); };
      act.append(inp);
    }
    act.append(button("np-go", side === "bag" ? "Guardar no baú" : "Levar na mochila", () => move(side, idx, st.qty > 1 ? Math.max(1, Math.min(st.qty, qty)) : 1)));
    if (side === "vault") act.append(el("p", "", "Toque em outro espaço do baú para trocar de lugar."));
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && isOpen()) { e.stopImmediatePropagation(); e.preventDefault(); close(); return; }
    if (isTypingTarget() || e.repeat) return;
    if (e.code === "KeyG" && isNear && !isOpen() && !document.querySelector(".ec-back.open, .iv-back.open, .gm-back.open")) { e.preventDefault(); open(); }
  }, true);

  return {
    setInventory(s) { inv = s; render(); },
    setVault(v) { vault = v; if (sel && !stackOf(sel.side, sel.i)) sel = null; render(); },
    open, close, isOpen,
    setNear(n) {
      isNear = n;
      near.classList.toggle("show", n && !isOpen() && !document.querySelector(".ec-back.open"));
      if (!n && isOpen()) close(); // afastou-se: o servidor também recusaria
    },
  };
}
