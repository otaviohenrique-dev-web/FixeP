// DURABILIDADE do equipamento. MÓDULO FOLHA (só tipos de items.ts), usado por gearBonuses.
// Regras do dono do jogo:
//  - cair para um INIMIGO (PvE) gasta durabilidade de cada peça vestida (PERDA_QUEDA pontos por queda);
//  - AMARELO com durabilidade <= 20%, VERMELHO com <= 15% (vermelho é o mais grave), QUEBRADO em 0;
//  - peça quebrada continua no slot (nunca some), mas NÃO dá nenhum bônus (stats, afixos, refino, gemas, kit, set) até ser consertada;
//  - só a Ferreira de Brasalume conserta; o custo cresce com o dano e com a raridade.
// Guardado como inteiro de 0 a 100 (%); ausente = 100 (itens antigos). Item do GM (gmv) e consumível não têm.
import type { ItemKind, Rarity } from "./items";

export const DU_MAX = 100;
/** pontos de durabilidade perdidos por peça a cada queda no PvE (único lugar a ajustar o balanceamento) */
export const PERDA_QUEDA = 8;
/** limiares (%): amarelo em <= 20, vermelho em <= 15, quebrado em 0 */
export const DU_AMARELO = 20;
export const DU_VERMELHO = 15;

export type EstadoDu = "ok" | "amarelo" | "vermelho" | "quebrado";

const EQUIPAVEIS: readonly ItemKind[] = ["weapon", "offhand", "helmet", "armor", "boots", "cape"];
/** Este tipo de item tem durabilidade? (equipamento sim; poção e material não) */
export const temDurabilidade = (kind: ItemKind): boolean => EQUIPAVEIS.includes(kind);

/** Durabilidade válida (valor do banco/cliente): inteiro de 0 a 100; ausente ou inválido = 100. */
export function duValido(v: unknown): number {
  if (v === undefined || v === null) return DU_MAX;
  const n = Number(v);
  return Number.isInteger(n) ? Math.max(0, Math.min(DU_MAX, n)) : DU_MAX;
}

export function estadoDu(v: unknown): EstadoDu {
  const d = duValido(v);
  return d <= 0 ? "quebrado" : d <= DU_VERMELHO ? "vermelho" : d <= DU_AMARELO ? "amarelo" : "ok";
}

/** Valor para gravar: undefined quando está 100% (não cria campo). */
export const duParaGravar = (v: unknown): number | undefined => { const d = duValido(v); return d >= DU_MAX ? undefined : d; };

/** Durabilidade depois de uma queda. */
export const duAposQueda = (v: unknown): number => Math.max(0, duValido(v) - PERDA_QUEDA);

/** Cores de alerta (amarelo/vermelho) usadas no cliente. */
export const COR_DU: Record<EstadoDu, string> = { ok: "", amarelo: "#f2c230", vermelho: "#e5302a", quebrado: "#e5302a" };

/** multiplicador de custo por raridade (Lixo → Ancestral); mesma escala do craft */
const MULT_RARIDADE: Record<Rarity, number> = { junk: 1, common: 1, uncommon: 2, rare: 4, epic: 7, legendary: 11, mythic: 16, ancestral: 24 };
/** Tostões por ponto de dano, antes do multiplicador de raridade */
export const REPARO_TOSTOES_POR_PONTO = 1;

/** Custo em Tostões para levar a peça a 100%. null = nada a consertar (ou item sem durabilidade). */
export function custoReparo(du: unknown, kind: ItemKind, rarity: Rarity): number | null {
  if (!temDurabilidade(kind)) return null;
  const dano = DU_MAX - duValido(du);
  if (dano <= 0) return null;
  return Math.ceil(dano * REPARO_TOSTOES_POR_PONTO * MULT_RARIDADE[rarity]);
}
