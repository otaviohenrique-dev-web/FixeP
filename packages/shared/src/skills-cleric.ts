import type { ActionSpec } from "./index";

/**
 * Skills NOVAS do Clérigo (Fase 2B; números da V2, docs/REVISAO_SKILLS_5X5.md). Ficam fora de CLASS_SPECS.actions (que tem as 6 chaves fixas) e são achadas pela chave
 * `cl_*` (SkillKey) em slots.ts: E da Maça, D do Elmo, R do Peitoral e F das Botas. Q (Cura em Área/Focada) e W (Compressor de Ar)
 * continuam as de sempre; Luz Divina (Cajado) e Julgamento (Cetro) são a ultimate e a skill3 atuais (ver CLASS_SPECS.cleric).
 */
export const CLERIC_EXTRA: Record<string, ActionSpec> = {
  // E (Maça): dano em área que cura os aliados da área por 50% do dano EFETIVAMENTE causado a monstros ou jogadores (o teto por uso conta o dano de até 3 alvos)
  cl_martelo: { kind: "rain", name: "Martelo Sagrado", key: "E", cd: 26, cost: 50, radius: 2.6, placeRange: 6, delayS: 0.5, fx: "holy", allyHealPct: 50, allyHealTargets: 3, icon: "healAoe", effects: [{ t: "damage", amount: 32 }] },
  // D (Elmo)
  cl_bencao: { kind: "support", name: "Bênção", key: "D", cd: 18, cost: 25, radius: 6, icon: "healAoe", effects: [{ t: "guard", pct: 22, s: 5 }] }, // guarda de grupo: não soma com outras guardas (vale a maior)
  cl_prece_mana: { kind: "support", name: "Prece de Mana", key: "D", cd: 22, cost: 20, radius: 0.1, icon: "healFocus", effects: [{ t: "mana", amount: 50 }] }, // só em si: recupera mana mesmo com todos de vida cheia
  cl_coragem: { kind: "support", name: "Aura de Coragem", key: "D", cd: 22, cost: 30, radius: 6, buffS: 5, dmgPct: 15, icon: "healAoe" }, // bônus de equipe: não soma com o Brado de Guerra (vale o maior)
  cl_elo: { kind: "resourceField", name: "Elo de Fé", key: "D", cd: 30, cost: 25, radius: 3, placeRange: 4, buffS: 5, effects: [{ t: "mana", amount: 8 }] },
  cl_fervor: { kind: "selfBuff", name: "Fervor Penitente", key: "D", cd: 22, cost: 20, buffS: 5, effects: [{ t: "selfDmg", pct: 16, s: 5 }] },
  // R (Peitoral)
  cl_purificar: { kind: "support", name: "Purificar", key: "R", cd: 16, cost: 25, radius: 6, icon: "healAoe", effects: [{ t: "heal", amount: 18 }, { t: "cleanse" }] }, // tira atordoamento e raiz de TODOS os aliados da área
  cl_escudo_fe: { kind: "healFocus", name: "Escudo da Fé", key: "R", cd: 14, cost: 30, range: 9, icon: "healFocus", effects: [{ t: "guard", pct: 40, s: 5 }] },
  cl_prece: { kind: "healFocus", name: "Prece Rápida", key: "R", cd: 8, cost: 28, range: 9, icon: "healFocus", effects: [{ t: "heal", amount: 44 }] },
  cl_luz_serena: { kind: "support", name: "Luz Serena", key: "R", cd: 22, cost: 35, radius: 5, effects: [{ t: "heal", amount: 20 }, { t: "guard", pct: 15, s: 3 }] },
  // F (Botas)
  cl_passo: { kind: "dashAlly", name: "Passo Sagrado", key: "F", cd: 12, cost: 20, range: 10, dash: 8, dashFree: 4, dashTime: 0.3, icon: "charge" }, // até 8 tiles rumo a um aliado; sem aliado, avanço curto (4) até a mira
  cl_pes_alados: { kind: "support", name: "Pés Alados", key: "F", cd: 25, cost: 30, radius: 6, speedPct: 35, speedS: 4, icon: "charge" },
  cl_ancora: { kind: "support", name: "Âncora Santa", key: "F", cd: 25, cost: 30, radius: 0.1, ccImmuneS: 2, icon: "shield" }, // só o próprio Clérigo (raio mínimo): não é aura de grupo
  cl_peregrino: { kind: "selfBuff", name: "Passo Peregrino", key: "F", cd: 22, cost: 20, buffS: 5, moveHastePct: 20, manaRegenPct: 30 },
  cl_impeto: { kind: "selfBuff", name: "Ímpeto Penitente", key: "F", cd: 20, cost: 20, buffS: 4, moveHastePct: 30, effects: [{ t: "selfDmg", pct: 10, s: 4 }] },
};
