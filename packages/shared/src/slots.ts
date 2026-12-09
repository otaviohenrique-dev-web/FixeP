import { classAction, type ActionDef, type ActionId, type ActionModifier, type CharClass } from "./index";
import { ITEMS, WEAPON_TYPES } from "./items";
import { setDaPeca } from "./sets";

/**
 * SLOTS DE HABILIDADE (Fase 2A). Orientado a dados: a 2B só troca as listas abaixo por skills novas.
 *
 *   Q, W   fixas por classe (as de sempre: skill1 e skill2 da classe)
 *   E      ultimate DA ARMA equipada (ARMA_E, uma por tipo de arma)
 *   D      skill do ELMO     ┐ cada peça de set oferece 3 opções (OPCOES_PECA);
 *   R      skill do PEITORAL │ o jogador escolhe 1 clicando na peça no inventário
 *   F      skill das BOTAS   ┘ (a escolha é por slot de peça e fica no personagem)
 *
 * "Skill" aqui é a chave da ação no pool da classe (ActionId de CLASS_DEFS.actions). Na 2B, quando as skills novas
 * existirem, basta apontar as opções para elas (hoje várias opções são provisórias, marcadas `todo2b`).
 * O CLIENTE manda só o SLOT (intenção); o servidor resolve a skill pelo equipamento e pela escolha.
 */
export type SlotId = "attack" | "q" | "w" | "e" | "d" | "r" | "f" | "dodge";
export const SLOT_IDS: readonly SlotId[] = ["attack", "q", "w", "e", "d", "r", "f", "dodge"];
export const SLOT_TECLA: Record<SlotId, string> = { attack: "ESPAÇO", q: "Q", w: "W", e: "E", d: "D", r: "R", f: "F", dodge: "SHIFT" };

/** Slots que dependem de peça de set (e a peça de cada um). */
export type SlotPeca = "d" | "r" | "f";
export const SLOTS_PECA: readonly SlotPeca[] = ["d", "r", "f"];
export const SLOT_PECA: Record<SlotPeca, "helmet" | "armor" | "boots"> = { d: "helmet", r: "armor", f: "boots" };
export const PECA_SLOT: Record<"helmet" | "armor" | "boots", SlotPeca> = { helmet: "d", armor: "r", boots: "f" };
export const SLOT_PECA_NOME: Record<SlotPeca, string> = { d: "Elmo", r: "Peitoral", f: "Botas" };

/** Slots com skill fixa por classe: a chave da ação no pool da classe. */
export const SLOT_FIXO: Partial<Record<SlotId, ActionId>> = { attack: "attack", q: "skill1", w: "skill2", dodge: "dodge" };

/** Segundos sem causar nem receber dano para poder trocar a escolha de uma peça (ajustável). O servidor valida. */
export const SLOT_TROCA_FORA_COMBATE_S = 8;

export interface SkillOpt { skill: ActionId; todo2b?: boolean }

/** Ultimate (E) de cada tipo de arma. TODO-2B: as marcadas com `todo2b` são provisórias (a 2B cria a skill própria da arma). */
export const ARMA_E: Record<string, SkillOpt> = {
  // Guerreiro
  montante: { skill: "ultimate" }, // Queda do Colosso
  espada_larga: { skill: "skill3", todo2b: true },
  lamina_runica: { skill: "skill3", todo2b: true },
  espada_1m: { skill: "skill3", todo2b: true },
  // Arqueiro
  arco_longo: { skill: "ultimate" }, // Salva Final
  arco_curto: { skill: "skill3" }, // Chuva
  besta: { skill: "ultimate", todo2b: true },
  // Clérigo
  cajado_sagrado: { skill: "ultimate" }, // Luz Divina
  cetro: { skill: "skill3" }, // Julgamento
  maca: { skill: "ultimate", todo2b: true },
  // Mago
  orbe_instavel: { skill: "ultimate" }, // Meteoro
  cajado_arcano: { skill: "skill3" }, // Chuva de Fogo
  varinha: { skill: "mg_chain" }, // Raio em Cadeia
};

type TrioPeca = readonly [SkillOpt, SkillOpt, SkillOpt];
const o = (skill: ActionId, todo2b = true): SkillOpt => ({ skill, todo2b });
/**
 * Opções por classe e por slot de peça: 3 skills cada (a peça equipada mostra estas 3 e o jogador escolhe 1).
 * TODO-2B: só a primeira opção do R (a skill E de antes, redistribuída) é "real"; o resto é provisório.
 */
export const OPCOES_PECA: Record<CharClass, Record<SlotPeca, TrioPeca>> = {
  warrior: { d: [o("skill2"), o("skill1"), o("skill3")], r: [o("skill3", false), o("skill2"), o("ultimate")], f: [o("skill1"), o("ultimate"), o("skill2")] },
  archer: { d: [o("skill2"), o("skill1"), o("skill3")], r: [o("skill3", false), o("skill2"), o("ultimate")], f: [o("skill1"), o("ultimate"), o("skill2")] },
  cleric: { d: [o("skill2"), o("skill1"), o("skill3")], r: [o("skill3", false), o("skill2"), o("ultimate")], f: [o("skill1"), o("ultimate"), o("skill2")] },
  // Mago (2B): Elmo = Concentração, Barreira Arcana, Mente Clara · Peitoral = Nova Arcana, Escudo de Gelo, Duplo Arcano · Botas = Piscar, Rastro Gélido, Impulso Arcano
  mage: { d: [o("mg_focus", false), o("mg_barrier", false), o("mg_clear", false)], r: [o("mg_nova", false), o("mg_ice", false), o("mg_double", false)], f: [o("mg_blink", false), o("mg_trail", false), o("mg_haste", false)] },
};

/** Escolha por slot de peça: índice da opção (0 a 2). Ausente = 0 (primeira opção). */
export type EscolhasPeca = Partial<Record<SlotPeca, number>>;

/** Lê o JSON do personagem (ou um objeto) e devolve só índices válidos 0–2 de slots conhecidos. */
export function limparEscolhasPeca(raw: unknown): EscolhasPeca {
  let o: unknown = raw;
  if (typeof raw === "string") { try { o = JSON.parse(raw); } catch { o = {}; } }
  const out: EscolhasPeca = {};
  if (!o || typeof o !== "object") return out;
  for (const s of SLOTS_PECA) {
    const v = (o as Record<string, unknown>)[s];
    if (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 2) out[s] = v; // 0 é o padrão: não precisa gravar
  }
  return out;
}

/** O que importa do equipamento para os slots (ids de item, ou null/ausente). */
export interface EquipSlots { weapon?: string | null; helmet?: string | null; armor?: string | null; boots?: string | null }

/** Tipo de arma de um item equipável, só se for da classe. */
export function armaDaClasse(itemId: string | null | undefined, cls: CharClass): string | null {
  const d = itemId ? ITEMS[itemId] : undefined;
  if (!d || d.kind !== "weapon" || !d.wtype || WEAPON_TYPES[d.wtype]?.cls !== cls) return null;
  return d.wtype;
}

/** A peça é peça de set da classe e do slot certo? */
export function pecaValidaParaSlot(itemId: string | null | undefined, cls: CharClass, slot: SlotPeca): boolean {
  const d = itemId ? ITEMS[itemId] : undefined;
  if (!d || d.kind !== SLOT_PECA[slot]) return false;
  const set = setDaPeca(itemId);
  return !!set && set.classe === cls;
}

/** As 3 opções da peça do slot para a classe (para a UI e para validar a escolha). */
export const opcoesDaPeca = (cls: CharClass, slot: SlotPeca): readonly SkillOpt[] => OPCOES_PECA[cls]?.[slot] ?? [];

/**
 * A skill (chave no pool da classe) que o slot dispara AGORA, ou null se o slot está vazio
 * (sem a arma/peça equipada, ou peça de outra classe). Função pura: servidor decide, cliente só mostra.
 */
export function skillDoSlot(cls: CharClass, slot: SlotId, equip: EquipSlots, esc: EscolhasPeca): ActionId | null {
  const fixo = SLOT_FIXO[slot];
  if (fixo) return fixo;
  if (slot === "e") { const w = armaDaClasse(equip.weapon, cls); return w ? ARMA_E[w]?.skill ?? null : null; }
  if (slot === "d" || slot === "r" || slot === "f") {
    if (!pecaValidaParaSlot(equip[SLOT_PECA[slot]], cls, slot)) return null;
    return opcoesDaPeca(cls, slot)[esc[slot] ?? 0]?.skill ?? null;
  }
  return null;
}

/** Marca de "provisória" da skill do slot (para a UI avisar). */
export function slotProvisorio(cls: CharClass, slot: SlotId, equip: EquipSlots, esc: EscolhasPeca): boolean {
  if (slot === "e") { const w = armaDaClasse(equip.weapon, cls); return !!(w && ARMA_E[w]?.todo2b); }
  if (slot === "d" || slot === "r" || slot === "f") return !!opcoesDaPeca(cls, slot)[esc[slot] ?? 0]?.todo2b;
  return false;
}

/** A ação efetiva de um slot (skill resolvida + definição com variações), ou null se o slot está vazio. */
export function slotAction(cls: CharClass, slot: SlotId, equip: EquipSlots, esc: EscolhasPeca, qMode = 0, mods: readonly ActionModifier[] = []): { key: ActionId; def: ActionDef } | null {
  const key = skillDoSlot(cls, slot, equip, esc);
  return key ? { key, def: classAction(cls, key, qMode, mods) } : null;
}
