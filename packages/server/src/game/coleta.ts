// Cargas e retorno dos nós de coleta. Na Zona 1 cada personagem tem os seus próprios nós (ninguém rouba o recurso do outro).
import { ITEMS, type DefinicaoRecurso } from "@frixep/shared";
import type { Inventory } from "./inventory.js";

type Estado = { cargas: number; voltaEm: number };
const estados = new Map<string, Map<string, Estado>>(); // personagem -> "zona:nó" -> estado (sobrevive à troca de zona; zera ao reiniciar o servidor)

export function temFerramenta(inv: Inventory, r: DefinicaoRecurso): boolean {
  return inv.slots.some((s) => { const t = s ? ITEMS[s.id]?.tool : undefined; return !!t && t.tipo === r.ferramentaNecessaria && t.tier >= r.tierMinimoFerramenta; });
}

export function cargasDe(char: string, no: string, r: DefinicaoRecurso, agora = Date.now()): number {
  const e = estados.get(char)?.get(no);
  if (!e || (e.cargas <= 0 && agora >= e.voltaEm)) return r.cargasMaximas;
  return e.cargas;
}

/** Gasta uma carga; devolve quantas sobraram. Zerou: o nó volta cheio depois do tempo de retorno. */
export function gastarCarga(char: string, no: string, r: DefinicaoRecurso, agora = Date.now()): number {
  const sobra = Math.max(0, cargasDe(char, no, r, agora) - 1);
  let m = estados.get(char);
  if (!m) estados.set(char, (m = new Map()));
  m.set(no, { cargas: sobra, voltaEm: sobra ? 0 : agora + r.respawnSegundos * 1000 });
  return sobra;
}

/** Nós esgotados deste personagem nesta zona: [id, segundos para voltar]. */
export function esgotados(char: string, zona: number, agora = Date.now()): [number, number][] {
  const out: [number, number][] = [];
  for (const [chave, e] of estados.get(char) ?? []) {
    const [z, id] = chave.split(":").map(Number);
    if (z === zona && e.cargas <= 0 && e.voltaEm > agora) out.push([id, Math.ceil((e.voltaEm - agora) / 1000)]);
  }
  return out;
}
