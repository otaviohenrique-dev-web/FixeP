import Phaser from "phaser";
import { tierDe } from "@frixep/shared";
import { HX, HY } from "./iso";

/**
 * Anel no chão sob os sub-chefes: quanto mais enfeitado, mais forte o inimigo (e melhor o baú).
 * 1 simples, 2 duplo com setas, 3 estrela com pontos, 4 chamas com divisas.
 */
const R = 64, LADO = 200, C = LADO / 2;

function textura(scene: Phaser.Scene, tier: number): string {
  const chave = `anel_tier_${tier}`;
  if (scene.textures.exists(chave)) return chave;
  const cor = tierDe(tier).cor;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const brilho = (desenhar: (espessura: number, alfa: number) => void) => {
    for (const [e, a] of [[10, 0.12], [6, 0.25], [2.5, 1]]) desenhar(e, a);
  };
  const circulo = (r: number) => brilho((e, a) => { g.lineStyle(e, cor, a); g.strokeCircle(C, C, r); });
  const p = (ang: number, r: number) => new Phaser.Math.Vector2(C + Math.cos(ang) * r, C + Math.sin(ang) * r);
  const triangulos = (n: number, base: number, ponta: number, abertura: number) => brilho((e, a) => {
    g.lineStyle(e, cor, a);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      g.strokePoints([p(ang - abertura, base), p(ang, ponta), p(ang + abertura, base)], true);
    }
  });
  circulo(R);
  if (tier === 2) { circulo(R + 10); triangulos(4, R + 17, R + 30, 0.07); }
  if (tier === 3) {
    triangulos(14, R + 4, R + 28, 0.2);
    g.fillStyle(cor, 1);
    for (let i = 0; i < 48; i++) { const q = p((i / 48) * Math.PI * 2, R - 9); g.fillCircle(q.x, q.y, 1.6); }
  }
  if (tier === 4) {
    circulo(R - 18); circulo(R + 14);
    triangulos(18, R + 15, R + 33, 0.12);
    brilho((e, a) => {
      g.lineStyle(e, cor, a);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        g.strokePoints([p(ang - 0.06, R + 3), p(ang + 0.07, R + 7), p(ang - 0.06, R + 11)], false);
      }
    });
  }
  g.generateTexture(chave, LADO, LADO);
  g.destroy();
  return chave;
}

type Anel = { base: Phaser.GameObjects.Container; img: Phaser.GameObjects.Image };

export class AneisDeTier {
  private aneis = new Map<string, Anel>();
  constructor(private scene: Phaser.Scene) {}

  /** Cria, move ou esconde o anel do inimigo. `corpo` é o objeto desenhado dele. */
  atualizar(id: string, tier: number, vivo: boolean, corpo: { x: number; y: number; depth: number }, tempo: number) {
    let a = this.aneis.get(id);
    if (!a) {
      if (!tier) return;
      const img = this.scene.add.image(0, 0, textura(this.scene, tier));
      // o recipiente achata no plano do chão; a imagem gira dentro dele
      a = { base: this.scene.add.container(0, 0, [img]).setScale(1, HY / HX), img };
      this.aneis.set(id, a);
    }
    a.base.setVisible(vivo).setPosition(corpo.x, corpo.y).setDepth(corpo.depth - 24);
    a.img.setRotation((tempo / 6000) % (Math.PI * 2)).setAlpha(0.8 + 0.2 * Math.sin(tempo / 350));
  }

  remover(id: string) {
    this.aneis.get(id)?.base.destroy();
    this.aneis.delete(id);
  }

  limpar() {
    for (const id of [...this.aneis.keys()]) this.remover(id);
  }
}
