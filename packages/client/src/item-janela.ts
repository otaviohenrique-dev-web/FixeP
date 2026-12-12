import type { ItemDef } from "@frixep/shared";
import { COARSE, getItemTipContext, type ItemTipData } from "./itemtip";
import { mountPecaJanela, type ItemJanelaAcao, type PecaJanela } from "./peca-janela";
import { icon } from "./inventory";

/**
 * Janela "pergaminho" única do jogo: mochila, mercado, baú e ferreira abrem a MESMA janela (peca-janela.ts).
 * Contexto (classe, nível, equipamento) vem do mesmo contexto da dica, definido pela mochila.
 */
let jan: PecaJanela | null = null;
let escolher: ((slot: never, i: number) => void) | null = null;

export function setEscolherPeca(fn: (slot: never, i: number) => void): void { escolher = fn; }

export function janelaItem(): PecaJanela {
  return (jan ??= mountPecaJanela({
    getClass: () => getItemTipContext().getClass(),
    getLevel: () => getItemTipContext().getLevel(),
    escolher: (slot, i) => escolher?.(slot as never, i),
  }));
}

export interface ItemJanelaFonte extends ItemTipData { qty?: number; acoes?: ItemJanelaAcao[] }

/** abre a janela de um item fora da mochila; `get` devolve null quando o item some (a janela fecha) */
export function abrirJanelaItem(get: () => ItemJanelaFonte | null): void {
  janelaItem().abrir(() => {
    const f = get();
    if (!f) return null;
    const c = getItemTipContext();
    const def: ItemDef = f.def;
    const equip = c.getEquip?.() ?? {};
    const pv = c.previewPoder?.(def) ?? null;
    return { def, qty: f.qty, rf: f.rf, af: f.af, du: f.du, gm: f.gm, esc: "{}", iconHtml: icon(def), cmp: f.cmp ?? null, poder: pv, equip, acoes: f.acoes ?? [] };
  });
}

/**
 * Liga o clique/toque de um elemento à janela do item (no lugar da dica escura).
 * No toque espera um instante para não brigar com o duplo toque (ação rápida), como na mochila.
 */
export function bindJanelaItem(el: HTMLElement, get: () => ItemJanelaFonte | null, suprimir?: () => boolean): void {
  let t = 0;
  el.style.cursor = "help";
  el.addEventListener("click", (e) => {
    if (e.shiftKey && !COARSE) return; // Shift+clique é ação rápida da tela
    clearTimeout(t);
    const abrir = () => { if (!suprimir?.()) abrirJanelaItem(get); };
    if (!COARSE || e.detail === 0) abrir(); else t = window.setTimeout(abrir, 320);
  });
  el.addEventListener("dblclick", () => clearTimeout(t));
}
