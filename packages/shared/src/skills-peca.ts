import type { ActionSpec } from "./index";

/**
 * Skills de PEÇA comuns a todas as classes (polimento pós-Fase 4).
 * `pc_emergencia` é a skill PADRÃO (primeira opção) de todo peitoral: Cura de Emergência, canalizada.
 *   - cura `heal` no total, em pulsos de CANAL_TICK_S, ao longo de `buffS` segundos;
 *   - enquanto canaliza, o jogador anda com -`channelSlowPct`% de velocidade (pode se mover, mas bem devagar);
 *   - a cura acaba quando a canalização acaba: tempo esgotado, outra ação (ataque/skill), atordoamento, puxada ou morte.
 *   - receber dano NÃO interrompe (é uma cura de emergência: interromper por dano a tornaria inútil quando mais importa).
 * O servidor valida tudo (ZoneRoom, kind "channel"); o cliente só manda a intenção.
 */
export const CANAL_TICK_S = 0.5;

export const SKILLS_PECA_COMUNS: Record<string, ActionSpec> = {
  pc_emergencia: { kind: "channel", name: "Cura de Emergência", key: "R", cd: 24, cost: 30, buffS: 4, channelSlowPct: 70, icon: "healFocus", effects: [{ t: "heal", amount: 56 }] },
};
