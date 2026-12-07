/** Golpes especiais dos inimigos comuns (o ataque básico fica em MOB_BASICO). Distâncias em tiles. Módulo folha, usado por servidor e cliente. */
export type FormaGolpe = "circulo" | "cone" | "linha" | "uivo";

export interface Golpe {
  id: "corte" | "investida" | "bote" | "uivo" | "lanca" | "dreno";
  forma: FormaGolpe;
  min: number; max: number; // distância do alvo em que o golpe pode começar
  alcance: number; // raio (círculo, cone, uivo) ou comprimento (linha)
  largura?: number; // linha
  ang?: number; // meia abertura do cone (rad)
  windupS: number; // tempo do aviso (dá para esquivar)
  mul: number; // dano em relação ao dano do inimigo
  avanca?: boolean; // o inimigo termina no fim da linha ou no centro do círculo
  drena?: number; // vida recuperada = dano causado x drena
}

export const GOLPES: Record<string, Golpe[]> = {
  skeleton: [
    { id: "corte", forma: "cone", min: 0, max: 2.2, alcance: 2.6, ang: 0.95, windupS: 0.7, mul: 1.0 },
    { id: "investida", forma: "linha", min: 2.6, max: 5, alcance: 5, largura: 1.4, windupS: 0.85, mul: 1.2, avanca: true },
  ],
  wolf: [
    { id: "bote", forma: "circulo", min: 1.8, max: 5.5, alcance: 1.2, windupS: 0.6, mul: 1.2, avanca: true },
    { id: "uivo", forma: "uivo", min: 0, max: 6, alcance: 6, windupS: 0.8, mul: 0 },
  ],
  wraith: [
    { id: "lanca", forma: "linha", min: 1.5, max: 7, alcance: 7, largura: 1.1, windupS: 0.8, mul: 1.1 },
    { id: "dreno", forma: "circulo", min: 0, max: 5, alcance: 1.6, windupS: 1.0, mul: 0.9, drena: 3 },
  ],
};

/** quanto o uivo acelera os lobos e por quanto tempo */
export const UIVO = { duracaoS: 5, velocidade: 1.3, intervalo: 0.6 };

/** Próximo golpe possível a esta distância, alternando a partir de `idx`. */
export function escolherGolpe(kind: string, d: number, idx: number): { golpe: Golpe; prox: number } | null {
  const lista = GOLPES[kind];
  if (!lista) return null;
  for (let i = 0; i < lista.length; i++) {
    const k = (idx + i) % lista.length, g = lista[k];
    if (d >= g.min && d <= g.max) return { golpe: g, prox: k + 1 };
  }
  return null;
}

/** O ponto (px, py) está na área? (ox, oy) = origem do cone/linha ou centro do círculo; `folga` = raio do jogador. */
export function golpeAcerta(g: Golpe, ox: number, oy: number, dir: number, px: number, py: number, folga: number): boolean {
  const dx = px - ox, dy = py - oy, d = Math.hypot(dx, dy);
  if (g.forma === "circulo") return d <= g.alcance + folga;
  if (g.forma === "cone") {
    if (d > g.alcance + folga) return false;
    if (d <= folga) return true;
    const delta = Math.atan2(dy, dx) - dir;
    return Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) <= (g.ang ?? 0) + Math.asin(Math.min(1, folga / d));
  }
  if (g.forma === "linha") {
    const ao = dx * Math.cos(dir) + dy * Math.sin(dir), lado = Math.abs(dy * Math.cos(dir) - dx * Math.sin(dir));
    return ao >= -folga && ao <= g.alcance + folga && lado <= (g.largura ?? 1) / 2 + folga;
  }
  return false; // uivo não causa dano
}
