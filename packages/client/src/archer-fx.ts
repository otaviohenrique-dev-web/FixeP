// Efeitos visuais do Arqueiro: só aparência; dano, área e tempo continuam vindo do servidor.
import Phaser from "phaser";

type Burst = { explode(n: number, x: number, y: number): void };
const ADD = Phaser.BlendModes.ADD;

/** Flecha desenhada apontando para +x, centrada na origem: haste, ponta e penas. */
export function arrowShape(scene: Phaser.Scene, len: number, head: number, glow?: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const h = len / 2;
  if (glow !== undefined) g.fillStyle(glow, 0.3).fillEllipse(0, 0, len * 1.5, len * 0.45);
  g.lineStyle(Math.max(2, len / 13), 0x8a6a3c, 1).lineBetween(-h, 0, h - 4, 0);
  g.fillStyle(head, 1).fillTriangle(h + 4, 0, h - 6, -4, h - 6, 4);
  g.fillStyle(glow ?? 0xe8e2d0, 0.95).fillTriangle(-h, 0, -h - 6, -5, -h + 7, 0).fillTriangle(-h, 0, -h - 6, 5, -h + 7, 0);
  return g;
}

/** Perfurar: rastro de vento verde que fica para trás da flecha. Chamar a cada quadro. */
export function pierceTrail(scene: Phaser.Scene, x: number, y: number, rot: number) {
  const s = scene.add.ellipse(x, y, 34, 5, 0x9fffb0, 0.55).setRotation(rot).setDepth(1e5 - 1).setBlendMode(ADD);
  scene.tweens.add({ targets: s, alpha: 0, scaleX: 1.8, scaleY: 0.2, duration: 220, onComplete: () => s.destroy() });
}

/** Clarão do disparo do Perfurar: leque de riscos na direção do tiro. */
export function pierceMuzzle(scene: Phaser.Scene, x: number, y: number, rot: number) {
  for (let i = -3; i <= 3; i++) {
    const a = rot + i * 0.22;
    const s = scene.add.rectangle(x, y, 26, 2, 0xd8ffe0, 1).setRotation(a).setDepth(1e5).setBlendMode(ADD);
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * 46, y: y + Math.sin(a) * 46, alpha: 0, duration: 200, onComplete: () => s.destroy() });
  }
  scene.cameras.main.shake(90, 0.003);
}

/** Cilada disparando: duas mandíbulas de ferro fecham e espinhos brotam em volta. */
export function trapSnap(scene: Phaser.Scene, x: number, y: number, w: number, h: number, sparks: Burst) {
  for (const side of [-1, 1]) {
    const g = scene.add.graphics({ x, y }).setDepth(y + 3);
    g.fillStyle(0xb9c2cc, 1);
    for (let i = -3; i <= 3; i++) g.fillTriangle(i * 8 - 4, side * 6, i * 8 + 4, side * 6, i * 8, -side * 8);
    g.lineStyle(4, 0x4a525c, 1).lineBetween(-28, side * 6, 28, side * 6);
    g.y = y + side * 22 - 6;
    scene.tweens.add({ targets: g, y: y - 8, duration: 110, ease: "Back.easeIn" });
    scene.tweens.add({ targets: g, alpha: 0, delay: 700, duration: 300, onComplete: () => g.destroy() });
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const px = x + Math.cos(a) * w * 0.4, py = y + Math.sin(a) * h * 0.4;
    const t = scene.add.triangle(px, py, 0, 22, 5, 0, 10, 22, 0x6f8f4a).setOrigin(0.5, 1).setDepth(py + 2).setScale(1, 0.05);
    scene.tweens.add({ targets: t, scaleY: 1, delay: 80 + i * 12, duration: 150, ease: "Back.easeOut" });
    scene.tweens.add({ targets: t, alpha: 0, delay: 900, duration: 350, onComplete: () => t.destroy() });
  }
  sparks.explode(20, x, y - 8);
}

/**
 * Chuva e Salva Final: as flechas sobem do chão, caem na área e ficam cravadas por um instante.
 * Salva Final (raio grande): aviso dourado, três ondas e uma flecha gigante no centro quando o dano acontece.
 */
export function arrowRain(scene: Phaser.Scene, x: number, y: number, w: number, h: number, ms: number, epic: boolean, sparks: Burst) {
  const color = epic ? 0xffd36a : 0x9fe39f;
  const ripple = (px: number, py: number, rw: number, rh: number, dur: number) => {
    const e = scene.add.ellipse(px, py, rw, rh, color, 0).setStrokeStyle(2, color, 0.95).setDepth(0.7).setScale(0.2);
    scene.tweens.add({ targets: e, scale: 1, alpha: 0, duration: dur, ease: "Cubic.easeOut", onComplete: () => e.destroy() });
  };
  const mark = scene.add.ellipse(x, y, w, h, color, 0.07).setStrokeStyle(2, color, 0.9).setDepth(0.6);
  scene.tweens.add({ targets: mark, angle: 0, alpha: 0.35, duration: 180, yoyo: true, repeat: -1 });
  scene.time.delayedCall(ms + 250, () => mark.destroy());

  // sinal para o alto: um feixe de flechas parte para o céu
  for (let i = -2; i <= 2; i++) {
    const a = arrowShape(scene, 26, 0xffffff, color).setPosition(x + i * 12, y - 40).setRotation(-Math.PI / 2 + i * 0.12).setDepth(1e6);
    scene.tweens.add({ targets: a, x: a.x + i * 40, y: y - 420, alpha: 0, duration: ms * 0.45, onComplete: () => a.destroy() });
  }

  const n = epic ? 54 : 22;
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.5;
    const tx = x + Math.cos(ang) * d * w, ty = y + Math.sin(ang) * d * h;
    // na Salva Final as flechas chegam em três ondas; as últimas caem depois do impacto
    const delay = epic ? (i % 3) * ms * 0.28 + Math.random() * ms * 0.2 : ms * 0.25 + Math.random() * ms * 0.65;
    const dur = ms * 0.35;
    const rot = Math.atan2(340, -100);
    const a = arrowShape(scene, epic ? 30 : 26, 0xdfe6ee, color).setPosition(tx + 100, ty - 340).setRotation(rot).setDepth(1e6).setVisible(false);
    scene.tweens.add({
      targets: a, x: tx, y: ty - 8, delay, duration: dur, ease: "Quad.easeIn",
      onStart: () => a.setVisible(true),
      onComplete: () => {
        a.setDepth(ty);
        ripple(tx, ty, 34, 18, 260);
        if (i % 2 === 0) sparks.explode(3, tx, ty);
        scene.tweens.add({ targets: a, alpha: 0, delay: 700, duration: 400, onComplete: () => a.destroy() });
      },
    });
  }

  if (!epic) {
    scene.time.delayedCall(ms, () => { ripple(x, y, w, h, 420); scene.cameras.main.shake(120, 0.004); });
    return;
  }
  const giant = arrowShape(scene, 190, 0xfff4c8, 0xffc040).setScale(1.5).setPosition(x, y - 900).setRotation(Math.PI / 2).setDepth(1e6);
  scene.tweens.add({
    targets: giant, y: y - 140, delay: ms * 0.6, duration: ms * 0.4, ease: "Cubic.easeIn",
    onUpdate: () => sparks.explode(2, giant.x, giant.y - 100),
    onComplete: () => {
      for (let i = 0; i < 3; i++) scene.time.delayedCall(i * 110, () => ripple(x, y, w * (1 + i * 0.3), h * (1 + i * 0.3), 520));
      const pillar = scene.add.rectangle(x, y - 250, 60, 500, 0xffe09a, 0.7).setDepth(1e6 - 1).setBlendMode(ADD);
      scene.tweens.add({ targets: pillar, alpha: 0, scaleX: 3, duration: 380, onComplete: () => pillar.destroy() });
      sparks.explode(60, x, y - 10);
      scene.cameras.main.shake(340, 0.012);
      scene.cameras.main.flash(140, 255, 220, 140);
      scene.tweens.add({ targets: giant, alpha: 0, delay: 800, duration: 450, onComplete: () => giant.destroy() });
    },
  });
}
