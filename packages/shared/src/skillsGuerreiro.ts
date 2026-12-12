import type { ActionSpec } from "./index";

/**
 * Margem de reação da Fúria Sanguinária (Skills V2): depois de pagar o custo (15% da vida máxima) precisa SOBRAR pelo menos esta
 * porcentagem da vida máxima. Na prática a Fúria só inicia com mais de 50% de vida (15% de custo + 35% de margem): quem gasta vida
 * para causar mais dano fica sempre com folga para beber uma poção, ativar o Escudo de Aço ou recuar. O servidor confere (doAction).
 */
export const FURIA_MARGEM_VIDA_PCT = 35;

/**
 * Skills novas do Guerreiro (Fase 2B, revistas na V2: docs/REVISAO_SKILLS_5X5.md). Chaves "w_*" no pool da classe; slots.ts aponta as opções de arma/peça para elas.
 * Reaproveita os efeitos existentes; os novos são moveHaste, selfDmg, hpCost, twin e landing (ver ActionEffect).
 *
 * Skills V2 do Guerreiro, por slot (Q, W e a Queda do Colosso ficam em CLASS_SPECS.warrior):
 *   E  Espada Larga       Redemoinho: pressão próxima recorrente (24 s, 50 de Fúria, 26 de dano, lentidão de 30% por 2 s)
 *   E  Lâmina Rúnica      Sentença: abertura de foco de grupo (30 s, 60, 30 de dano, marca de vulnerabilidade de até 20% por 5 s, vale em PvP)
 *   E  Espada de Uma Mão  Golpe Cruzado: perseguição e duelo (28 s, 55, dois golpes de 22; o 2º é crítico garantido, também em PvP)
 */
export const SKILLS_GUERREIRO: Record<string, ActionSpec> = {
  // ---- E: ultimates de arma (Montante usa a Queda do Colosso, a "ultimate" de sempre)
  w_redemoinho: { kind: "ring", name: "Redemoinho de Lâminas", key: "E", cd: 24, cost: 50, offset: 0, radius: 3.2, icon: "hammer", effects: [{ t: "damage", amount: 26 }, { t: "slow", pct: 30, s: 2 }] },
  w_sentenca: { kind: "rain", name: "Sentença Rúnica", key: "E", cd: 30, cost: 60, radius: 3, placeRange: 6, delayS: 1.2, fx: "holy", icon: "hammer", effects: [{ t: "damage", amount: 30 }, { t: "shred", pct: 20, s: 5 }] },
  w_cruzado: { kind: "dashHit", name: "Golpe Cruzado", key: "E", cd: 28, cost: 55, dash: 3, dashTime: 0.2, radius: 1.4, icon: "charge", effects: [{ t: "damage", amount: 22 }, { t: "twin" }] }, // dois golpes de 22 (o 2º crítico garantido, também em PvP); o avanço curto (3, contra 4,5 da Investida) persegue sem substituí-la
  // ---- D: elmo
  w_grito: { kind: "tauntBuff", name: "Grito de Guerra", key: "D", cd: 16, cost: 25, buffS: 0, reduction: 0, tauntRadius: 7, tauntS: 4, icon: "shield" },
  w_olhar: { kind: "ring", name: "Olhar Aterrador", key: "D", cd: 18, cost: 30, offset: 0, radius: 5, icon: "chains", effects: [{ t: "slow", pct: 40, s: 3 }, { t: "shred", pct: 10, s: 4 }] }, // sem dano (o Redemoinho já fere e lentifica): apavorados, andam devagar e baixam a guarda (vale também em jogadores)
  // Brado de Guerra: aliados em volta (e você) causam mais dano por um tempo; não soma com a Aura de Coragem (vale o maior bônus). O Escudo de Aço do peitoral já provoca
  w_brado: { kind: "support", name: "Brado de Guerra", key: "D", cd: 22, cost: 25, radius: 6, buffS: 5, dmgPct: 12, icon: "hammer" },
  w_foco: { kind: "selfBuff", name: "Foco de Batalha", key: "D", cd: 22, cost: 25, icon: "charge", effects: [{ t: "hasteAttack", pct: 60, s: 5 }] },
  w_sede: { kind: "selfBuff", name: "Sede de Combate", key: "D", cd: 24, cost: 15, buffS: 6, manaRegenPct: 100, icon: "charge" },
  w_vigilia: { kind: "support", name: "Chamado do Vigia", key: "D", cd: 24, cost: 25, radius: 6, speedPct: 25, speedS: 4, icon: "charge" },
  // ---- R: peitoral (a primeira opção é a Cura de Emergência, a segunda o Escudo de Aço de sempre, "skill3")
  w_muralha: { kind: "support", name: "Muralha Inabalável", key: "R", cd: 24, cost: 35, radius: 6, icon: "shield", effects: [{ t: "guard", pct: 25, s: 4 }] },
  // Fúria Sanguinária: +35% de dano por 6 s e custa 15% da vida máxima, com risco claro: só inicia se depois do custo sobrar a margem de reação (hpKeepPct)
  w_furia: { kind: "selfBuff", name: "Fúria Sanguinária", key: "R", cd: 25, cost: 20, icon: "hammer", hpKeepPct: FURIA_MARGEM_VIDA_PCT, effects: [{ t: "selfDmg", pct: 35, s: 6 }, { t: "hpCost", pct: 15 }] },
  w_corte_voraz: { kind: "ring", name: "Corte Voraz", key: "R", cd: 18, cost: 30, radius: 2.4, effects: [{ t: "damage", amount: 22 }, { t: "hitHeal", amount: 12 }] },
  w_folego: { kind: "resourceField", name: "Ponto de Reunião", key: "R", cd: 30, cost: 20, radius: 3, placeRange: 4, buffS: 4, effects: [{ t: "mana", amount: 6 }] },
  // ---- F: botas
  w_salto: { kind: "dashHit", name: "Salto Sísmico", key: "F", cd: 18, cost: 30, dash: 4, dashTime: 0.3, radius: 2.4, icon: "charge", effects: [{ t: "damage", amount: 20 }, { t: "slow", pct: 40, s: 2 }, { t: "landing" }] }, // entrada em área sem novo atordoamento: a Investida (Q) já atordoa
  w_passada: { kind: "selfBuff", name: "Passada Veloz", key: "F", cd: 20, cost: 20, icon: "charge", buffS: 4, moveHastePct: 40 },
  // Pisão Repulsor: empurra 3 tiles para longe quem está colado (monstros e jogadores; em jogadores com resistência a deslocamento). O Olhar Aterrador já lentifica em volta
  w_pisao: { kind: "nova", name: "Pisão Repulsor", key: "F", cd: 12, cost: 20, radius: 2.4, knock: 3, icon: "hammer", effects: [{ t: "damage", amount: 14 }] },
  w_perseguicao: { kind: "dashHit", name: "Caçada Sangrenta", key: "F", cd: 17, cost: 25, dash: 4, dashTime: 0.3, radius: 1.5, effects: [{ t: "damage", amount: 20 }] },
  w_retirada: { kind: "selfBuff", name: "Retirada Tática", key: "F", cd: 20, cost: 20, buffS: 3, moveHastePct: 35, effects: [{ t: "cleanse" }] },
};
