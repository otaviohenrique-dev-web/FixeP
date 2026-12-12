import { classAction, type ActionDef, type ActionId, type ActionModifier, type CharClass, type SkillKey } from "./index";
import { ITEMS, SET_KEYS, SET_NOMES, WEAPON_TYPES, type SetKey } from "./items";
import { setDaPeca } from "./sets";

/**
 * SLOTS DE HABILIDADE. A peça equipada determina a terceira opção do seu slot.
 *
 *   Q, W   fixas por classe (as de sempre: skill1 e skill2 da classe)
 *   E      ultimate DA ARMA equipada (ARMA_E, uma por tipo de arma)
 *   D      skill do ELMO     ┐ cada peça de set oferece 3 opções (2 comuns + 1 exclusiva);
 *   R      skill do PEITORAL │ o jogador escolhe 1 clicando na peça no inventário
 *   F      skill das BOTAS   ┘ (a escolha é por slot de peça e fica no personagem)
 *
 * "Skill" aqui é a chave da ação no pool da classe.
 * O CLIENTE manda só o SLOT (intenção); o servidor resolve a skill pelo equipamento e pela escolha.
 */
export type SlotId = "attack" | "q" | "w" | "e" | "d" | "r" | "f";
export const SLOT_IDS: readonly SlotId[] = ["attack", "q", "w", "e", "d", "r", "f"];
export const SLOT_TECLA: Record<SlotId, string> = { attack: "ESPAÇO", q: "Q", w: "W", e: "E", d: "D", r: "R", f: "F" };

/** Slots que dependem de peça de set (e a peça de cada um). */
export type SlotPeca = "d" | "r" | "f";
export const SLOTS_PECA: readonly SlotPeca[] = ["d", "r", "f"];
export const SLOT_PECA: Record<SlotPeca, "helmet" | "armor" | "boots"> = { d: "helmet", r: "armor", f: "boots" };
export const PECA_SLOT: Record<"helmet" | "armor" | "boots", SlotPeca> = { helmet: "d", armor: "r", boots: "f" };
export const SLOT_PECA_NOME: Record<SlotPeca, string> = { d: "Elmo", r: "Peitoral", f: "Botas" };

/** Slots com skill fixa por classe: a chave da ação no pool da classe. */
export const SLOT_FIXO: Partial<Record<SlotId, ActionId>> = { attack: "attack", q: "skill1", w: "skill2" };

/** Segundos sem causar nem receber dano para poder trocar a escolha de uma peça (ajustável). O servidor valida. */
export const SLOT_TROCA_FORA_COMBATE_S = 8;

/**
 * Balanceamento: ao ESCOLHER/TROCAR a skill de uma peça, TODAS as habilidades do personagem (Q, W, E, D, R, F)
 * entram em recarga por este tempo (a recarga já maior é mantida). Evita trocar de skill para reusar no meio da luta.
 */
export const SKILL_TROCA_CD_S = 6;

/**
 * Skills que NÃO interrompem o movimento (buffs de corrida/rastro, normalmente das botas): o personagem segue
 * para o mesmo destino ao usá-las. As que deslocam (esquiva, salto, piscar) continuam cortando o destino.
 */
export function mantemMovimento(def: Pick<ActionDef, "kind" | "moveHastePct" | "speedPct"> | null | undefined): boolean {
  if (!def) return false;
  return def.kind === "trail" || ((def.kind === "selfBuff" || def.kind === "support") && !!(def.moveHastePct || def.speedPct));
}

export interface SkillOpt { skill: SkillKey; todo2b?: boolean }

/** Ultimate (E) de cada tipo de arma. TODO-2B: as marcadas com `todo2b` são provisórias (a 2B cria a skill própria da arma). */
export const ARMA_E: Record<string, SkillOpt> = {
  // Guerreiro
  montante: { skill: "ultimate" }, // Queda do Colosso
  espada_larga: { skill: "w_redemoinho" }, // Redemoinho de Lâminas
  lamina_runica: { skill: "w_sentenca" }, // Sentença Rúnica
  espada_1m: { skill: "w_cruzado" }, // Golpe Cruzado
  // Arqueiro
  arco_longo: { skill: "ultimate" }, // Salva Final
  arco_curto: { skill: "skill3" }, // Chuva
  besta: { skill: "x_virote" }, // Virote Explosivo
  // Clérigo
  cajado_sagrado: { skill: "ultimate" }, // Luz Divina
  cetro: { skill: "skill3" }, // Julgamento
  maca: { skill: "cl_martelo" }, // Martelo Sagrado
  // Mago
  orbe_instavel: { skill: "ultimate" }, // Meteoro
  cajado_arcano: { skill: "skill3" }, // Chuva de Fogo
  varinha: { skill: "mg_chain" }, // Raio em Cadeia
};

/** Skill padrão de todo peitoral (1ª opção do R em todas as classes). */
export const CURA_EMERGENCIA = "pc_emergencia";

type TrioPeca = readonly [SkillOpt, SkillOpt, SkillOpt];
const o = (skill: SkillKey, todo2b = true): SkillOpt => ({ skill, todo2b });
/**
 * Opções base do primeiro conjunto (s0). As duas primeiras são compartilhadas com s1 e s2;
 * a terceira de cada conjunto está em TERCEIRA_POR_SET.
 */
export const OPCOES_PECA: Record<CharClass, Record<SlotPeca, TrioPeca>> = {
  // Polimento: cada opção tem mecânica própria, diferente de Q/W/E da classe e das outras opções.
  // R: a 1ª opção (padrão) de TODO peitoral é a Cura de Emergência (pc_emergencia, canalizada; skills-peca.ts).
  warrior: {
    d: [o("w_brado", false), o("w_foco", false), o("w_olhar", false)],
    r: [o(CURA_EMERGENCIA, false), o("w_furia", false), o("skill3", false)],
    f: [o("w_salto", false), o("w_passada", false), o("w_pisao", false)],
  },
  archer: {
    d: [o("x_olhar_aguia", false), o("x_rede", false), o("x_aviso", false)],
    r: [o(CURA_EMERGENCIA, false), o("x_rajada", false), o("x_vigor", false)],
    f: [o("x_rolamento", false), o("x_passo", false), o("x_estrepes", false)],
  },
  cleric: {
    d: [o("cl_bencao", false), o("cl_prece_mana", false), o("cl_elo", false)],
    r: [o(CURA_EMERGENCIA, false), o("cl_purificar", false), o("cl_escudo_fe", false)],
    f: [o("cl_passo", false), o("cl_pes_alados", false), o("cl_peregrino", false)],
  },
  mage: {
    d: [o("mg_focus", false), o("mg_barrier", false), o("mg_chama_interior", false)],
    r: [o(CURA_EMERGENCIA, false), o("mg_nova", false), o("mg_double", false)],
    f: [o("mg_blink", false), o("mg_haste", false), o("mg_brasas", false)],
  },
};

/** A terceira opção pertence à peça, não ao slot da classe. As duas primeiras permanecem familiares. */
export const TERCEIRA_POR_SET: Record<CharClass, Record<SlotPeca, Record<SetKey, SkillOpt>>> = {
  warrior: {
    d: { s0: o("w_olhar", false), s1: o("w_sede", false), s2: o("w_vigilia", false) },
    r: { s0: o("skill3", false), s1: o("w_corte_voraz", false), s2: o("w_folego", false) },
    f: { s0: o("w_pisao", false), s1: o("w_perseguicao", false), s2: o("w_retirada", false) },
  },
  archer: {
    d: { s0: o("x_aviso", false), s1: o("x_respiro", false), s2: o("x_olho_sombra", false) },
    r: { s0: o("x_vigor", false), s1: o("x_tiro_certeiro", false), s2: o("x_cobertura_folhas", false) },
    f: { s0: o("x_estrepes", false), s1: o("x_avanco", false), s2: o("x_armadilha", false) },
  },
  cleric: {
    d: { s0: o("cl_elo", false), s1: o("cl_fervor", false), s2: o("cl_coragem", false) },
    r: { s0: o("cl_escudo_fe", false), s1: o("cl_prece", false), s2: o("cl_luz_serena", false) },
    f: { s0: o("cl_peregrino", false), s1: o("cl_impeto", false), s2: o("cl_ancora", false) },
  },
  mage: {
    d: { s0: o("mg_chama_interior", false), s1: o("mg_circulo", false), s2: o("mg_gelo_area", false) },
    r: { s0: o("mg_double", false), s1: o("mg_clear", false), s2: o("mg_ice", false) },
    f: { s0: o("mg_brasas", false), s1: o("mg_teleflux", false), s2: o("mg_trail", false) },
  },
};

/** Também serve às telas de planejamento que ainda não possuem uma instância de item. */
export function opcoesDoSet(cls: CharClass, slot: SlotPeca, key: SetKey): TrioPeca {
  const [primeira, segunda] = OPCOES_PECA[cls][slot];
  return [primeira, segunda, TERCEIRA_POR_SET[cls][slot][key]];
}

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

/** As 3 opções da peça equipada. Sem item, devolve a referência s0 para ferramentas antigas. */
export function opcoesDaPeca(cls: CharClass, slot: SlotPeca, itemId?: string | null): readonly SkillOpt[] {
  if (!itemId) return OPCOES_PECA[cls]?.[slot] ?? [];
  if (!pecaValidaParaSlot(itemId, cls, slot)) return [];
  const setId = setDaPeca(itemId)!.id;
  const index = SET_NOMES[cls].findIndex((s) => s.id === setId);
  return index < 0 ? [] : opcoesDoSet(cls, slot, SET_KEYS[index]);
}

/**
 * A skill (chave no pool da classe) que o slot dispara AGORA, ou null se o slot está vazio
 * (sem a arma/peça equipada, ou peça de outra classe). Função pura: servidor decide, cliente só mostra.
 */
export function skillDoSlot(cls: CharClass, slot: SlotId, equip: EquipSlots, esc: EscolhasPeca): SkillKey | null {
  const fixo: SkillKey | undefined = SLOT_FIXO[slot];
  if (fixo) return fixo;
  if (slot === "e") { const w = armaDaClasse(equip.weapon, cls); return w ? ARMA_E[w]?.skill ?? null : null; }
  if (slot === "d" || slot === "r" || slot === "f") {
    if (!pecaValidaParaSlot(equip[SLOT_PECA[slot]], cls, slot)) return null;
    return opcoesDaPeca(cls, slot, equip[SLOT_PECA[slot]])[esc[slot] ?? 0]?.skill ?? null;
  }
  return null;
}

/** Marca de "provisória" da skill do slot (para a UI avisar). */
export function slotProvisorio(cls: CharClass, slot: SlotId, equip: EquipSlots, esc: EscolhasPeca): boolean {
  if (slot === "e") { const w = armaDaClasse(equip.weapon, cls); return !!(w && ARMA_E[w]?.todo2b); }
  if (slot === "d" || slot === "r" || slot === "f") return !!opcoesDaPeca(cls, slot, equip[SLOT_PECA[slot]])[esc[slot] ?? 0]?.todo2b;
  return false;
}

/** A ação efetiva de um slot (skill resolvida + definição com variações), ou null se o slot está vazio. */
export function slotAction(cls: CharClass, slot: SlotId, equip: EquipSlots, esc: EscolhasPeca, qMode = 0, mods: readonly ActionModifier[] = []): { key: SkillKey; def: ActionDef } | null {
  const key = skillDoSlot(cls, slot, equip, esc);
  return key ? { key, def: classAction(cls, key, qMode, mods) } : null;
}
