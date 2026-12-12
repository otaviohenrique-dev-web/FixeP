import type { ActionSpec } from "./index";

/**
 * Skills NOVAS do Mago (Fase 2B). Ficam num registro à parte (não nas `actions` base da classe): o slot aponta para a chave daqui.
 * Mana, recargas e danos seguem a faixa atual (peça 20–40 de Mana, recarga 8–25 s); o balanceamento fino é da Fase 4.
 * Efeitos novos (genéricos, lidos pelo servidor): chain, selfBuff, nova, blink, trail e os campos manaRegenPct, cdrPct, absorb, doubleS, moveHastePct.
 */
export type MagoSkillId =
  | "mg_chain" // E da Varinha
  | "mg_focus" | "mg_barrier" | "mg_clear" // D (Elmo)
  | "mg_nova" | "mg_ice" | "mg_double" // R (Peitoral)
  | "mg_blink" | "mg_trail" | "mg_haste"
  | "mg_chama_interior" | "mg_circulo" | "mg_gelo_area" | "mg_brasas" | "mg_teleflux"; // variantes de conjunto

export const MAGO_SKILL_IDS: readonly MagoSkillId[] = ["mg_chain", "mg_focus", "mg_barrier", "mg_clear", "mg_nova", "mg_ice", "mg_double", "mg_blink", "mg_trail", "mg_haste", "mg_chama_interior", "mg_circulo", "mg_gelo_area", "mg_brasas", "mg_teleflux"];

/**
 * Skills V2 (docs/REVISAO_SKILLS_5X5.md), regras do Mago que o servidor lê:
 *  - Duplo Arcano: a cópia SÓ repete dano (sem atordoamento, raiz, lentidão, quebra, cura, empurrão, zona nem armadilha) e, contra
 *    JOGADORES, vale esta fração do dano. Teto de dano do par por alvo = 1 + DUPLO_COPIA_PVP vezes o dano de uma conjuração.
 *  - Mente Clara (trava): ver recargaMenteClara.
 */
export const DUPLO_COPIA_PVP = 0.5;

/**
 * Recarga (s) de uma skill que COMEÇA agora, com a redução da Mente Clara. Trava V2:
 *  - a redução vale só para recargas que começam durante a janela (o servidor a aplica ao usar a skill, nunca sobre uma recarga que já corria:
 *    uma E em recarga continua com o tempo que tinha);
 *  - a E (`ehE`) nunca volta antes de a janela acabar (`restanteJanelaS`): não dá para usar a E duas vezes dentro da janela.
 */
export function recargaMenteClara(cd: number, reducaoPct: number, ehE: boolean, restanteJanelaS: number): number {
  const reduzida = cd * (1 - Math.max(0, reducaoPct) / 100);
  return ehE && reducaoPct > 0 ? Math.max(reduzida, restanteJanelaS) : reduzida;
}

export const MAGO_SPECS: Record<MagoSkillId, ActionSpec> = {
  // Raio que salta entre até 3 alvos (monstros ou, em PvP, jogadores hostis; o primeiro é o mais perto da mira). V2: o dano cai a cada salto
  // (chainFalloff 0,71 => 38 / 27 / 19), em vez de 58 por alvo sem perda.
  mg_chain: { kind: "chain", name: "Raio em Cadeia", key: "E", cd: 36, cost: 60, range: 9, radius: 4, chainJumps: 3, chainFalloff: 0.71, fx: "lightning", icon: "lightning", effects: [{ t: "damage", amount: 38 }] },
  // Concentração: a mana volta bem mais rápido por 6 s
  mg_focus: { kind: "selfBuff", name: "Concentração", key: "D", cd: 24, cost: 20, buffS: 6, manaRegenPct: 100, icon: "mana" },
  // Barreira Arcana: -35% de dano recebido por 5 s
  mg_barrier: { kind: "selfBuff", name: "Barreira Arcana", key: "D", cd: 18, cost: 20, buffS: 5, effects: [{ t: "guard", pct: 35, s: 5 }], icon: "shield" },
  // Mente Clara: -35% de recarga nas skills por 6 s
  mg_clear: { kind: "selfBuff", name: "Mente Clara", key: "D", cd: 25, cost: 20, buffS: 6, cdrPct: 35, icon: "mind" },
  // Nova Arcana: explosão ao redor que empurra e machuca
  mg_nova: { kind: "nova", name: "Nova Arcana", key: "R", cd: 16, cost: 35, radius: 3.4, knock: 3, effects: [{ t: "damage", amount: 26 }] },
  // Escudo de Gelo: absorve dano e lentifica quem bate (inimigos)
  mg_ice: { kind: "selfBuff", name: "Escudo de Gelo", key: "R", cd: 20, cost: 30, buffS: 6, absorb: 60, effects: [{ t: "slow", pct: 40, s: 3 }], icon: "ice" },
  // Duplo Arcano: a próxima skill sai duas vezes (vale por 8 s)
  mg_double: { kind: "selfBuff", name: "Duplo Arcano", key: "R", cd: 25, cost: 40, buffS: 8, doubleS: 8, icon: "double" },
  // Piscar: teleporte curto na direção da mira (o servidor valida colisão)
  mg_blink: { kind: "blink", name: "Piscar", key: "F", cd: 10, cost: 25, dash: 5.5, icon: "blink" },
  // Rastro Gélido: o chão por onde passa lentifica quem pisa (4 s deixando rastro)
  mg_trail: { kind: "trail", name: "Rastro Gélido", key: "F", cd: 20, cost: 30, buffS: 4, radius: 1.3, lifeS: 3, effects: [{ t: "slow", pct: 45, s: 1.5 }], icon: "ice" },
  // Impulso Arcano: +30% de velocidade de movimento por 4 s
  mg_haste: { kind: "selfBuff", name: "Impulso Arcano", key: "F", cd: 14, cost: 20, buffS: 4, moveHastePct: 30, icon: "haste" },
  mg_chama_interior: { kind: "selfBuff", name: "Chama Interior", key: "D", cd: 22, cost: 25, buffS: 5, effects: [{ t: "selfDmg", pct: 18, s: 5 }] },
  mg_circulo: { kind: "resourceField", name: "Círculo de Mana", key: "D", cd: 30, cost: 25, radius: 3, placeRange: 5, buffS: 5, effects: [{ t: "mana", amount: 10 }] },
  mg_gelo_area: { kind: "ring", name: "Vento Glacial", key: "D", cd: 18, cost: 25, radius: 3.5, effects: [{ t: "damage", amount: 13 }, { t: "slow", pct: 35, s: 2 }] },
  mg_brasas: { kind: "selfBuff", name: "Passo de Brasas", key: "F", cd: 17, cost: 20, buffS: 4, moveHastePct: 30, effects: [{ t: "selfDmg", pct: 10, s: 4 }] },
  mg_teleflux: { kind: "selfBuff", name: "Passo de Fluxo", key: "F", cd: 20, cost: 20, buffS: 4, moveHastePct: 25, manaRegenPct: 75 },
};
