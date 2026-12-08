import Phaser from "phaser";
import { HX, HY } from "./iso";

/**
 * Saídas entre zonas selvagens: sem estrutura nenhuma, só um caminho de luz no chão e poucas partículas na cor do risco do destino.
 * A saída para a cidade é a muralha com o portão (gatehouse.ts). A travessia continua sendo por proximidade (servidor).
 */
type ToScreen = (x: number, y: number) => { sx: number; sy: number };

export interface GateSpec { x: number; y: number; r: number; axis: "x" | "y"; glow: number }

/** o caminho corre atravessando a borda mais próxima (nas quinas, no eixo y) */
export function gateAxis(zone: { w: number; h: number }, p: { x: number; y: number }): "x" | "y" {
  return Math.min(p.x, zone.w - 1 - p.x) < Math.min(p.y, zone.h - 1 - p.y) ? "y" : "x";
}

export class GateLayer {
  private objs: { s: GateSpec; chao: Phaser.GameObjects.Graphics; fx: Phaser.GameObjects.Graphics }[];

  constructor(scene: Phaser.Scene, private toScreen: ToScreen, specs: GateSpec[]) {
    this.objs = specs.map((s) => ({ s, chao: scene.add.graphics().setDepth(-1), fx: scene.add.graphics().setDepth(toScreen(s.x, s.y).sy + 1) }));
  }

  update(time: number) {
    const pulso = 0.5 + 0.5 * Math.sin(time / 900);
    for (const { s, chao, fx } of this.objs) {
      const { sx, sy } = this.toScreen(s.x, s.y);
      const u = s.axis === "x" ? [HX, HY] : [-HX, HY], v = s.axis === "x" ? [-HX, HY] : [HX, HY];
      chao.clear();
      for (let k = 0; k < 4; k++) {
        const w = s.r * (1 - k * 0.2), d = 2.6 - k * 0.5;
        const canto = (i: number, j: number) => new Phaser.Math.Vector2(sx + u[0] * w * i + v[0] * d * j, sy + u[1] * w * i + v[1] * d * j);
        chao.fillStyle(0xffe2a0, 0.07 + 0.03 * pulso).fillPoints([canto(-1, -1), canto(1, -1), canto(1, 1), canto(-1, 1)], true);
      }
      fx.clear();
      for (let i = 0; i < 7; i++) {
        const t = (time / 3200 + i / 7) % 1, o = Math.sin(i * 12.9898) * s.r * 0.8;
        fx.fillStyle(s.glow, 0.7 * (1 - t)).fillCircle(sx + u[0] * o, sy + u[1] * o - t * 52, 1.8);
      }
    }
  }

  destroy() { for (const o of this.objs) { o.chao.destroy(); o.fx.destroy(); } this.objs = []; }
}
