// RETORNO RÁPIDO À CIDADE (tecla T): constantes e custo. Funções PURAS, compartilhadas por servidor (decide e cobra) e cliente (mostra).
// Canalização de RETORNO_CANAL_S parado; qualquer interrupção a cancela e a recarga (RETORNO_RECARGA_S) começa por inteiro.

export const RETORNO_CANAL_S = 10;
export const RETORNO_RECARGA_S = 300;

/** Custo em tostões = base + por casa ocupada da mochila + por ponto de IP do equipamento vestido (arredondado). */
export const RETORNO_CUSTO = { base: 20, porItem: 3, porIp: 0.1 } as const;

/**
 * Custo do retorno. `slotsOcupados`: quantas casas da mochila têm algo (cada pilha conta uma vez).
 * `ip`: poder do equipamento vestido (poderDoEquipamento). Exemplos: mochila vazia e IP 0 → 20;
 * 10 casas e IP 500 → 20 + 30 + 50 = 100; 30 casas e IP 1200 → 20 + 90 + 120 = 230.
 */
export function custoRetorno(slotsOcupados: number, ip: number): number {
  const s = Math.max(0, Math.floor(Number.isFinite(slotsOcupados) ? slotsOcupados : 0));
  const i = Math.max(0, Number.isFinite(ip) ? ip : 0);
  return Math.round(RETORNO_CUSTO.base + s * RETORNO_CUSTO.porItem + i * RETORNO_CUSTO.porIp);
}

/** Evento do retorno para o dono: início (com custo e tempo), cancelamento (com motivo), conclusão ou recarga restante. */
export interface RetornoEvent {
  s: "info" | "start" | "cancel" | "done" | "cd";
  custo?: number;
  seg?: number;
  why?: "move" | "act" | "damage" | "dodge" | "stun" | "death" | "equip" | "cost" | "travel";
  msg?: string;
}
