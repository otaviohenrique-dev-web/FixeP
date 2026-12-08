import Phaser from "phaser";
import { HX, HY } from "./iso";
import { canvasTex, groundShadow, isoBox, line, poly, shade, type Ctx, type Pt } from "./townart";

/**
 * Portão norte de Brasalume (só da cidade): duas torres, lintel e uma porta de pedra que se levanta quando o personagem chega perto.
 * Um guarda de cada facção (bandeira azul e bandeira vermelha) vigia o lado de dentro e o de fora. É só cenário: a travessia é do servidor.
 */
type ToScreen = (x: number, y: number) => Pt;

const GATE = { x: 24, y: 0 };
const X0 = 22.2, X1 = 25.8; // vão livre entre as torres (tiles)
const DOOR_Y = -0.5; // a porta corre no meio da espessura da muralha
const DOOR_H = 92, LIFT = 84, OPEN_DIST = 6;
const STONE = "#8f887a";
const EDGE = "rgba(20,18,16,0.55)";
const cols = (base: string) => ({ top: shade(base, 1.2), left: shade(base, 0.98), right: shade(base, 0.72), edge: EDGE });

/** Textura de um bloco isométrico com fiadas; `xmax`/`ymax` = canto da frente na grade. A imagem fica ancorada nesse canto. */
function block(scene: Phaser.Scene, S: ToScreen, key: string, xmax: number, ymax: number, w: number, d: number, h: number, h0: number, extra?: (c: Ctx, C: Pt) => void) {
  const ax = Math.ceil(HX * w) + 4, ay = Math.ceil(HY * (w + d)) + h + 40;
  canvasTex(scene, key, Math.ceil(HX * (w + d)) + 8, ay + 8, (c) => {
    const C: Pt = [ax, ay];
    isoBox(c, C, w, d, h, cols(STONE), h0);
    const D: Pt = [C[0] - HX * w, C[1] - HY * w], B: Pt = [C[0] + HX * d, C[1] - HY * d];
    for (let v = h0 + 14, r = 0; v < h - 4; v += 14, r++) {
      line(c, [D[0], D[1] - v], [C[0], C[1] - v], "rgba(0,0,0,0.28)", 1);
      line(c, [C[0], C[1] - v], [B[0], B[1] - v], "rgba(0,0,0,0.28)", 1);
      for (let t = (r % 2) * 0.3 + 0.3; t < w; t += 0.6) line(c, [D[0] + HX * t, D[1] + HY * t - v], [D[0] + HX * t, D[1] + HY * t - v + 14], "rgba(0,0,0,0.2)", 1);
    }
    extra?.(c, C);
  });
  const [sx, sy] = S(xmax, ymax);
  return scene.add.image(sx - ax, sy - ay, key).setOrigin(0, 0);
}

function tower(scene: Phaser.Scene, S: ToScreen, key: string, xmax: number, banner: string) {
  const w = 1.8, d = 1.4, h = 134;
  return block(scene, S, key, xmax, 0.25, w, d, h, 0, (c, C) => {
    const D: Pt = [C[0] - HX * w, C[1] - HY * w];
    const at = (t: number, v: number): Pt => [D[0] + HX * t, D[1] + HY * t - v];
    // estandarte da facção e seteira acesa
    poly(c, [at(0.55, 100), at(1.25, 100), at(1.25, 58), at(0.9, 48), at(0.55, 58)], banner, "#d9b25a", 1.5);
    poly(c, [at(0.9, 90), at(1.04, 76), at(0.9, 64), at(0.76, 76)], "#ecdca8");
    poly(c, [at(0.82, 122), at(0.98, 122), at(0.98, 108), at(0.82, 108)], "#ffcf70", "#2a2018", 2);
    // ameias
    const top: Pt = [C[0], C[1] - h];
    for (const [u, v] of [[1.25, 0.9], [0, 0.9], [1.25, 0], [0.62, 0], [0, 0]] as const) {
      isoBox(c, [top[0] - HX * u + HX * v, top[1] - HY * u - HY * v], 0.5, 0.45, 15, cols(shade(STONE, 1.04)));
    }
  });
}

/** Guarda desenhado por código: cota de malha, tabardo e escudo na cor da facção, lança com flâmula. */
function guardTex(scene: Phaser.Scene, key: string, color: string) {
  canvasTex(scene, key, 72, 112, (c) => {
    const o = "#1d1a1c";
    groundShadow(c, 36, 104, 20, 7, 0.38);
    line(c, [55, 105], [55, 14], "#6b4a2c", 3.5); // lança
    poly(c, [[55, 2], [60, 14], [55, 19], [50, 14]], "#cfd4da", o, 1.5);
    poly(c, [[57, 20], [70, 24], [57, 32]], color, o, 1);
    poly(c, [[27, 80], [35, 80], [34, 103], [25, 103]], "#4a4038", o, 1.5); // pernas
    poly(c, [[37, 80], [45, 80], [47, 103], [38, 103]], "#3b332d", o, 1.5);
    poly(c, [[22, 48], [50, 48], [48, 82], [24, 82]], "#7d848c", o, 1.5); // cota
    poly(c, [[27, 48], [45, 48], [47, 88], [25, 88]], color, o, 1.5); // tabardo
    line(c, [36, 54], [36, 70], "#ecdca8", 2.5); line(c, [31, 60], [41, 60], "#ecdca8", 2.5);
    poly(c, [[24, 73], [48, 73], [48, 78], [24, 78]], "#4a2f1c", o, 1);
    for (const x of [18, 46]) poly(c, [[x, 49], [x + 9, 47], [x + 10, 58], [x, 59]], "#aab0b8", o, 1.5); // ombreiras
    poly(c, [[47, 58], [55, 60], [55, 69], [47, 66]], "#7d848c", o, 1.5); // braço na lança
    c.fillStyle = "#b98a6c"; c.beginPath(); c.arc(36, 37, 8.5, 0, 7); c.fill(); // rosto
    c.fillStyle = o; c.fillRect(32, 37, 2, 2); c.fillRect(39, 37, 2, 2);
    poly(c, [[25, 36], [27, 25], [36, 20], [45, 25], [47, 36], [44, 33], [28, 33]], "#b8bec6", o, 1.5); // elmo
    line(c, [36, 33], [36, 41], "#b8bec6", 2.5);
    poly(c, [[36, 20], [32, 9], [42, 12], [47, 21]], color, o, 1); // penacho
    poly(c, [[12, 56], [30, 56], [30, 72], [21, 86], [12, 72]], color, "#d9b25a", 2); // escudo
    c.fillStyle = "#ecdca8"; c.beginPath(); c.arc(21, 68, 3.5, 0, 7); c.fill();
  });
}

/** [x, y, cor, espelhado] nas coordenadas do portão da cidade (vão centrado em x = 24, muralha em y = 0) */
type Guardas = readonly (readonly [number, number, string, boolean])[];

export function drawGatehouse(scene: Phaser.Scene, S: ToScreen, postos?: Guardas) {
  const BLUE = "#2f4a86", RED = "#84303a";
  // estrada do lado de fora
  const road = scene.add.graphics().setDepth(-5);
  for (let x = 22; x <= 26; x++) for (let y = -4; y <= -1; y++) {
    const [sx, sy] = S(x, y);
    const pts = [[sx, sy - HY], [sx + HX, sy], [sx, sy + HY], [sx - HX, sy]].map(([px, py]) => new Phaser.Math.Vector2(px, py));
    road.fillStyle((x + y) % 2 ? 0x8a8171 : 0x7f7667, 1).fillPoints(pts, true).lineStyle(1, 0x000000, 0.2).strokePoints(pts, true);
  }
  tower(scene, S, "town_gate_tower_w", X0, BLUE).setDepth(S((X0 * 2 - 1.8) / 2, 0.25)[1]);
  tower(scene, S, "town_gate_tower_e", X1 + 1.8, RED).setDepth(S(27.2, 0.25)[1]);
  block(scene, S, "town_gate_lintel", X1, 0, X1 - X0, 1, DOOR_H + 30, DOOR_H, (c, C) => {
    const top: Pt = [C[0], C[1] - DOOR_H - 30];
    for (let u = 0.2; u < X1 - X0 - 0.4; u += 0.85) isoBox(c, [top[0] - HX * u, top[1] - HY * u], 0.42, 0.4, 13, cols(shade(STONE, 1.04)));
  }).setDepth(S(GATE.x, 0)[1]);

  // porta de pedra em tiras, cada uma com a sua profundidade (o personagem passa na frente ou atrás corretamente)
  const N = 6, step = (X1 - X0) / N;
  const strips = Array.from({ length: N }, (_, i) => scene.add.graphics().setDepth(S(X0 + step * (i + 0.5), DOOR_Y)[1]));
  const drawDoor = (lift: number) => strips.forEach((g, i) => {
    const a = S(X0 + step * i, DOOR_Y), b = S(X0 + step * (i + 1), DOOR_Y);
    const quad = (v0: number, v1: number) => [[a[0], a[1] - v0], [b[0], b[1] - v0], [b[0], b[1] - v1], [a[0], a[1] - v1]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    g.clear().fillStyle(0x6e685d, 1).fillPoints(quad(lift, DOOR_H), true);
    g.lineStyle(1.5, 0x25211d, 0.8);
    for (let v = lift + 18, r = 0; v - 18 < DOOR_H; v += 18, r++) {
      if (v < DOOR_H) g.lineBetween(a[0], a[1] - v, b[0], b[1] - v);
      const t = r % 2 ? 0.25 : 0.75, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      g.lineBetween(x, y - (v - 18), x, y - Math.min(v, DOOR_H));
    }
    for (const v of [lift + 3, lift + 48]) if (v + 6 < DOOR_H) { // cintas de ferro com rebites
      g.fillStyle(0x2f2c2a, 1).fillPoints(quad(v, v + 6), true);
      g.fillStyle(0xb9a06a, 1).fillCircle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - v - 3, 1.6);
    }
  });

  const guards = (postos ?? [[21.9, 1.4, BLUE, false], [26.1, 1.4, RED, true], [22.6, -1.05, RED, false], [23.85, -1.05, BLUE, true]] as Guardas).map(([x, y, color, flip]) => {
    const key = `town_guard_${color.slice(1)}`;
    guardTex(scene, key, color);
    const [sx, sy] = S(x, y);
    scene.add.image(sx, sy, key).setOrigin(0.5, 104 / 112).setScale(0.72).setFlipX(flip).setDepth(sy);
    const label = scene.add.text(sx, sy - 82, color === BLUE ? "Guarda da Bandeira Azul" : "Guarda da Bandeira Vermelha", {
      fontFamily: "Cinzel, Georgia, serif", fontSize: "11px", color: color === BLUE ? "#b9ccff" : "#ffbcb4", stroke: "#111018", strokeThickness: 3,
    }).setOrigin(0.5).setDepth(1e5 - 2).setVisible(false);
    return { x, y, label };
  });

  const [lx, ly] = S(GATE.x, DOOR_Y);
  scene.add
    .text(lx, ly - 178, "➜ Portão de Brasalume", { fontFamily: "Cinzel, Georgia, serif", fontStyle: "bold", fontSize: "14px", color: "#f4ecd2", stroke: "#000", strokeThickness: 4 })
    .setOrigin(0.5)
    .setDepth(1e5);

  let lift = 0, drawn = -1, last = 0;
  return {
    update(time: number, me: { x: number; y: number } | null) {
      const dt = Math.min(100, time - last);
      last = time;
      const target = me && Math.hypot(me.x - GATE.x, me.y - GATE.y) < OPEN_DIST ? LIFT : 0;
      lift += Math.sign(target - lift) * Math.min(Math.abs(target - lift), dt * 0.075); // ~1,1 s para abrir
      const px = Math.round(lift);
      if (px !== drawn) { drawn = px; drawDoor(px); }
      // o rótulo de cada guarda aparece de perto; os dois de um mesmo lado não se sobrepõem
      guards.forEach((g, i) => g.label.setVisible(!!me && Math.hypot(me.x - g.x, me.y - g.y) < 3).setY(S(g.x, g.y)[1] - 82 - (i % 2) * 13));
    },
  };
}

/**
 * A mesma entrada vista de FORA: muralha da cidade ao longo de toda a borda sul da zona selvagem, o portão e dois guardas.
 * `porta` é o ponto da zona onde fica o portal; a muralha corre logo atrás dele e clareia quando cobre o personagem.
 */
export function drawCityWall(scene: Phaser.Scene, S: ToScreen, porta: { x: number; y: number }, largura: number) {
  const dx = porta.x - GATE.x, dy = porta.y + 1.4; // muralha logo além do portal
  const local: ToScreen = (x, y) => S(x + dx, y + dy);
  const gate = drawGatehouse(scene, local, [[22.2, -3.6, "#2f4a86", false], [25.8, -3.6, "#84303a", true]]);
  const trechos: { x: number; img: Phaser.GameObjects.Image }[] = [];
  const H = 92, W = 4;
  const trecho = (xmax: number, w: number) => {
    const img = block(scene, S, `town_wall_${w.toFixed(1)}`, xmax, dy, w, 1, H, 0, (c, C) => {
      const top: Pt = [C[0], C[1] - H];
      for (let u = 0.15; u < w - 0.3; u += 1) isoBox(c, [top[0] - HX * u, top[1] - HY * u], 0.5, 0.45, 13, cols(shade(STONE, 1.04)));
    });
    img.setDepth(S(xmax - w / 2, dy)[1]);
    trechos.push({ x: xmax - w / 2, img });
  };
  const esq = 20.4 + dx, dir = 27.6 + dx; // onde começam as torres
  for (let x = esq; x > 0; x -= W) trecho(x, Math.min(W, Math.round(x * 10) / 10));
  for (let x = dir; x < largura; x += W) trecho(Math.min(largura, x + W), Math.round(Math.min(W, largura - x) * 10) / 10);
  return {
    update(time: number, me: { x: number; y: number } | null) {
      gate.update(time, me ? { x: me.x - dx, y: me.y - dy } : null);
      for (const t of trechos) t.img.setAlpha(me && me.y > dy - 5 && Math.abs(t.x - me.x - 1) < 5 ? 0.45 : 1);
    },
    destroy() { for (const t of trechos) t.img.destroy(); },
  };
}
