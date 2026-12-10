import type { ActionSpec } from "./index";

/**
 * Skills novas do Guerreiro (Fase 2B). Chaves "w_*" no pool da classe; slots.ts aponta as opções de arma/peça para elas.
 * Reaproveita os efeitos existentes; os novos são moveHaste, selfDmg, hpCost, twin e landing (ver ActionEffect).
 */
export const SKILLS_GUERREIRO: Record<string, ActionSpec> = {
  // ---- E: ultimates de arma (Montante usa a Queda do Colosso, a "ultimate" de sempre)
  w_redemoinho: { kind: "ring", name: "Redemoinho de Lâminas", key: "E", cd: 36, cost: 70, offset: 0, radius: 3.2, icon: "hammer", effects: [{ t: "damage", amount: 30 }, { t: "slow", pct: 30, s: 3 }] },
  w_sentenca: { kind: "rain", name: "Sentença Rúnica", key: "E", cd: 38, cost: 75, radius: 3, placeRange: 6, delayS: 1.2, fx: "holy", icon: "hammer", effects: [{ t: "damage", amount: 34 }, { t: "shred", pct: 20, s: 6 }] },
  w_cruzado: { kind: "dashHit", name: "Golpe Cruzado", key: "E", cd: 35, cost: 65, dash: 3, dashTime: 0.2, radius: 1.4, icon: "charge", effects: [{ t: "damage", amount: 40 }, { t: "twin" }] },
  // ---- D: elmo
  w_grito: { kind: "tauntBuff", name: "Grito de Guerra", key: "D", cd: 16, cost: 25, buffS: 0, reduction: 0, tauntRadius: 7, tauntS: 4, icon: "shield" },
  w_olhar: { kind: "ring", name: "Olhar Aterrador", key: "D", cd: 18, cost: 30, offset: 0, radius: 5, icon: "chains", effects: [{ t: "slow", pct: 40, s: 3 }, { t: "shred", pct: 10, s: 4 }] }, // sem dano (o Redemoinho já fere e lentifica): apavorados, andam devagar e baixam a guarda
  // Brado de Guerra: aliados em volta (e você) causam mais dano por um tempo (o Escudo de Aço do peitoral já provoca)
  w_brado: { kind: "support", name: "Brado de Guerra", key: "D", cd: 22, cost: 25, radius: 6, buffS: 5, dmgPct: 12, icon: "hammer" },
  w_foco: { kind: "selfBuff", name: "Foco de Batalha", key: "D", cd: 22, cost: 25, icon: "charge", effects: [{ t: "hasteAttack", pct: 60, s: 5 }] },
  // ---- R: peitoral (a primeira opção é o Escudo de Aço de sempre, "skill3")
  w_muralha: { kind: "support", name: "Muralha Inabalável", key: "R", cd: 24, cost: 35, radius: 6, icon: "shield", effects: [{ t: "guard", pct: 25, s: 4 }] },
  w_furia: { kind: "selfBuff", name: "Fúria Sanguinária", key: "R", cd: 25, cost: 20, icon: "hammer", effects: [{ t: "selfDmg", pct: 35, s: 6 }, { t: "hpCost", pct: 15 }] },
  // ---- F: botas
  w_salto: { kind: "dashHit", name: "Salto Sísmico", key: "F", cd: 18, cost: 30, dash: 4, dashTime: 0.3, radius: 2.4, icon: "charge", effects: [{ t: "damage", amount: 20 }, { t: "slow", pct: 40, s: 2 }, { t: "landing" }] }, // sem atordoar: a Investida (Q) já atordoa
  w_passada: { kind: "selfBuff", name: "Passada Veloz", key: "F", cd: 20, cost: 20, icon: "charge", buffS: 4, moveHastePct: 40 },
  // Pisão Repulsor: empurra para longe quem está colado (o Olhar Aterrador já lentifica em volta)
  w_pisao: { kind: "nova", name: "Pisão Repulsor", key: "F", cd: 12, cost: 20, radius: 2.4, knock: 3, icon: "hammer", effects: [{ t: "damage", amount: 14 }] },
};
