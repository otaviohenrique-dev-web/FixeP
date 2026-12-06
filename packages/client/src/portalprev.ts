import Phaser from "phaser";
import { HX, HY } from "./iso";
import type { ZoneDef } from "@frixep/shared";
import { ZONES } from "@frixep/shared";
import { grauDaZona, nomeMapa } from "./minimapa";

/**
 * Prévia do destino de TODA travessia de zona (sem menus): no computador, ao passar o mouse sobre a área do portal;
 * no celular, sozinha quando o personagem chega perto. Lê só `ZONES[zona].portals[].to`: o nome do mapa e o círculo do grau vêm de `grauDaZona`.
 */
const ALCANCE_TOQUE = 6; // tiles do portal em que a prévia aparece sozinha no celular
type Item = { x: number; y: number; r: number; txt: Phaser.GameObjects.Text; bg: Phaser.GameObjects.Graphics; disco?: Phaser.GameObjects.Graphics };

export class PortalPreview {
  private itens: Item[] = [];
  constructor(private scene: Phaser.Scene, toScreen: (x: number, y: number) => { sx: number; sy: number }, zona: ZoneDef, private toque: boolean) {
    zona.portals.forEach((p, i) => {
      const dest = ZONES[p.to];
      if (!dest) return;
      const { sx, sy } = toScreen(p.x, p.y);
      const gr = grauDaZona(dest);
      const txt = scene.add.text(sx, sy - 74, `${gr.simbolo} ${nomeMapa(dest)}`, { fontFamily: "Cinzel, Georgia, serif", fontStyle: "bold", fontSize: "15px", color: "#f4ecd2", padding: { x: 10, y: 4 }, stroke: "#000", strokeThickness: 2 }).setOrigin(0.5).setDepth(1e5).setVisible(false);
      const bg = scene.add.graphics().setDepth(1e5 - 1).setVisible(false);
      bg.fillStyle(0x16110d, 0.92).fillRoundedRect(txt.x - txt.width / 2, txt.y - txt.height / 2, txt.width, txt.height, 5);
      bg.lineStyle(2, parseInt(gr.cor.slice(1), 16), 1).strokeRoundedRect(txt.x - txt.width / 2, txt.y - txt.height / 2, txt.width, txt.height, 5);
      // PROVISÓRIO (portal da Arena): disco rúnico no chão, já que a cidade só tem arco para o portão norte. Remover junto com o portal.
      const disco = zona.safe && i > 0 ? scene.add.graphics().setDepth(sy - 1) : undefined;
      this.itens.push({ x: p.x, y: p.y, r: p.r, txt, bg, disco });
    });
    this.toScreen = toScreen;
  }
  private toScreen: (x: number, y: number) => { sx: number; sy: number };

  update(time: number, ponteiro: { x: number; y: number } | null, eu: { x: number; y: number } | null) {
    for (const it of this.itens) {
      const perto = this.toque ? !!eu && Math.hypot(eu.x - it.x, eu.y - it.y) <= it.r + ALCANCE_TOQUE : !!ponteiro && Math.hypot(ponteiro.x - it.x, ponteiro.y - it.y) <= it.r + 1.4;
      it.txt.setVisible(perto); it.bg.setVisible(perto);
      if (it.disco) {
        const { sx, sy } = this.toScreen(it.x, it.y), pulso = 0.5 + 0.5 * Math.sin(time / 420), w = it.r * 2 * HX * 1.1, h = it.r * 2 * HY * 1.1;
        it.disco.clear();
        it.disco.fillStyle(0xff5a3c, 0.16 + 0.12 * pulso).fillEllipse(sx, sy, w, h);
        it.disco.lineStyle(3, 0xffb08a, 0.7 + 0.3 * pulso).strokeEllipse(sx, sy, w, h);
        it.disco.lineStyle(2, 0xff5a3c, 0.8).strokeEllipse(sx, sy, w * 0.6, h * 0.6);
      }
    }
  }

  destroy() { for (const it of this.itens) { it.txt.destroy(); it.bg.destroy(); it.disco?.destroy(); } this.itens = []; }
}
