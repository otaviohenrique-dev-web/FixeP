// Posição de nascimento dos inimigos em zonas de mapa .tmj: o tile andável mais próximo do ponto pedido (anéis crescentes).
import { isTileBloqueado, type MapaParseadoFrixeP } from "@frixep/shared";

const livre = (m: MapaParseadoFrixeP, x: number, y: number) => !isTileBloqueado(m, Math.floor(x + 0.5), Math.floor(y + 0.5));

export function tileLivrePerto(m: MapaParseadoFrixeP | null | undefined, x: number, y: number): [number, number] {
  if (!m || livre(m, x, y)) return [x, y];
  const cx = Math.round(x), cy = Math.round(y);
  for (let r = 1; r <= 14; r++) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const px = cx + dx, py = cy + dy;
      if (livre(m, px, py) && livre(m, px + 1, py) && livre(m, px, py + 1)) return [px, py]; // com folga: nasce num lugar de onde dá para andar
    }
  }
  return [x, y];
}
