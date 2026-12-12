// PROFICIÊNCIA de armas, mãos secundárias (e, na fase 2, peças de set): nível 1–100 por "chave de item-família".
// Módulo puro, compartilhado: o servidor decide e grava o XP; o cliente só recebe o estado e usa as mesmas fórmulas.
// XP só vem de ABATER inimigos reais com o item equipado (nunca de boneco de treino) e só se o grau do inimigo
// atingir o mínimo do nível atual (estilo Albion: "abata criaturas de grau N+ com a arma").
import { ITEMS, WEAPON_TYPES, EQUIP_SLOTS, RARITIES, type EquipSlot, type GearBonuses } from "./items";
import type { CharClass } from "./index";

export const PROF_NIVEL_MAX = 100;
/** Marcos reservados para desbloqueios (o conteúdo vem na fase 2). */
export const PROF_MARCOS: readonly number[] = [1, 25, 50, 75, 100];
/** Bônus de dano/efeito (pontos percentuais de dmgPct) por nível da PRÓPRIA proficiência: nível 100 = +3,5 pontos por peça
 *  (Fase 4A: 0,2 dava ~+140 pontos com tudo no 100; com 0,035 o teto equipado fica em ~+25, ver docs/BALANCEAMENTO_FASE4.md). */
export const PROF_BONUS_POR_NIVEL = 0.035;
/** Parcela (0–1) da soma das proficiências das OUTRAS peças do mesmo grupo e classe que também vale como bônus. Ajustável. */
export const PROF_PARCELA_IRMAS = 0.2;
/** XP de um abate comum (por item equipado). Chefe vale PROF_XP_CHEFE; cada grau acima do mínimo soma PROF_XP_POR_GRAU_EXTRA. */
export const PROF_XP_ABATE = 2;
export const PROF_XP_CHEFE = 20;
export const PROF_XP_POR_GRAU_EXTRA = 1;

/** Curva EXPONENCIAL: XP para sair do nível `n` e ir a n+1 = PROF_XP_BASE × PROF_XP_FATOR^(n−1).
 *  1→2: 4 XP (2 abates); 50→51: ~87; 99→100: ~1,9 mil (~950 abates de 2 XP). Total até o 100 ≈ 31,3 mil XP
 *  (até o 25: ~220; 50: ~1,3 mil; 75: ~6,4 mil). Tabela completa no PR / migração 028. */
export const PROF_XP_BASE = 4;
export const PROF_XP_FATOR = 1.065;
export const profXpParaProximo = (n: number): number => Math.round(PROF_XP_BASE * Math.pow(PROF_XP_FATOR, Math.max(1, n) - 1));
/** XP acumulado necessário para ESTAR no nível n (nível 1 = 0). */
export function profXpAcumulado(n: number): number {
  let t = 0;
  for (let i = 1; i < Math.min(n, PROF_NIVEL_MAX); i++) t += profXpParaProximo(i);
  return t;
}
const TETO_XP = profXpAcumulado(PROF_NIVEL_MAX);
export const profXpValido = (v: unknown): number => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(TETO_XP, Math.max(0, n)) : 0; };
/** Nível (1–100) para um total de XP. */
export function profNivel(xp: number): number {
  let n = 1, resto = profXpValido(xp);
  while (n < PROF_NIVEL_MAX && resto >= profXpParaProximo(n)) { resto -= profXpParaProximo(n); n++; }
  return n;
}

/** Grau (1–5) de uma criatura pelo nível dela: 1–3 → 1, 4–7 → 2, 8–13 → 3, 14–21 → 4, 22+ → 5. */
export const PROF_GRAU_POR_NIVEL: readonly number[] = [1, 4, 8, 14, 22];
export const grauDoInimigo = (nivel: number): number => PROF_GRAU_POR_NIVEL.filter((m) => nivel >= m).length || 1;
/** Grau mínimo do inimigo para render XP a quem está no nível n: n<15 → 1; <40 → 2; <70 → 3; <90 → 4; senão 5. */
export const profGrauMinimo = (n: number): number => (n < 15 ? 1 : n < 40 ? 2 : n < 70 ? 3 : n < 90 ? 4 : 5);

/** XP de um abate para quem está com `xpAtual`; 0 se o inimigo está abaixo do grau mínimo (ou o item já está no 100). */
export function profXpDoAbate(xpAtual: number, nivelInimigo: number, chefe: boolean): number {
  const n = profNivel(xpAtual);
  if (n >= PROF_NIVEL_MAX) return 0;
  const g = grauDoInimigo(nivelInimigo), min = profGrauMinimo(n);
  if (g < min) return 0;
  return Math.round((chefe ? PROF_XP_CHEFE : PROF_XP_ABATE) + (g - min) * PROF_XP_POR_GRAU_EXTRA);
}

// ------------------------------------------------------------ chaves (família de item)
export interface ChaveProf { chave: string; grupo: string; cls: CharClass; slot: EquipSlot }
const semRaridade = (id: string): string => { for (const r of RARITIES) if (id.endsWith(`_${r}`)) return id.slice(0, -r.length - 1); return id; };
/** Chave de proficiência do item: `arma:<tipo>`, `sec:<familia>` ou `peca:<classe>_<slot>` (fase 2 troca por chave de set). null = item sem proficiência. */
export function chaveProficiencia(itemId: string | null | undefined): ChaveProf | null {
  const d = itemId ? ITEMS[itemId] : undefined;
  if (!d || !d.cls) return null;
  if (d.kind === "weapon" && d.wtype && WEAPON_TYPES[d.wtype]) return { chave: `arma:${d.wtype}`, grupo: `arma:${d.cls}`, cls: d.cls, slot: "weapon" };
  if (d.kind === "offhand") return { chave: `sec:${semRaridade(d.id)}`, grupo: `sec:${d.cls}`, cls: d.cls, slot: "offhand" };
  if (d.kind === "helmet" || d.kind === "armor" || d.kind === "boots") return { chave: `peca:${semRaridade(d.id)}`, grupo: `peca:${d.cls}:${d.kind}`, cls: d.cls, slot: d.kind };
  return null;
}
/** Todas as chaves válidas (validação de dados vindos do banco). */
export const CHAVES_PROFICIENCIA: ReadonlySet<string> = new Set(Object.values(ITEMS).map((i) => chaveProficiencia(i.id)?.chave).filter((c): c is string => !!c));
export const chaveProfValida = (c: string): boolean => CHAVES_PROFICIENCIA.has(c);
const GRUPOS: Record<string, string[]> = {};
for (const c of CHAVES_PROFICIENCIA) { const i = Object.values(ITEMS).find((x) => chaveProficiencia(x.id)?.chave === c)!; const g = chaveProficiencia(i.id)!.grupo; (GRUPOS[g] ??= []).push(c); }

export type XpProficiencia = Record<string, number>;

/** Bônus (pontos de dmgPct) da chave: própria + PROF_PARCELA_IRMAS × soma das proficiências das irmãs do grupo. */
export function profBonusDaChave(c: ChaveProf, xp: XpProficiencia): number {
  const proprio = profNivel(xp[c.chave] ?? 0) * PROF_BONUS_POR_NIVEL;
  let irmas = 0;
  for (const o of GRUPOS[c.grupo] ?? []) if (o !== c.chave) irmas += profNivel(xp[o] ?? 0) * PROF_BONUS_POR_NIVEL;
  return Math.round((proprio + PROF_PARCELA_IRMAS * irmas) * 100) / 100;
}
/** Soma dos bônus do que está equipado (arma, mão secundária, peças). */
export function profBonusTotal(equip: Partial<Record<EquipSlot, string | null>>, xp: XpProficiencia, cls: CharClass): number {
  let t = 0;
  for (const s of EQUIP_SLOTS) { const c = chaveProficiencia(equip[s]); if (c && c.cls === cls) t += profBonusDaChave(c, xp); }
  return Math.round(t * 100) / 100;
}
/** Aplica o bônus ao GearBonuses (mesma função no servidor, no poder e no cliente). Não muda o original. */
export function aplicarProficiencia(gear: GearBonuses, equip: Partial<Record<EquipSlot, string | null>>, xp: XpProficiencia, cls: CharClass): GearBonuses {
  const b = profBonusTotal(equip, xp, cls);
  return b ? { ...gear, dmgPct: gear.dmgPct + b } : gear;
}

/** Linha de estado de uma chave, para o cliente. */
export interface ProfLinha { chave: string; xp: number; nivel: number; proximo: number; grauMin: number; marcos: number[] }
/** Subida de nível de um item: `itemId` é o item equipado que subiu (ícone e nome no aviso do cliente). */
export interface ProfSubida { chave: string; nivel: number; itemId: string }
export interface ProficienciaEvent { itens: ProfLinha[]; marcos: readonly number[]; subiu?: ProfSubida; subiram?: ProfSubida[] }
export function profLinha(chave: string, xp: number): ProfLinha {
  const n = profNivel(xp);
  return { chave, xp, nivel: n, proximo: n >= PROF_NIVEL_MAX ? 0 : profXpAcumulado(n + 1) - xp, grauMin: profGrauMinimo(n), marcos: PROF_MARCOS.filter((m) => n >= m) };
}
