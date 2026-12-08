import Phaser from "phaser";
import type { ZoneTheme } from "@frixep/shared";
import { HX, HY } from "./iso";

/**
 * Portões das zonas (substituem o antigo anel no chão): dois pilares de pedra com base e capitel, viga e arco, tochas, runas que pulsam,
 * um véu de energia no vão e a placa com o nome do destino. Tudo desenhado por código (Graphics), sem arte externa.
 * A travessia continua sendo por proximidade (servidor): o vão tem o mesmo raio do portal, pisar nele atravessa.
 * Pedra e chama seguem o tema da zona onde o portão está; o véu e as runas, a cor do destino.
 */

type Pt = [number, number];
type ToScreen = (x: number, y: number) => { sx: number; sy: number };

export interface GateSpec {
  x: number; y: number; r: number;
  /** nome do destino (vai na placa) */
  label: string;
  /** direção em que o vão se abre ao longo da muralha: "x" = a linha do vão corre no eixo x da grade, "y" = no eixo y */
  axis: "x" | "y";
  /** tema da zona do portão (pedra e tochas) */
  stone: ZoneTheme;
  /** cor do véu e das runas (a do destino) */
  glow: number;
}

/** Pedra e chama de cada tema. */
const STONE: Record<ZoneTheme, { base: number; flame: number; core: number; cap: number }> = {
  ash: { base: 0x77705f, flame: 0xff8a2a, core: 0xffe08a, cap: 0xa39880 },
  frost: { base: 0x7e92a8, flame: 0x7fd0ff, core: 0xeaf8ff, cap: 0xdfeefa },
  crypt: { base: 0x4a4060, flame: 0xb07aff, core: 0xf0e0ff, cap: 0x6a5a88 },
  town: { base: 0xa39a82, flame: 0xffb04a, core: 0xfff0b8, cap: 0xc9bd9c },
};

const shade = (c: number, f: number) => {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * f)), g = Math.min(255, Math.round(((c >> 8) & 255) * f)), b = Math.min(255, Math.round((c & 255) * f));
  return (r << 16) | (g << 8) | b;
};

/** direção do vão: o portão corre ao longo da muralha mais próxima (nas quinas, ao longo do eixo x) */
export function gateAxis(zone: { w: number; h: number }, p: { x: number; y: number }): "x" | "y" {
  const dx = Math.min(p.x, zone.w - 1 - p.x), dy = Math.min(p.y, zone.h - 1 - p.y);
  return dx < dy ? "y" : "x";
}

const GATE_H = 118; // altura dos pilares (px)
const PILLAR = 0.95; // largura do pilar (tiles)
const ARCH = 26; // altura extra do arco sobre a viga

/** prisma isométrico: base centrada em (px,py), `u`/`v` = vetores de tela por tile nos dois eixos, w x d tiles, altura h px */
function prism(g: Phaser.GameObjects.Graphics, px: number, py: number, u: Pt, v: Pt, w: number, d: number, h: number, col: number, courses = true) {
  const corner = (a: number, b: number): Pt => [px + u[0] * w * a + v[0] * d * b, py + u[1] * w * a + v[1] * d * b];
  const cs = [corner(-0.5, -0.5), corner(0.5, -0.5), corner(0.5, 0.5), corner(-0.5, 0.5)];
  const by = (f: (p: Pt) => number) => cs.reduce((a, b) => (f(b) < f(a) ? b : a));
  const T = by((p) => p[1]), B = by((p) => -p[1]), L = by((p) => p[0]), R = by((p) => -p[0]);
  const up = (p: Pt): Pt => [p[0], p[1] - h];
  g.fillStyle(shade(col, 1.0), 1).fillPoints([L, B, up(B), up(L)].map((p) => new Phaser.Math.Vector2(p[0], p[1])), true);
  g.fillStyle(shade(col, 0.7), 1).fillPoints([B, R, up(R), up(B)].map((p) => new Phaser.Math.Vector2(p[0], p[1])), true);
  g.fillStyle(shade(col, 1.28), 1).fillPoints([up(T), up(R), up(B), up(L)].map((p) => new Phaser.Math.Vector2(p[0], p[1])), true);
  g.lineStyle(1, 0x000000, 0.45).strokePoints([L, B, R, up(R), up(T), up(L)].map((p) => new Phaser.Math.Vector2(p[0], p[1])), false);
  g.lineBetween(B[0], B[1], B[0], B[1] - h).lineBetween(L[0], L[1], up(L)[0], up(L)[1]).lineBetween(R[0], R[1], up(R)[0], up(R)[1]);
  if (courses) { // fiadas de pedra: linhas horizontais nas duas faces
    g.lineStyle(1, 0x000000, 0.22);
    for (let y = 14; y < h - 2; y += 14) {
      g.lineBetween(L[0], L[1] - y, B[0], B[1] - y).lineBetween(B[0], B[1] - y, R[0], R[1] - y);
    }
  }
}

/** contorno do vão (de pé ao arco), em pontos de tela: `hw` = meia largura em tiles, `h0` = altura das laterais, `ah` = quanto o arco sobe */
function archPoints(cx: number, cy: number, u: Pt, hw: number, h0: number, ah: number): Pt[] {
  const pts: Pt[] = [[cx - u[0] * hw, cy - u[1] * hw]];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const t = i / N, k = -1 + 2 * t;
    pts.push([cx + u[0] * hw * k, cy + u[1] * hw * k - h0 - ah * Math.sqrt(Math.max(0, 1 - k * k))]);
  }
  pts.push([cx + u[0] * hw, cy + u[1] * hw]);
  return pts;
}

/** véu de energia dentro do vão: camadas de arco que respiram, ondas que sobem e faíscas */
export function drawVeil(g: Phaser.GameObjects.Graphics, cx: number, cy: number, u: Pt, hw: number, h0: number, ah: number, time: number, color: number, still = false) {
  const pulse = still ? 0.6 : 0.5 + 0.5 * Math.sin(time / 420);
  for (let k = 0; k < 4; k++) {
    const s = 1 - k * 0.2;
    const pts = archPoints(cx, cy, u, hw * s, h0 * s, ah * s).map((p) => new Phaser.Math.Vector2(p[0], p[1]));
    g.fillStyle(color, (0.1 + 0.05 * pulse) * (1 + k * 0.45)).fillPoints(pts, true);
  }
  // ondas subindo no véu
  g.lineStyle(2, shade(color, 1.4), 0.5);
  for (let i = 0; i < 3; i++) {
    const t = ((still ? 0 : time / 2600) + i / 3) % 1, hh = (h0 + ah * 0.7) * t;
    const half = hw * 0.9;
    g.lineBetween(cx - u[0] * half, cy - u[1] * half - hh, cx + u[0] * half, cy + u[1] * half - hh);
  }
  // faíscas
  for (let i = 0; i < 7; i++) {
    const t = ((still ? 0.3 : time / 3000) + i * 0.143) % 1;
    const ox = Math.sin(i * 12.9898) * hw * 0.8;
    g.fillStyle(0xffffff, 0.7 * (1 - t)).fillCircle(cx + u[0] * ox + Math.sin(time / 500 + i) * 2, cy + u[1] * ox - t * (h0 + ah * 0.6), 1.6);
  }
}

interface Built { spec: GateSpec; cx: number; cy: number; u: Pt; v: Pt; hw: number; flameA: Pt; flameB: Pt; runeA: { p: Pt; dir: Pt }; runeB: { p: Pt; dir: Pt }; veilG: Phaser.GameObjects.Graphics; fxG: Phaser.GameObjects.Graphics }

export class GateLayer {
  private built: Built[] = [];
  private objs: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene, toScreen: ToScreen, specs: GateSpec[]) {
    for (const s of specs) this.build(toScreen, s);
  }

  private build(toScreen: ToScreen, s: GateSpec) {
    const { sx: cx, sy: cy } = toScreen(s.x, s.y);
    // vetores de tela por tile: u = ao longo do vão, v = atravessando a muralha
    const ux: Pt = [HX, HY], uy: Pt = [-HX, HY];
    const u = s.axis === "x" ? ux : uy, v = s.axis === "x" ? uy : ux;
    const col = STONE[s.stone];
    const off = s.r + PILLAR * 0.5 + 0.1; // centro dos pilares, em tiles a partir do centro do vão
    const A: Pt = [cx - u[0] * off, cy - u[1] * off], B: Pt = [cx + u[0] * off, cy + u[1] * off];
    const [back, front] = A[1] <= B[1] ? [A, B] : [B, A];
    const scene = this.scene;
    const mkG = (depth: number) => { const g = scene.add.graphics().setDepth(depth); this.objs.push(g); return g; };
    const pillar = (g: Phaser.GameObjects.Graphics, p: Pt) => {
      prism(g, p[0], p[1], u, v, PILLAR + 0.5, 1.5, 9, shade(col.base, 0.9)); // base alargada
      prism(g, p[0], p[1] - 9, u, v, PILLAR, 1.2, GATE_H - 20, col.base);
      prism(g, p[0], p[1] - GATE_H + 11, u, v, PILLAR + 0.45, 1.5, 11, shade(col.cap, 0.95)); // capitel
    };
    const gBack = mkG(back[1]);
    pillar(gBack, back);
    const gFront = mkG(front[1] + 0.5);
    pillar(gFront, front);
    // arco de madeira e pedra, vazado: dá para ver o caminho através dele
    const hw = s.r + 0.05, h0 = GATE_H - 40;
    const arch = archPoints(cx, cy, u, hw + 0.35, h0 - 4, ARCH).slice(1, -1).map((p) => new Phaser.Math.Vector2(p[0], p[1]));
    gFront.lineStyle(12, 0x3a2a1c, 1).strokePoints(arch, false);
    gFront.lineStyle(6, 0x7a5a38, 1).strokePoints(arch, false);
    // véu e efeitos animados
    const veilG = mkG(-1); // no chão, sob todo mundo
    const fxG = mkG(front[1] + 1);
    // tochas (chama no topo de cada pilar) e runas (na face do pilar voltada para o vão)
    const flameA: Pt = [back[0], back[1] - GATE_H - 8], flameB: Pt = [front[0], front[1] - GATE_H - 8];
    const runeOf = (p: Pt, sign: number) => ({ p: [p[0] + sign * u[0] * 0.0, p[1] - GATE_H * 0.55] as Pt, dir: [u[0] * sign, u[1] * sign] as Pt });
    this.built.push({ spec: s, cx, cy, u, v, hw, flameA, flameB, runeA: runeOf(back, 1), runeB: runeOf(front, -1), veilG, fxG });
  }

  update(time: number) {
    const pulso = 0.5 + 0.5 * Math.sin(time / 900);
    for (const b of this.built) {
      const col = STONE[b.spec.stone];
      const g = b.veilG.clear();
      // caminho de luz atravessando o vão: mostra onde pisar sem cobrir nada
      for (let k = 0; k < 4; k++) {
        const w = b.hw * (1 - k * 0.2), d = 2.6 - k * 0.5;
        const canto = (i: number, j: number) => new Phaser.Math.Vector2(b.cx + b.u[0] * w * i + b.v[0] * d * j, b.cy + b.u[1] * w * i + b.v[1] * d * j);
        g.fillStyle(0xffe2a0, 0.05 + 0.025 * pulso).fillPoints([canto(-1, -1), canto(1, -1), canto(1, 1), canto(-1, 1)], true);
      }
      const fx = b.fxG.clear();
      // uma lanterna pequena em cada pilar
      for (const [i, f] of [b.flameA, b.flameB].entries()) {
        const y = f[1] + 30, fl = 0.9 + 0.1 * Math.sin(time / 160 + i * 2);
        fx.fillStyle(col.flame, 0.14).fillCircle(f[0], y, 18 * fl);
        fx.fillStyle(col.core, 0.95).fillRect(f[0] - 3, y - 5, 6, 9);
        fx.lineStyle(2, 0x2b2118, 1).strokeRect(f[0] - 4, y - 6, 8, 11);
      }
      // poucas partículas subindo, na cor do risco do destino
      for (let i = 0; i < 5; i++) {
        const t = (time / 3200 + i * 0.2) % 1, o = Math.sin(i * 12.9898) * b.hw * 0.8;
        fx.fillStyle(b.spec.glow, 0.6 * (1 - t)).fillCircle(b.cx + b.u[0] * o, b.cy + b.u[1] * o - t * 46, 1.5);
      }
    }
  }

  destroy() {
    for (const o of this.objs) o.destroy();
    this.objs = [];
    this.built = [];
  }
}
