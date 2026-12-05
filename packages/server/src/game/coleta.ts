// Cargas e retorno dos nós de coleta. Na Zona 1 cada personagem tem os seus próprios nós (ninguém rouba o recurso do outro).
import { ITEMS, COLETA_ROTACAO_S, isTileBloqueado, type MapaParseadoFrixeP, type DefinicaoRecurso } from "@frixep/shared";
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

// ---------------------------------------------------------------- rodízio de lugares
const sorte = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x165667b1, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };
const candidatos = new WeakMap<MapaParseadoFrixeP, [number, number][]>();

/** Pontos onde um nó pode nascer: alcançáveis a pé desde a entrada, numa grade de 4 tiles (dois nós nunca ficam colados). */
function pontosLivres(mapa: MapaParseadoFrixeP, entrada: { x: number; y: number }): [number, number][] {
  let out = candidatos.get(mapa);
  if (out) return out;
  const w = mapa.largura, h = mapa.altura, visto = new Uint8Array(w * h);
  const fila = [Math.round(entrada.y) * w + Math.round(entrada.x)];
  visto[fila[0]] = 1;
  for (let i = 0; i < fila.length; i++) {
    const x = fila[i] % w, y = Math.floor(fila[i] / w);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || visto[ny * w + nx] || isTileBloqueado(mapa, nx, ny)) continue;
      visto[ny * w + nx] = 1; fila.push(ny * w + nx);
    }
  }
  out = [];
  for (let y = 6; y < h - 6; y += 4) for (let x = 6; x < w - 6; x += 4) if (visto[y * w + x] && Math.hypot(x - entrada.x, y - entrada.y) > 8) out.push([x, y]);
  out.sort((a, b) => sorte(a[0], a[1]) - sorte(b[0], b[1]));
  candidatos.set(mapa, out);
  return out;
}

/** Onde cada nó está agora: [id, x, y]. Cada nó tem a sua fatia dos pontos (nunca dois no mesmo lugar) e sorteia um deles a cada rodízio. */
export function posicoesDosNos(mapa: MapaParseadoFrixeP, entrada: { x: number; y: number }, agora = Date.now(), rotacaoS = Number(process.env.COLETA_ROTACAO_S) || COLETA_ROTACAO_S): [number, number, number][] {
  const livres = pontosLivres(mapa, entrada), n = mapa.nosColeta.length;
  return mapa.nosColeta.map((no, i) => {
    const vez = Math.floor((agora / 1000 + (i % 3) * (rotacaoS / 3)) / rotacaoS);
    const fatia = Math.floor(livres.length / n);
    if (!fatia) return [no.id, no.tileX, no.tileY];
    const [x, y] = livres[i + n * (sorte(i, vez) % fatia)];
    return [no.id, x, y];
  });
}
