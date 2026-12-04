// Efeitos visuais do Clérigo: só aparência; cura, dano, área e tempo continuam vindo do servidor.
import Phaser from "phaser";

type Burst = { explode(n: number, x: number, y: number): void };
const ADD = Phaser.BlendModes.ADD;

const ripple = (s: Phaser.Scene, x: number, y: number, w: number, h: number, color: number, ms: number, delay = 0, from = 0.15) => {
  const e = s.add.ellipse(x, y, w, h, color, 0.08).setStrokeStyle(3, color, 0.95).setDepth(0.7).setScale(from).setVisible(false);
  s.tweens.add({ targets: e, scale: from > 1 ? 0.1 : 1, alpha: 0, delay, duration: ms, ease: "Cubic.easeOut", onStart: () => e.setVisible(true), onComplete: () => e.destroy() });
};

/** Cruz de luz que sobe e some. */
function cross(s: Phaser.Scene, x: number, y: number, size: number, color: number, delay: number) {
  const g = s.add.graphics({ x, y }).setDepth(1e6).setBlendMode(ADD).setAlpha(0);
  g.fillStyle(color, 1).fillRect(-size / 6, -size / 2, size / 3, size).fillRect(-size / 2, -size / 4, size, size / 3);
  s.tweens.add({ targets: g, alpha: { from: 1, to: 0 }, y: y - 55, delay, duration: 750, ease: "Sine.easeOut", onComplete: () => g.destroy() });
}

/** Asa de luz: penas em leque de um lado. */
function wing(s: Phaser.Scene, x: number, y: number, side: 1 | -1) {
  const g = s.add.graphics({ x, y }).setDepth(1e6).setBlendMode(ADD).setScale(0.2);
  for (let i = 0; i < 7; i++) {
    const a = -1.15 + i * 0.25, len = 120 - i * 10;
    g.lineStyle(9 - i, i % 2 ? 0xffffff : 0xffe49a, 0.8).lineBetween(side * 8, 0, side * Math.cos(a) * len, Math.sin(a) * len);
  }
  s.tweens.add({ targets: g, scale: 1, duration: 260, ease: "Back.easeOut" });
  s.tweens.add({ targets: g, alpha: 0, y: y - 40, delay: 650, duration: 450, onComplete: () => g.destroy() });
}

/** Cura em Área (Q) e Luz Divina (R, epic): ondas douradas e cruzes subindo; a R ainda abre asas e um pilar de luz. */
export function healBloom(s: Phaser.Scene, x: number, y: number, w: number, h: number, epic: boolean, sparks: Burst) {
  const color = epic ? 0xffe49a : 0x8dffa8;
  for (let i = 0; i < (epic ? 4 : 2); i++) ripple(s, x, y, w, h, i % 2 ? 0xffffff : color, 600, i * 140);
  const n = epic ? 26 : 12;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.5;
    cross(s, x + Math.cos(a) * d * w, y + Math.sin(a) * d * h, 10 + Math.random() * 9, color, Math.random() * (epic ? 600 : 300));
  }
  sparks.explode(epic ? 40 : 16, x, y - 12);
  if (!epic) return;
  const pillar = s.add.rectangle(x, y - 300, 90, 600, 0xfff0b8, 0.75).setDepth(1e6 - 1).setBlendMode(ADD).setScale(0.1, 1);
  s.tweens.add({ targets: pillar, scaleX: 1, duration: 160 });
  s.tweens.add({ targets: pillar, alpha: 0, scaleX: 2.4, delay: 350, duration: 500, onComplete: () => pillar.destroy() });
  wing(s, x, y - 55, 1);
  wing(s, x, y - 55, -1);
  s.cameras.main.flash(220, 255, 235, 170);
  s.cameras.main.shake(200, 0.005);
}

/** Cura Focada: halo sobre o aliado e cruzes em volta. */
export function healHalo(s: Phaser.Scene, x: number, y: number) {
  const halo = s.add.ellipse(x, y - 70, 40, 14).setStrokeStyle(4, 0xffe49a, 1).setDepth(1e6).setBlendMode(ADD);
  s.tweens.add({ targets: halo, y: y - 88, alpha: 0, delay: 350, duration: 500, onComplete: () => halo.destroy() });
  for (let i = 0; i < 5; i++) cross(s, x + (i - 2) * 12, y - 10 - (i % 2) * 14, 11, 0x8dffa8, i * 60);
}

/** Compressor de Ar (W): vento em espiral sugado para o centro e estouro no final. */
export function airVortex(s: Phaser.Scene, x: number, y: number, w: number, h: number, ms: number, sparks: Burst) {
  for (let i = 0; i < 3; i++) ripple(s, x, y, w, h, 0xbfe4ff, ms, i * ms * 0.2, 1.15);
  const g = s.add.graphics().setDepth(1e5).setBlendMode(ADD);
  const total = ms + 250;
  s.tweens.addCounter({
    from: 0, to: 1, duration: total,
    onUpdate: (t) => {
      const k = t.getValue() ?? 0;
      g.clear();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + k * 9, r = 0.5 * (1 - k * 0.85) * (1 - (i % 3) * 0.18);
        const lift = k * (i % 3) * 22;
        g.lineStyle(3, i % 2 ? 0xffffff : 0x9fd4ff, 0.9 * (1 - k * 0.5));
        g.lineBetween(x + Math.cos(a) * r * w, y + Math.sin(a) * r * h - lift, x + Math.cos(a + 0.45) * r * w * 0.88, y + Math.sin(a + 0.45) * r * h * 0.88 - lift);
      }
    },
    onComplete: () => {
      g.destroy();
      ripple(s, x, y, w * 0.8, h * 0.8, 0xffffff, 340);
      sparks.explode(18, x, y - 14);
      s.cameras.main.shake(150, 0.006);
    },
  });
}

/** Julgamento (E): selo sagrado no chão e uma espada de luz que desce no momento do dano. */
export function judgement(s: Phaser.Scene, x: number, y: number, w: number, h: number, ms: number, sparks: Burst) {
  const seal = s.add.graphics({ x, y }).setDepth(0.65).setScale(0.3).setAlpha(0.2);
  seal.lineStyle(3, 0xffe49a, 1).strokeEllipse(0, 0, w, h).strokeEllipse(0, 0, w * 0.7, h * 0.7);
  seal.lineStyle(5, 0xfff6d0, 0.9).lineBetween(-w * 0.35, 0, w * 0.35, 0).lineBetween(0, -h * 0.35, 0, h * 0.35);
  s.tweens.add({ targets: seal, scale: 1, alpha: 1, duration: ms, ease: "Quad.easeOut" });
  s.tweens.add({ targets: seal, alpha: 0, delay: ms + 350, duration: 350, onComplete: () => seal.destroy() });

  const sword = s.add.graphics({ x, y: y - 620 }).setDepth(1e6).setBlendMode(ADD);
  sword.fillStyle(0xffd96a, 0.35).fillEllipse(0, -110, 70, 250);
  sword.fillStyle(0xfff2b8, 1).fillTriangle(-14, -45, 14, -45, 0, 0).fillRect(-14, -175, 28, 130);
  sword.fillStyle(0xffffff, 1).fillRect(-4, -175, 8, 150);
  sword.fillStyle(0xffc844, 1).fillRect(-40, -190, 80, 15).fillRect(-7, -235, 14, 45).fillCircle(0, -242, 11);
  s.tweens.add({
    targets: sword, y, duration: ms, ease: "Cubic.easeIn",
    onUpdate: () => sparks.explode(1, sword.x, sword.y - 120),
    onComplete: () => {
      const beam = s.add.rectangle(x, y - 300, w * 0.45, 600, 0xfff2a8, 0.6).setDepth(1e6 - 1).setBlendMode(ADD);
      s.tweens.add({ targets: beam, alpha: 0, scaleX: 1.6, duration: 340, onComplete: () => beam.destroy() });
      ripple(s, x, y, w, h, 0xffffff, 380);
      ripple(s, x, y, w * 1.3, h * 1.3, 0xffd96a, 480, 90);
      sparks.explode(36, x, y - 8);
      s.cameras.main.shake(220, 0.009);
      s.cameras.main.flash(100, 255, 240, 180);
      s.tweens.add({ targets: sword, alpha: 0, delay: 250, duration: 300, onComplete: () => sword.destroy() });
    },
  });
}
