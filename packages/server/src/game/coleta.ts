// Cargas, recarga e lugar dos nós de coleta. O ponto é do MUNDO (um por zona e nó): todos os jogadores veem o mesmo
// nó no mesmo lugar e dividem as cargas dele; esgotado, muda de lugar para todos ao mesmo tempo.
// Fica em memória, fora das salas: sobrevive à sala vazia ser descartada e zera quando o servidor reinicia.
import { ITEMS, COLETA_ROTACAO_S, GRAUS, PROFISSOES, RECURSOS_COLETA, isTileBloqueado, nivelProfissao, tempoComFerramenta, tituloProfissao, type XpProfissoes, type MapaParseadoFrixeP, type DefinicaoRecurso, type TipoFerramenta } from "@frixep/shared";
import type { Inventory } from "./inventory.js";

/** `marco`: início da recarga da próxima carga. `geracao`: quantas vezes o nó já mudou de lugar. `mudaEm`: virada marcada (0 = nenhuma). */
type Estado = { cargas: number; marco: number; geracao: number; mudaEm: number };
const estados = new Map<string, Estado>(); // "zona:nó" -> estado

/** Trava de nível: recurso de grau N exige a profissão no nível N, seja qual for a zona ou a ferramenta. Devolve o aviso, ou null se liberado. */
export function faltaNivel(xp: XpProfissoes, r: DefinicaoRecurso): string | null {
  const n = GRAUS[r.tier].nivelNecessario;
  if (nivelProfissao(xp[r.profissao] ?? 0) >= n) return null;
  return `${r.nome} (${GRAUS[r.tier].nome}) exige ${PROFISSOES[r.profissao].nome} nível ${n}: ${tituloProfissao(r.profissao, n)}.`;
}

/** Grau da melhor ferramenta deste tipo na mochila (0 = nenhuma). */
export function grauFerramenta(inv: Inventory, tipo: TipoFerramenta): number {
  return inv.slots.reduce((g, s) => { const t = s ? ITEMS[s.id]?.tool : undefined; return t?.tipo === tipo ? Math.max(g, t.tier) : g; }, 0);
}
/** Tempo de canalização para este inventário; null = falta ferramenta (ou ela está dois graus abaixo). */
export const tempoDeColeta = (inv: Inventory, r: DefinicaoRecurso): number | null => tempoComFerramenta(r, grauFerramenta(inv, r.ferramentaNecessaria));

const rotacaoPadrao = () => Number(process.env.COLETA_ROTACAO_S) || COLETA_ROTACAO_S;
/** Primeira virada do rodízio depois de `agora` para o nó de índice `i` no mapa. */
export function proximaVirada(i: number, agora: number, rotacaoS = rotacaoPadrao()): number {
  const desloc = (i % 3) * (rotacaoS / 3);
  return ((Math.floor((agora / 1000 + desloc) / rotacaoS) + 1) * rotacaoS - desloc) * 1000;
}

/** Aplica o que o tempo fez: devolve as cargas que voltaram (uma por intervalo) e faz a mudança de lugar marcada. */
function atualizar(e: Estado, r: DefinicaoRecurso, agora: number): Estado {
  const intervalo = (r.recargaTotalSegundos * 1000) / r.cargasMaximas;
  if (e.cargas < r.cargasMaximas) {
    const voltaram = Math.max(0, Math.floor((agora - e.marco) / intervalo));
    e.cargas = Math.min(r.cargasMaximas, e.cargas + voltaram);
    e.marco += voltaram * intervalo;
  }
  if (e.mudaEm && agora >= e.mudaEm) { e.geracao++; e.mudaEm = 0; }
  return e;
}

export function cargasDe(no: string, r: DefinicaoRecurso, agora = Date.now()): number {
  const e = estados.get(no);
  return e ? atualizar(e, r, agora).cargas : r.cargasMaximas;
}

/**
 * Gasta uma carga do ponto; devolve quantas sobraram, ou -1 se não havia nenhuma (nada a entregar).
 * Conferir e gastar é um passo só, sem await: dois jogadores nunca tiram a mesma carga.
 * Esgotou: marca a mudança de lugar para a próxima virada do rodízio.
 */
export function gastarCarga(no: string, r: DefinicaoRecurso, indice: number, agora = Date.now(), rotacaoS = rotacaoPadrao()): number {
  let e = estados.get(no);
  if (!e) estados.set(no, (e = { cargas: r.cargasMaximas, marco: agora, geracao: 0, mudaEm: 0 }));
  atualizar(e, r, agora);
  if (e.cargas <= 0) return -1;
  if (e.cargas === r.cargasMaximas) e.marco = agora; // estava cheio: a recarga começa agora (parcial: o relógio que já corria continua)
  e.cargas--;
  if (!e.cargas && !e.mudaEm) e.mudaEm = proximaVirada(indice, agora, rotacaoS);
  return e.cargas;
}

/** Nós sem nenhuma carga nesta zona (só os ids: o tempo de volta não sai do servidor). */
export function esgotados(zona: number, mapa: MapaParseadoFrixeP, agora = Date.now()): number[] {
  return mapa.nosColeta.filter((n) => { const r = RECURSOS_COLETA[n.recursoId]; return r && cargasDe(`${zona}:${n.id}`, r, agora) <= 0; }).map((n) => n.id);
}

// ---------------------------------------------------------------- rodízio de lugares
const sorte = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x165667b1, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };
const gruposDe = new WeakMap<MapaParseadoFrixeP, Map<string, { pontos: [number, number][]; membros: number[] }>>();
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

/**
 * Onde cada nó está agora, para todos: [id, x, y]. Cada nó tem a sua fatia dos pontos (nunca dois no mesmo lugar);
 * o lugar só depende de quantas vezes ele já mudou, e cada mudança cai num ponto diferente do anterior.
 */
export function posicoesDosNos(mapa: MapaParseadoFrixeP, entrada: { x: number; y: number }, zona: number, agora = Date.now()): [number, number, number][] {
  const todos = pontosLivres(mapa, entrada);
  // nós com `area` (retângulo no .tmj) dividem só os pontos daquela área; os demais, o mapa todo
  let grupos = gruposDe.get(mapa);
  if (!grupos) {
    grupos = new Map<string, { pontos: [number, number][]; membros: number[] }>();
    const gs = grupos;
    mapa.nosColeta.forEach((no, i) => {
      const chave = no.area ? no.area.join(",") : "";
      let g = gs.get(chave);
      if (!g) gs.set(chave, (g = { pontos: no.area ? todos.filter(([x, y]) => x >= no.area![0] && y >= no.area![1] && x <= no.area![2] && y <= no.area![3]) : todos, membros: [] }));
      g.membros.push(i);
    });
    gruposDe.set(mapa, grupos);
  }
  return mapa.nosColeta.map((no, i) => {
    const g = grupos.get(no.area ? no.area.join(",") : "")!, n = g.membros.length, k = g.membros.indexOf(i);
    const fatia = Math.floor(g.pontos.length / n);
    if (!fatia) return [no.id, no.tileX, no.tileY];
    const e = estados.get(`${zona}:${no.id}`), r = RECURSOS_COLETA[no.recursoId];
    const geracao = e && r ? atualizar(e, r, agora).geracao : 0;
    const passo = fatia > 1 ? 1 + (sorte(i, 1) % (fatia - 1)) : 0;
    const [x, y] = g.pontos[k + n * ((sorte(i, 0) + geracao * passo) % fatia)];
    return [no.id, x, y];
  });
}
