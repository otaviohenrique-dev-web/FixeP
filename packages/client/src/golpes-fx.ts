// Leitura dos golpes dos inimigos na tela: preparo em quem vai atacar e impacto próprio de cada formato.
// Só desenho e som: quem decide o acerto é o servidor.
import type Phaser from "phaser";
import type { TelegraphEvent } from "@frixep/shared";
import { TILE_W, TILE_H } from "./iso";
import { sfx } from "./sfx";

const toScreen = (x: number, y: number) => ({ sx: (x - y) * (TILE_W / 2), sy: (x + y) * (TILE_H / 2) });
const ELL_W = Math.SQRT2 * TILE_W, ELL_H = Math.SQRT2 * TILE_H; // tamanho da elipse por unidade de raio

const NOMES: Record<string, string> = {
  corte: "Corte", investida: "Investida", bote: "Bote", uivo: "Uivo", lanca: "Lança Sombria",
  dreno: "Dreno", ceifada: "Ceifada", esmagar: "Esmagar", mordida: "Mordida",
};

/** corpo que prepara o golpe (o sprite do inimigo na tela) */
type Corpo = Phaser.GameObjects.Sprite | Phaser.GameObjects.Arc;

export interface GolpeCena {
  scene: Phaser.Scene;
  corpo: () => Corpo | undefined;
  /** o golpe ainda vai cair? (false se o inimigo morreu ou foi interrompido) */
  vale: () => boolean;
  /** partículas no ponto da tela */
  poeira: (n: number, x: number, y: number) => void;
  /** distância (em tiles) do meu personagem até o ponto, para tremer só quando é perto */
  perto: (gx: number, gy: number) => boolean;
}

export function fxGolpe(c: GolpeCena, m: TelegraphEvent) {
  const s = c.scene, corpo = c.corpo();
  if (!corpo || !s.cameras.main.worldView.contains(corpo.x, corpo.y)) return;
  preparo(s, corpo, m);
  s.time.delayedCall(m.ms, () => {
    const atual = c.corpo();
    if (!atual || !c.vale()) return;
    impacto(c, atual, m);
  });
}

function preparo(s: Phaser.Scene, corpo: Corpo, m: TelegraphEvent) {
  // anel que se fecha sob o inimigo: quando encosta nos pés, o golpe cai
  const anel = s.add.ellipse(corpo.x, corpo.y, ELL_W * 2.4, ELL_H * 2.4).setStrokeStyle(3, 0xffb040, 1).setDepth(0.7);
  s.tweens.add({ targets: anel, scale: 0.35, duration: m.ms, ease: "Quad.easeIn", onUpdate: () => corpo.active && anel.setPosition(corpo.x, corpo.y), onComplete: () => anel.destroy() });
  const nome = m.golpe ? NOMES[m.golpe] : undefined;
  const aviso = s.add.text(corpo.x, corpo.y - Math.max(98, corpo.displayHeight + 32), nome ? `! ${nome}` : "!", { fontFamily: "serif", fontSize: "16px", fontStyle: "bold", color: "#ffcf6a", stroke: "#2a0b00", strokeThickness: 4 })
    .setOrigin(0.5).setDepth(1e6).setScale(1.6);
  s.tweens.add({ targets: aviso, scale: 1, duration: 160, ease: "Back.easeOut" });
  s.time.delayedCall(m.ms, () => aviso.destroy());
  // o corpo se agacha e incha antes de soltar
  const sx = corpo.scaleX, sy = corpo.scaleY;
  s.tweens.add({ targets: corpo, scaleX: sx * 1.14, scaleY: sy * 0.9, duration: m.ms * 0.85, ease: "Sine.easeIn", onComplete: () => corpo.active && corpo.setScale(sx, sy) });
}

function impacto(c: GolpeCena, corpo: Corpo, m: TelegraphEvent) {
  const s = c.scene, dir = m.dir ?? 0;
  const tela = (gx: number, gy: number) => { const p = toScreen(gx, gy); return { x: p.sx, y: p.sy }; };
  const ate = (d: number, a = dir) => tela(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d);
  // bote para a frente: o laço de movimento puxa o sprite de volta ao lugar sozinho
  const alvo = m.forma ? ate(1) : tela(m.x, m.y), origem = m.forma ? tela(m.x, m.y) : { x: corpo.x, y: corpo.y };
  const ang = Math.atan2(alvo.y - origem.y, alvo.x - origem.x);
  corpo.x += Math.cos(ang) * 22; corpo.y += Math.sin(ang) * 22;

  const g = s.add.graphics().setDepth(1e6);
  let ms = 300;
  if (m.forma === "cone") { // lâmina varrendo o leque
    const meia = m.ang ?? 0.8, passo = { t: 0 };
    ms = 240;
    s.tweens.add({ targets: passo, t: 1, duration: 150, onUpdate: () => {
      g.clear();
      for (const [k, w, cor] of [[0.95, 9, 0xff7a4a], [0.75, 5, 0xfff0d8]] as const) {
        const pts = [];
        for (let i = 0; i <= 12; i++) pts.push(ate(m.r * k, dir - meia + meia * 2 * passo.t * (i / 12)));
        g.lineStyle(w, cor, 0.95).strokePoints(pts);
      }
    } });
    for (const k of [-0.6, 0, 0.6]) { const p = ate(m.r * 0.8, dir + meia * k); c.poeira(5, p.x, p.y); }
    sfx.golpeCone();
  } else if (m.forma === "linha") { // risco que corre até a ponta
    const a = ate(0), b = ate(m.r);
    g.lineStyle(14, 0x9a5cff, 0.55).lineBetween(a.x, a.y - 20, b.x, b.y - 20).lineStyle(4, 0xffffff, 0.95).lineBetween(a.x, a.y - 20, b.x, b.y - 20);
    for (let d = 1; d <= m.r; d += 1.2) { const p = ate(d); c.poeira(4, p.x, p.y - 8); }
    sfx.golpeLinha();
  } else if (m.forma === "uivo") { // ondas de som saindo do lobo
    const p = tela(m.x, m.y);
    ms = 650;
    for (let i = 0; i < 3; i++) {
      const onda = s.add.ellipse(p.x, p.y, m.r * ELL_W, m.r * ELL_H).setStrokeStyle(4, 0xffb347, 0.9).setDepth(0.7).setScale(0.1);
      s.tweens.add({ targets: onda, scale: 1, alpha: 0, delay: i * 140, duration: 420, onComplete: () => onda.destroy() });
    }
    sfx.golpeUivo();
  } else { // pancada no chão: clarão, estilhaços e rachaduras
    const p = tela(m.x, m.y), w = m.r * ELL_W, h = m.r * ELL_H;
    ms = 420;
    g.fillStyle(0xffd9a0, 0.7).fillEllipse(p.x, p.y, w, h).lineStyle(3, 0x3a1a0a, 0.9);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      g.lineBetween(p.x, p.y, p.x + Math.cos(a) * w * 0.62, p.y + Math.sin(a) * h * 0.62);
    }
    c.poeira(18, p.x, p.y - 6);
    sfx.golpeChao();
  }
  s.tweens.add({ targets: g, alpha: 0, delay: ms * 0.45, duration: ms * 0.55, onComplete: () => g.destroy() });
  if (c.perto(m.x, m.y)) s.cameras.main.shake(130, m.forma === "uivo" ? 0.002 : 0.005);
}
