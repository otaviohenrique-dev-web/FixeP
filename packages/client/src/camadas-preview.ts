import Phaser from "phaser";
import { CamadasBiblioteca, ActorView, loadAtlases, type ActorAtlas, type CamadaSpec } from "./sprites";
import { maisProximos, DIRS, type Dir } from "./sprites-core";

/**
 * Prévia do sistema de camadas (M1). Página de desenvolvimento: /camadas.html
 *   ?bench=1   roda a medição automática (1, 10 e 30 atores) e deixa o resultado em window.__bench
 *   ?n=30      começa com 30 atores
 * Usa as camadas do Guerreiro (assets/characters/layers); desde o M2 são a arte real renderizada (tools/arte3d/personagem_mh.py + pos_camadas.py).
 */
const params = new URLSearchParams(location.search);
const hud = document.getElementById("hud")!;
const FACES: Dir[] = ["se", "sw", "nw", "ne"];
// ângulo de olhar no espaço da grade que resulta em cada diagonal (gridAngleToDir: 0 SE, 90 SW, 180 NW, 270 NE)
const ANG: Record<string, number> = { se: 0, sw: Math.PI / 2, nw: Math.PI, ne: (3 * Math.PI) / 2 };

const camadasDe = (raridade: string): CamadaSpec[] => raridade === "nua" ? [
  { slot: "corpo", stem: "corpo_base_warrior_m1" },
  { slot: "roupa", stem: "roupa_basica_warrior_m" },
  { slot: "cabelo", stem: "cabelo_curto_warrior_m1" },
] : [
  { slot: "corpo", stem: "corpo_base_warrior_m1" },
  { slot: "roupa", stem: "roupa_basica_warrior_m" }, // some sozinha sob a armadura (slotsVisiveis)
  { slot: "cabelo", stem: "cabelo_curto_warrior_m1" },
  { slot: "armadura", stem: "couraca_ferro_warrior_m", acento: "couraca_acento_ferro_warrior_m", raridade },
  { slot: "arma", stem: "espada_ferro_warrior_m", acento: "espada_acento_ferro_warrior_m", raridade },
];
const RAR = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "ancestral"];

interface Ator { view: ActorView; id: string; x: number; y: number; raridade: string }

class Cena extends Phaser.Scene {
  lib!: CamadasBiblioteca;
  atores: Ator[] = [];
  anim: "idle" | "walk" | "attack" = "walk";
  faceIdx = 0;
  girar = true;
  drawCalls = 0;
  dcQuadro = 0;
  fpsAmostras: number[] = [];
  /** "camadas" = sistema novo; "base" = o atlas único atual (warrior_1h), para comparar */
  modo: "camadas" | "base" = "camadas";
  base?: ActorAtlas;
  logicaMs: number[] = [];
  renderMs: number[] = [];
  t0 = 0;
  t1 = 0;

  constructor() { super("camadas"); }

  async create() {
    this.lib = new CamadasBiblioteca(this);
    this.cameras.main.setBackgroundColor("#1b2230");
    await Promise.all(["corpo_base_warrior_m1", "roupa_basica_warrior_m", "cabelo_curto_warrior_m1", "couraca_ferro_warrior_m", "couraca_acento_ferro_warrior_m", "espada_ferro_warrior_m", "espada_acento_ferro_warrior_m"].map((s) => this.lib.ensure(s, "loco")));
    // conta draw calls do WebGL por quadro
    const gl = (this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl;
    if (gl) {
      for (const fn of ["drawElements", "drawArrays"] as const) {
        const orig = gl[fn].bind(gl) as (...a: unknown[]) => void;
        (gl as unknown as Record<string, unknown>)[fn] = (...a: unknown[]) => { this.dcQuadro++; orig(...a); };
      }
    }
    this.base = (await loadAtlases(this, [{ name: "warrior_1h", png: "/assets/characters/warrior_1h.png", json: "/assets/characters/warrior_1h.json" }])).get("warrior_1h");
    const ev = this.game.events;
    ev.on(Phaser.Core.Events.PRE_STEP, () => { this.t0 = performance.now(); });
    ev.on(Phaser.Core.Events.PRE_RENDER, () => { this.t1 = performance.now(); this.logicaMs.push(this.t1 - this.t0); if (this.logicaMs.length > 300) this.logicaMs.shift(); });
    ev.on(Phaser.Core.Events.POST_RENDER, () => { this.renderMs.push(performance.now() - this.t1); if (this.renderMs.length > 300) this.renderMs.shift(); });
    this.game.events.on(Phaser.Core.Events.PRE_RENDER, () => { this.dcQuadro = 0; });
    this.game.events.on(Phaser.Core.Events.POST_RENDER, () => { this.drawCalls = this.dcQuadro; });
    this.montar(params.get("bench") ? 1 : Number(params.get("n")) || 0);
    this.painel();
    if (params.get("bench")) void this.bench();
  }

  limpar() { for (const a of this.atores) a.view.destroy(); this.atores = []; }

  /** n = 0: vitrine Normal x Épica lado a lado (grande); n > 0: n atores em grade (raridades variadas) */
  montar(n: number) {
    this.limpar();
    const cam = this.cameras.main;
    const w = this.scale.width, h = this.scale.height;
    if (n === 0) {
      cam.setZoom(1).centerOn(0, 0);
      [["nua", -200], ["common", 0], ["epic", 200]].forEach(([r, x], i) => this.novo(`v${i}`, x as number, 60, r as string, 3));
      return;
    }
    const cols = Math.ceil(Math.sqrt(n * 1.6)), esp = 70;
    cam.setZoom(Math.min(2, Math.max(0.6, (w - 40) / (cols * esp))));
    cam.centerOn(((cols - 1) * esp) / 2, (Math.ceil(n / cols) * 56) / 2);
    for (let i = 0; i < n; i++) this.novo(`a${i}`, (i % cols) * esp, Math.floor(i / cols) * 56 + 40, n === 1 ? "epic" : RAR[i % RAR.length], 1);
    void h;
  }

  novo(id: string, x: number, y: number, raridade: string, escala: number) {
    const view = this.modo === "base"
      ? new ActorView(this, this.base, { color: 0xffffff, radius: 10, scale: escala })
      : new ActorView(this, undefined, { color: 0xffffff, radius: 10, scale: escala, camadas: { lib: this.lib, camadas: camadasDe(raridade) } });
    view.obj.setPosition(x, y);
    this.atores.push({ view, id, x, y, raridade });
  }

  update(time: number) {
    const face = FACES[this.faceIdx % FACES.length];
    if (this.girar && Math.floor(time / 2500) !== this.faceIdx) this.faceIdx = Math.floor(time / 2500);
    const cam = this.cameras.main;
    const prox = maisProximos(this.atores.map((a) => ({ id: a.id, dist: Math.hypot(a.x - cam.midPoint.x, a.y - cam.midPoint.y) })), 8);
    for (const a of this.atores) {
      a.view.setFace(ANG[face]);
      if (this.anim === "walk") a.view.markMoving(time);
      if (this.anim === "attack" && Math.floor(time / 900) !== (a as any)._atk) { (a as any)._atk = Math.floor(time / 900); a.view.trigger("attack", time); }
      a.view.update(time, { dead: false });
      a.view.setBrilhoAditivo(prox.has(a.id));
      a.view.obj.setDepth(a.y);
    }
    const loop = this.game.loop;
    if (loop.actualFps) this.fpsAmostras.push(loop.actualFps);
    if (this.fpsAmostras.length > 120) this.fpsAmostras.shift();
    const el = document.getElementById("live");
    if (el && Math.floor(time / 500) !== (this as any)._h) {
      (this as any)._h = Math.floor(time / 500);
      el.textContent = this.resumo();
    }
  }

  resumo() {
    const f = this.fpsAmostras;
    const fps = f.length ? f.reduce((s, v) => s + v, 0) / f.length : 0;
    const spr = this.atores.reduce((s, a) => s + a.view.totalSprites, 0);
    return `direção ${FACES[this.faceIdx % 4]} · ${this.anim} · atores ${this.atores.length} · sprites ${spr}\nFPS ${fps.toFixed(1)} · draw calls ${this.drawCalls} · texturas das camadas ${this.lib.quantos()} atlas, ${(this.lib.memoriaBytes() / 1048576).toFixed(2)} MB`;
  }

  async bench() {
    const out: Record<string, unknown>[] = [];
    const media = (v: number[]) => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0);
    const gl = (this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl;
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "?";
    for (const modo of ["base", "camadas"] as const) {
      this.modo = modo;
      for (const n of [1, 10, 30]) {
        this.montar(n);
        this.anim = "walk";
        await new Promise((r) => setTimeout(r, 1500)); // aquecimento
        this.fpsAmostras = []; this.logicaMs = []; this.renderMs = [];
        const dcs: number[] = [];
        const t0 = performance.now();
        while (performance.now() - t0 < 4000) { await new Promise((r) => setTimeout(r, 100)); dcs.push(this.drawCalls); }
        out.push({
          modo, atores: n, sprites: this.atores.reduce((s, a) => s + a.view.totalSprites, 0) || this.atores.length,
          fps: +media(this.fpsAmostras).toFixed(1), fpsMin: +Math.min(...this.fpsAmostras).toFixed(1),
          logicaMs: +media(this.logicaMs).toFixed(2), renderJsMs: +media(this.renderMs).toFixed(2),
          drawCalls: Math.max(...dcs), memoriaCamadasMB: +(this.lib.memoriaBytes() / 1048576).toFixed(3), atlasCamadas: this.lib.quantos(), gpu,
        });
      }
    }
    this.modo = "camadas";
    (window as any).__bench = out;
    document.getElementById("out")!.textContent = JSON.stringify(out, null, 1);
  }

  painel() {
    hud.innerHTML = `<b>Camadas (M2)</b> — Guerreiro, arte 3D (idle+walk)<br>
      <button data-a="v">Nu x Normal x Épica</button><button data-a="1">1</button><button data-a="10">10</button><button data-a="30">30</button><br>
      <button data-m="idle">idle</button><button data-m="walk">walk</button><br>
      <button data-d="se">SE</button><button data-d="sw">SW</button><button data-d="ne">NE</button><button data-d="nw">NW</button><button data-d="auto">girar</button><br>
      <button data-b="1">Medir base x camadas (1/10/30)</button>
      <div id="live"></div><div id="out"></div>`;
    hud.onclick = (e) => {
      const b = (e.target as HTMLElement).dataset;
      if (b.a) this.montar(b.a === "v" ? 0 : Number(b.a));
      if (b.m) this.anim = b.m as "idle" | "walk" | "attack";
      if (b.d) { this.girar = b.d === "auto"; if (b.d !== "auto") this.faceIdx = FACES.indexOf(b.d as Dir); }
      if (b.b) void this.bench();
    };
  }
}

new Phaser.Game({ type: Phaser.WEBGL, parent: document.body, width: innerWidth, height: innerHeight, backgroundColor: "#1b2230", scene: Cena, render: { pixelArt: true, antialias: false }, fps: { target: 60 } });
void DIRS;
