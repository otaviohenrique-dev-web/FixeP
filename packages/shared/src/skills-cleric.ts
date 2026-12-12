import type { ActionSpec } from "./index";

/**
 * Skills NOVAS do Clérigo (Fase 2B). Ficam fora de CLASS_SPECS.actions (que tem as 6 chaves fixas) e são achadas pela chave
 * `cl_*` (SkillKey) em slots.ts: E da Maça, D do Elmo, R do Peitoral e F das Botas. Q (Cura em Área/Focada) e W (Compressor de Ar)
 * continuam as de sempre; Luz Divina (Cajado) e Julgamento (Cetro) são a ultimate e a skill3 atuais. Números provisórios (Fase 4).
 */
export const CLERIC_EXTRA: Record<string, ActionSpec> = {
  // E (Maça): dano em área que cura aliados próximos por parte do dano causado
  cl_martelo: { kind: "rain", name: "Martelo Sagrado", key: "E", cd: 36, cost: 70, radius: 2.6, placeRange: 6, delayS: 0.5, fx: "holy", allyHealPct: 50, icon: "healAoe", effects: [{ t: "damage", amount: 44 }] },
  // D (Elmo)
  cl_bencao: { kind: "support", name: "Bênção", key: "D", cd: 18, cost: 25, radius: 6, icon: "healAoe", effects: [{ t: "guard", pct: 22, s: 5 }] },
  cl_prece_mana: { kind: "support", name: "Prece de Mana", key: "D", cd: 22, cost: 20, radius: 0.1, icon: "healFocus", effects: [{ t: "mana", amount: 40 }] },
  cl_coragem: { kind: "support", name: "Aura de Coragem", key: "D", cd: 22, cost: 30, radius: 6, buffS: 5, dmgPct: 15, icon: "healAoe" },
  // R (Peitoral)
  cl_purificar: { kind: "support", name: "Purificar", key: "R", cd: 16, cost: 25, radius: 6, icon: "healAoe", effects: [{ t: "heal", amount: 18 }, { t: "cleanse" }] },
  cl_escudo_fe: { kind: "healFocus", name: "Escudo da Fé", key: "R", cd: 14, cost: 30, range: 9, icon: "healFocus", effects: [{ t: "guard", pct: 40, s: 5 }] },
  cl_prece: { kind: "healFocus", name: "Prece Rápida", key: "R", cd: 8, cost: 28, range: 9, icon: "healFocus", effects: [{ t: "heal", amount: 44 }] },
  // F (Botas)
  cl_passo: { kind: "dashAlly", name: "Passo Sagrado", key: "F", cd: 12, cost: 20, range: 10, dash: 8, dashTime: 0.3, icon: "charge" },
  cl_pes_alados: { kind: "support", name: "Pés Alados", key: "F", cd: 25, cost: 30, radius: 6, speedPct: 35, speedS: 4, icon: "charge" },
  cl_ancora: { kind: "support", name: "Âncora Santa", key: "F", cd: 25, cost: 30, radius: 0.1, ccImmuneS: 2, icon: "shield" },
};
