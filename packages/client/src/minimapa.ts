import { RISCOS, ZONES, type ZoneDef } from "@frixep/shared";
import { ISO_K } from "./iso";

/**
 * Minimapa, mapa da zona e mapa-múndi. Tudo usa a MESMA projeção da câmera (iso.ts): o que está acima na tela está acima no mapa.
 * Orientação (padrão dos RPGs): N = topo da TELA, S = embaixo, E = direita, O = esquerda. Na grade do jogo isso dá
 * N = (-x,-y), S = (+x,+y), E = (+x,-y), W = (-x,+y), NE = -y, SE = +x, SW = +y, NW = -x. Ou seja: uma saída em y pequeno ("portal norte" dos textos antigos) cai no NE.
 * O chão vem dos mesmos .tmj do jogo (chão, colisão, árvores), pintado uma vez por zona num canvas de 1 pixel por tile.
 */
export interface PontoMapa { x: number; y: number; tipo: "grupo" | "hostil" | "outro" | "missao" }
export interface EuMapa { x: number; y: number; face: number }
export interface Minimapa {
  atualizar(zona: number, eu: EuMapa, pontos: PontoMapa[], jogadores: number): void;
  abrirMundo(): void; fecharMundo(): void; mundoAberto(): boolean;
  abrirZona(): void; fecharZona(): void; zonaAberta(): boolean;
}

/** zoom do minimapa pequeno: tiles visíveis do centro à borda (lembrado entre sessões) */
export const NIVEIS_ZOOM = [20, 34, 52, 80] as const;
const ZOOM_PADRAO = 1;
const ZOOM_CHAVE = "frixep.minimapa.zoom";
const OCULTO_CHAVE = "frixep.minimapa.oculto";
const OLHO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>`;
const lerZoom = () => { try { const bruto = localStorage.getItem(ZOOM_CHAVE), n = bruto === null ? NaN : Number(bruto); return Number.isInteger(n) && n >= 0 && n < NIVEIS_ZOOM.length ? n : ZOOM_PADRAO; } catch { return ZOOM_PADRAO; } };
const gravarZoom = (n: number) => { try { localStorage.setItem(ZOOM_CHAVE, String(n)); } catch { /* sem armazenamento: vale só nesta sessão */ } };

/** Rosa dos ventos: nome, direção na GRADE do jogo e ângulo na TELA (graus, 0 = direita, sentido horário). */
export const ROSA: readonly { nome: string; dx: number; dy: number; tela: number }[] = [
  { nome: "N", dx: -1, dy: -1, tela: -90 }, { nome: "NE", dx: 0, dy: -1, tela: -45 }, { nome: "E", dx: 1, dy: -1, tela: 0 }, { nome: "SE", dx: 1, dy: 0, tela: 45 },
  { nome: "S", dx: 1, dy: 1, tela: 90 }, { nome: "SW", dx: 0, dy: 1, tela: 135 }, { nome: "W", dx: -1, dy: 1, tela: 180 }, { nome: "NW", dx: -1, dy: 0, tela: -135 },
];
/** direção da grade -> direção unitária na tela (mesma projeção do chão) */
export const naTela = (dx: number, dy: number) => { const x = dx - dy, y = (dx + dy) * ISO_K, n = Math.hypot(x, y) || 1; return { x: x / n, y: y / n }; };

/** Grau da zona: cor e nome mostrados abaixo do minimapa. */
export function grauDaZona(z: ZoneDef): { nome: string; cor: string; simbolo: string } {
  if (z.safe) return { nome: "Cidade segura", cor: "#6fe08a", simbolo: "🏰" };
  if (z.pvp) return { nome: "Arena PvP", cor: "#ff7a5a", simbolo: "⚔" };
  if (z.risco) { const r = RISCOS[z.risco]; return { nome: r.nome, cor: r.cor, simbolo: r.simbolo }; }
  return { nome: "Zona de caça", cor: "#d8c79a", simbolo: "🗺" };
}
/** nome do mapa mostrado ao lado do círculo do grau */
export const nomeMapa = (z: ZoneDef) => z.name.replace(/^Cidade de /, "");
/** Faixa de jogadores na sala (nunca o número exato). */
export function faixaJogadores(n: number): string {
  if (n <= 5) return "1~5";
  if (n <= 15) return "6~15";
  if (n <= 32) return "16~32";
  return "32+";
}

// ---------------------------------------------------------------- terreno (canvas de 1 px por tile, pintado uma vez por zona)
interface Terreno { img: HTMLCanvasElement; w: number; h: number }
const TERRENOS = new Map<number, Promise<Terreno | null>>();
let CORES_ATLAS: Promise<[number, number, number][]> | null = null;
const TENTA_ATLAS = "/assets/tiles/brasalume_ground_tiles.png";
/** cor média (só dos pixels opacos) de cada ladrilho do atlas: o minimapa mostra o chão real sem desenhar de novo */
function coresAtlas() {
  CORES_ATLAS ??= new Promise((resolve) => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
        const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im, 0, 0);
        const cols = Math.floor(im.width / 64), lin = Math.floor(im.height / 46), out: [number, number, number][] = [[0, 0, 0]];
        for (let i = 0; i < cols * lin; i++) {
          const d = g.getImageData((i % cols) * 64, Math.floor(i / cols) * 46, 64, 46).data;
          let r = 0, gg = 0, b = 0, n = 0;
          for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; }
          out.push(n ? [r / n, gg / n, b / n] : [60, 70, 60]);
        }
        resolve(out);
      } catch { resolve([[0, 0, 0]]); }
    };
    im.onerror = () => resolve([[0, 0, 0]]);
    im.src = TENTA_ATLAS;
  });
  return CORES_ATLAS;
}
const DECO_COR: Record<number, string> = { 1: "#2f6d36", 2: "#27583a", 3: "#4c8a46", 4: "#4f9340" };
const TOM: Record<string, [number, number, number]> = { azul: [1, 1, 1], amarela: [0.82, 0.76, 0.5], preta: [0.5, 0.4, 0.72] };
const COR_BASE: Record<string, string> = { ash: "#4a463f", frost: "#4b5a64", crypt: "#3a3550", town: "#4a5a3a" };

function terrenoDaZona(zona: number): Promise<Terreno | null> {
  let p = TERRENOS.get(zona);
  if (!p) {
    p = (async () => {
      const z = ZONES[zona];
      const arq = z?.map ?? (z?.theme === "town" ? "brasalume.tmj" : undefined);
      if (!z || !arq) return null;
      try {
        const m = await fetch(`/mapas/${arq}`).then((r) => (r.ok ? r.json() : null)) as { width: number; height: number; layers: { name: string; data?: number[] }[] } | null;
        if (!m?.width) return null;
        const cores = await coresAtlas();
        const cam = (n: string) => m.layers.find((l) => l.name === n)?.data ?? [];
        const chao = cam("chao"), col = cam("colisao"), deco = cam("decoracao"), alt = cam("altura");
        const c = document.createElement("canvas"); c.width = m.width; c.height = m.height;
        const g = c.getContext("2d")!;
        const im = g.createImageData(m.width, m.height);
        const tom = TOM[z.risco ?? "azul"] ?? TOM.azul;
        for (let i = 0; i < m.width * m.height; i++) {
          let [r, gg, b] = cores[chao[i] ?? 0] && chao[i] ? cores[chao[i]] : [40, 44, 40];
          const vazio = r + gg + b < 90; // abismo (Fenda do Eclipse): escuro e sem parede
          const agua = b > r + 18 && b > gg;
          const d = DECO_COR[deco[i] ?? 0];
          if (col[i] && !agua && !d && !vazio) { r = r * 0.2 + 0x6a * 0.8; gg = gg * 0.2 + 0x48 * 0.8; b = b * 0.2 + 0x30 * 0.8; } // paredes, casas e rochas
          else if (col[i] && agua) { r *= 0.7; gg *= 0.75; b = Math.min(255, b * 1.05); }
          if (d) { const n = parseInt(d.slice(1), 16); r = n >> 16; gg = (n >> 8) & 255; b = n & 255; }
          const alto = alt[i] ?? 0;
          if (alto) { // relevo: o alto fica mais claro; o barranco da frente, escuro; a quina de trás, clara
            const frente = alto - (alt[i + 1] ?? 0) > 12 || alto - (alt[i + m.width] ?? 0) > 12;
            const atras = alto - (alt[i - 1] ?? 0) > 12 || alto - (alt[i - m.width] ?? 0) > 12;
            const k = frente ? 0.45 : atras ? 1.6 : 1 + alto / 220;
            r *= k; gg *= k; b *= k;
          }
          const t = d ? tom.map((k) => (1 + k) / 2) : tom; // árvores só levam metade do tom da zona: continuam distintas do chão
          im.data[i * 4] = Math.min(255, r * t[0]); im.data[i * 4 + 1] = Math.min(255, gg * t[1]); im.data[i * 4 + 2] = Math.min(255, b * t[2]); im.data[i * 4 + 3] = 255;
        }
        g.putImageData(im, 0, 0);
        return { img: c, w: m.width, h: m.height };
      } catch { return null; }
    })();
    TERRENOS.set(zona, p);
  }
  return p;
}

// ---------------------------------------------------------------- desenho (usado pelo minimapa e pelo mapa da zona)
interface Vista { g: CanvasRenderingContext2D; W: number; H: number; cx: number; cy: number; s: number; px: number }
const proj = (v: Vista, tx: number, ty: number) => ({ x: v.W / 2 + (tx - v.cx - (ty - v.cy)) * v.s, y: v.H / 2 + (tx - v.cx + (ty - v.cy)) * v.s * ISO_K });

function pintarChao(v: Vista, z: ZoneDef, t: Terreno | null) {
  const { g } = v;
  const o = proj(v, 0, 0);
  if (t) {
    g.imageSmoothingEnabled = false;
    g.setTransform(v.s, v.s * ISO_K, -v.s, v.s * ISO_K, o.x, o.y);
    g.drawImage(t.img, -0.5, -0.5);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  g.beginPath();
  [[-0.5, -0.5], [z.w - 0.5, -0.5], [z.w - 0.5, z.h - 0.5], [-0.5, z.h - 0.5]].forEach(([tx, ty], i) => { const q = proj(v, tx, ty); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
  g.closePath();
  if (!t) { g.fillStyle = z.safe ? "#4a3f2c" : z.risco === "preta" ? "#241b36" : z.risco === "amarela" ? "#3d3a1f" : COR_BASE[z.theme] ?? "#2c3a33"; g.fill(); }
  g.strokeStyle = "#c9a45c"; g.lineWidth = v.px * 1.5; g.stroke();
}

const bola = (g: CanvasRenderingContext2D, q: { x: number; y: number }, r: number, cor: string, px: number) => { g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fillStyle = cor; g.fill(); g.lineWidth = px; g.strokeStyle = "#000"; g.stroke(); };

interface AlvoPortal { x: number; y: number; to: number }
/** saída do mapa: plaquinha pequena e discreta (poste + tábua) */
function plaquinha(g: CanvasRenderingContext2D, q: { x: number; y: number }, k: number, px: number) {
  const w = 7 * k, h = 4.5 * k;
  g.save(); g.lineWidth = 1.5 * px; g.strokeStyle = "#000";
  g.fillStyle = "#6b4a2b"; g.fillRect(q.x - 1 * k, q.y - h, 2 * k, h + 3 * k); g.strokeRect(q.x - 1 * k, q.y - h, 2 * k, h + 3 * k);
  g.fillStyle = "#cfa86a"; g.beginPath(); g.moveTo(q.x - w, q.y - h * 2); g.lineTo(q.x + w * 0.7, q.y - h * 2); g.lineTo(q.x + w, q.y - h * 1.5); g.lineTo(q.x + w * 0.7, q.y - h); g.lineTo(q.x - w, q.y - h); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function pintarMarcas(v: Vista, z: ZoneDef, eu: EuMapa, pontos: PontoMapa[], opt: { prender?: number; rotulos?: boolean; escala: number }): AlvoPortal[] {
  const { g, px } = v, k = opt.escala;
  const cx = v.W / 2, cy = v.H / 2;
  const prende = (q: { x: number; y: number }) => {
    if (!opt.prender) return q;
    const dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy);
    return d <= opt.prender ? q : { x: cx + (dx / d) * opt.prender, y: cy + (dy / d) * opt.prender };
  };
  const texto = (t: string, q: { x: number; y: number }, cor = "#f1e6c4") => {
    g.font = `700 ${12 * px}px Georgia,serif`; g.textAlign = "center"; g.textBaseline = "bottom"; g.lineJoin = "round"; g.lineWidth = 4 * px; g.strokeStyle = "#000"; g.fillStyle = cor;
    g.strokeText(t, q.x, q.y); g.fillText(t, q.x, q.y);
  };
  const alvos: AlvoPortal[] = [];
  for (const o of z.portals) { // na janela pequena, portais fora do alcance ficam presos na borda: dão a direção
    const q = prende(proj(v, o.x, o.y));
    plaquinha(g, q, k, px);
    alvos.push({ x: q.x, y: q.y, to: o.to }); // o nome do destino só aparece no passar do mouse / segurar (mapa grande)
  }
  if (z.vault) {
    const q = proj(v, z.vault.x, z.vault.y);
    if (!opt.prender || Math.hypot(q.x - cx, q.y - cy) < opt.prender) {
      g.fillStyle = "#ffd45e"; g.fillRect(q.x - 5 * k, q.y - 4 * k, 10 * k, 8 * k); g.lineWidth = 2 * px; g.strokeStyle = "#000"; g.strokeRect(q.x - 5 * k, q.y - 4 * k, 10 * k, 8 * k);
      if (opt.rotulos) texto("Baú", { x: q.x, y: q.y - 7 * k }, "#ffe29a");
    }
  }
  for (const o of pontos) {
    if (o.tipo === "missao") { // "!" dourado; fora do alcance fica preso na borda e dá a direção
      const q = prende(proj(v, o.x, o.y));
      g.font = `900 ${26 * k}px Georgia,serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.lineWidth = 6 * k; g.strokeStyle = "#000"; g.strokeText("!", q.x, q.y); g.fillStyle = "#ffd21f"; g.fillText("!", q.x, q.y);
      continue;
    }
    const q = o.tipo === "grupo" ? prende(proj(v, o.x, o.y)) : proj(v, o.x, o.y);
    bola(g, q, 5 * k, o.tipo === "grupo" ? "#4aa8ff" : o.tipo === "hostil" ? "#ff5a4a" : "#e6eef9", 2 * px);
  }
  // o jogador: seta apontando para onde ele olha
  const q = proj(v, eu.x, eu.y), d = naTela(Math.cos(eu.face), Math.sin(eu.face));
  const L = 11 * k, ang = Math.atan2(d.y, d.x);
  g.save(); g.translate(q.x, q.y); g.rotate(ang);
  g.beginPath(); g.moveTo(L, 0); g.lineTo(-L * 0.7, L * 0.7); g.lineTo(-L * 0.3, 0); g.lineTo(-L * 0.7, -L * 0.7); g.closePath();
  g.fillStyle = "#6fe08a"; g.fill(); g.lineWidth = 2 * px; g.strokeStyle = "#000"; g.lineJoin = "round"; g.stroke(); g.restore();
  if (opt.rotulos) texto("Você", { x: q.x, y: q.y - 13 * k }, "#b8ffc9");
  return alvos;
}

function pintarRosa(g: CanvasRenderingContext2D, C: number, raio: number, tam: number, px: number) {
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  for (const r of ROSA) {
    const a = (r.tela * Math.PI) / 180, cardeal = r.nome.length === 1;
    g.font = `800 ${(cardeal ? 1 : 0.68) * tam}px Georgia,serif`;
    g.lineWidth = 6 * px; g.strokeStyle = "#000"; g.fillStyle = r.nome === "N" ? "#ff8a6a" : cardeal ? "#ffe29a" : "#cdbd94";
    const x = C + Math.cos(a) * raio, y = C + Math.sin(a) * raio;
    g.strokeText(r.nome, x, y); g.fillText(r.nome, x, y);
  }
}

// ---------------------------------------------------------------- interface
/** Regiões do mapa-múndi na imagem (assets/ui/mapa_mundi.webp, 1536 x 1024). `zona` = id no jogo; sem `zona` = futura. */
const REGIOES: { nome: string; zona?: number; x: number; y: number; w: number; h: number }[] = [
  { nome: "Brasalume — cidade segura", zona: 4, x: 30, y: 130, w: 340, h: 185 },
  { nome: "1 · Orla de Cinzas · Nv. 1–7", zona: 6, x: 390, y: 95, w: 335, h: 220 },
  { nome: "2 · Bosque Retorcido · Nv. 8–15", zona: 7, x: 750, y: 70, w: 335, h: 245 },
  { nome: "3 · Fenda do Eclipse · Nv. 16–25", zona: 8, x: 1110, y: 70, w: 340, h: 255 },
  { nome: "4 · Charcos de Véu", x: 150, y: 385, w: 470, h: 180 },
  { nome: "5 · Serras de Ferro", x: 630, y: 345, w: 390, h: 220 },
  { nome: "6 · Vale das Lanternas", x: 1035, y: 370, w: 410, h: 200 },
  { nome: "7 · Costa dos Naufrágios", x: 140, y: 590, w: 435, h: 205 },
  { nome: "8 · Torres do Crepúsculo", x: 590, y: 590, w: 400, h: 205 },
  { nome: "9 · Trono das Brumas", x: 1005, y: 585, w: 440, h: 210 },
];

const CSS = `
.mm-i{opacity:.55}.mm{position:fixed;z-index:15;right:max(14px,env(safe-area-inset-right));top:max(calc(max(14px,env(safe-area-inset-top)) + 128px),calc(var(--st-fim,0px) + 6px));width:156px;font-family:"Cinzel",Georgia,serif}
.mm-w{position:relative}
.mm-c{display:block;width:100%;padding:0;border:0;background:none;cursor:pointer}
.mm-c canvas{display:block;width:100%;aspect-ratio:1;border-radius:50%}
.mm-c:focus-visible canvas{outline:2px solid #ffd08a}
.mm-olho{position:absolute;left:-44px;top:0;width:44px;height:44px;padding:0;border:0;background:none;color:#f1e6c4;cursor:pointer;display:flex;align-items:center;justify-content:center}
.mm-olho svg{width:30px;height:30px;padding:4px;box-sizing:border-box;border-radius:50%;border:1px solid #8a6a45;background:rgba(30,22,16,.85)}
.mm.oculto .mm-olho{left:auto;right:0}
.mm.oculto :is(.mm-c,.mm-zb,.mm-i){display:none}
.mm-zb{position:absolute;left:-34px;width:24px;height:24px;padding:0;border-radius:50%;border:1px solid #8a6a45;background:rgba(30,22,16,.85);color:#f1e6c4;font:700 16px/20px Georgia,serif;cursor:pointer}
.mm-zb.mais{top:48px}.mm-zb.menos{top:76px}
.mm-zb:disabled{opacity:.35;cursor:default}
.mm-i{margin-top:2px;text-align:center;font-size:11px;line-height:1.3;color:#f1e6c4;text-shadow:0 1px 2px #000,0 0 5px #000;pointer-events:none}
.mm-g{font-weight:700;white-space:nowrap}
@media (orientation:portrait) and (max-width:700px){.mm{width:96px;right:34px;top:max(calc(max(8px,env(safe-area-inset-top)) + 132px),calc(var(--st-fim,0px) + 6px))}.mm-i{font-size:8px}}
@media (orientation:landscape) and (max-height:520px){body.mob .mm{width:92px;right:calc(max(14px,env(safe-area-inset-right)) + 66px);top:max(6px,env(safe-area-inset-top))}body.mob .mm-i{font-size:8px;line-height:1.1;margin-top:0}}
.mw,.mz{position:fixed;inset:0;z-index:62;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px;box-sizing:border-box;background:rgba(6,4,10,.86);font-family:"Cinzel",Georgia,serif;color:#f1e6c4}
.mw.open,.mz.open{display:flex}
.mw-top{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;width:min(1100px,100%);font-size:13px}
.mw-top>span{flex:1 1 180px}
.mw-x{flex:none;padding:7px 12px;background:#3a2b20;color:inherit;border:1px solid #8a6a45;border-radius:6px;cursor:pointer;font:inherit}
.mz-q{position:relative;flex:1;min-height:0;width:min(1100px,100%);border:2px solid #8a6a45;border-radius:8px;overflow:hidden;background:#0a0d12}
.mz-dica{position:absolute;transform:translate(-50%,calc(-100% - 22px));padding:5px 9px;border-radius:6px;background:rgba(20,14,10,.92);border:1px solid #8a6a45;color:#f1e6c4;font:12px/1.35 Georgia,serif;white-space:nowrap;pointer-events:none;display:flex;flex-direction:column;align-items:center;z-index:2}
.mz-dica[hidden]{display:none}
.mz-q canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
.mz-leg{width:min(1100px,100%);font-size:11px;color:#cdbd94}
.mw-rol{max-width:100%;max-height:calc(100dvh - 76px);overflow:auto;border:2px solid #8a6a45;border-radius:8px}
.mw-img{position:relative;width:min(1100px,calc(100vw - 24px),calc((100dvh - 80px) * 1.5));aspect-ratio:3/2}
@media (max-width:700px){.mw-img{width:max(760px,calc((100dvh - 90px) * .9))}}
.mw-img img{display:block;width:100%;height:100%}
.mw-reg{position:absolute;box-sizing:border-box;border-radius:12px}
.mw-reg.trancada{background:rgba(12,10,14,.58);backdrop-filter:grayscale(1);display:flex;align-items:flex-start;justify-content:center}
.mw-reg.trancada span{margin-top:6%;padding:3px 9px;border-radius:12px;background:rgba(0,0,0,.8);border:1px solid #8a6a45;font-size:clamp(9px,1.1vw,12px)}
.mw-reg.aqui{border:3px solid #ffd45e;box-shadow:0 0 18px #ffb020,inset 0 0 18px rgba(255,190,60,.5)}
.mw-reg.aqui span{position:absolute;left:50%;top:4px;transform:translateX(-50%);white-space:nowrap;padding:3px 9px;border-radius:12px;background:#4a2a08;border:1px solid #ffd45e;font-size:clamp(9px,1.1vw,12px)}
`;

const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, txt?: string) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const botaoTxt = (txt: string, cls = "mw-x", titulo?: string) => { const b = mk("button", cls, txt); b.type = "button"; if (titulo) { b.title = titulo; b.setAttribute("aria-label", titulo); } return b; };

export function mountMinimapa(digitando: () => boolean): Minimapa {
  const style = mk("style");
  style.textContent = CSS;
  document.head.append(style);

  // ---- minimapa pequeno
  const raiz = mk("div", "mm");
  const env = mk("div", "mm-w");
  const botao = mk("button", "mm-c");
  botao.type = "button";
  botao.setAttribute("aria-label", "Minimapa: abrir o mapa da zona (N)");
  botao.title = "Mapa da zona (N)";
  const canvas = mk("canvas");
  canvas.width = canvas.height = 312;
  botao.append(canvas);
  const mais = botaoTxt("+", "mm-zb mais", "Aproximar o minimapa"), menos = botaoTxt("−", "mm-zb menos", "Afastar o minimapa");
  const olho = botaoTxt("", "mm-olho");
  env.append(botao, mais, menos, olho);
  const info = mk("div", "mm-i");
  const infoGrau = mk("div", "mm-g"), infoJog = mk("div");
  info.append(infoGrau, infoJog);
  raiz.append(env, info);
  // olhinho: esconde/mostra o minimapa; o botão continua na tela e a escolha fica salva
  const mostrarOculto = (oculto: boolean) => {
    raiz.classList.toggle("oculto", oculto);
    olho.innerHTML = OLHO + (oculto ? '<path d="M4 4l16 16"/></svg>' : "</svg>");
    olho.title = oculto ? "Mostrar o minimapa" : "Esconder o minimapa";
    olho.setAttribute("aria-label", olho.title);
  };
  let oculto = false;
  try { oculto = localStorage.getItem(OCULTO_CHAVE) === "1"; } catch { /* ignore */ }
  mostrarOculto(oculto);
  olho.addEventListener("click", () => {
    olho.blur();
    oculto = !oculto;
    try { localStorage.setItem(OCULTO_CHAVE, oculto ? "1" : "0"); } catch { /* ignore */ }
    mostrarOculto(oculto);
  });

  // ---- mapa da zona (grande)
  const zonaEl = mk("div", "mz");
  zonaEl.setAttribute("role", "dialog");
  const zTopo = mk("div", "mw-top");
  const zTit = mk("span");
  const zMais = botaoTxt("+", "mw-x", "Aproximar"), zMenos = botaoTxt("−", "mw-x", "Afastar"), zEu = botaoTxt("⌖ Eu", "mw-x", "Centralizar em você");
  const zMundo = botaoTxt("🌍 Mapa-múndi"), zFechar = botaoTxt("Fechar");
  zTopo.append(zTit, zMais, zMenos, zEu, zMundo, zFechar);
  const zQuadro = mk("div", "mz-q");
  const zCanvas = mk("canvas");
  zQuadro.append(zCanvas);
  const zLeg = mk("div", "mz-leg", "plaquinha = saída (passe o mouse ou segure) · ▮ baú · seta verde = você · ! = missão · azul = grupo · vermelho = PvP ligado · arraste para mover, role para aproximar");
  const zDica = mk("div", "mz-dica");
  zDica.hidden = true;
  zQuadro.append(zDica);
  zonaEl.append(zTopo, zQuadro, zLeg);
  let alvosZona: AlvoPortal[] = [];

  // ---- mapa-múndi
  const mundo = mk("div", "mw");
  mundo.setAttribute("role", "dialog");
  mundo.setAttribute("aria-label", "Mapa-múndi");
  const topo = mk("div", "mw-top");
  const onde = mk("span");
  const mVoltar = botaoTxt("Mapa da zona"), x = botaoTxt("Fechar");
  topo.append(onde, mVoltar, x);
  const rolagem = mk("div", "mw-rol");
  const quadro = mk("div", "mw-img");
  const img = mk("img");
  img.alt = "Mundo de FrixeP: Brasalume e as regiões 1 a 9";
  quadro.append(img);
  const caixas = REGIOES.map((r) => {
    const d = mk("div", "mw-reg" + (r.zona === undefined ? " trancada" : ""));
    d.style.cssText = `left:${(r.x / 1536) * 100}%;top:${(r.y / 1024) * 100}%;width:${(r.w / 1536) * 100}%;height:${(r.h / 1024) * 100}%`;
    d.title = r.zona === undefined ? `${r.nome}: região futura, ainda bloqueada` : r.nome;
    const s = mk("span");
    if (r.zona === undefined) s.textContent = "🔒 Em breve"; else s.hidden = true;
    d.append(s);
    quadro.append(d);
    return { r, d, s };
  });
  rolagem.append(quadro);
  mundo.append(topo, rolagem);
  document.body.append(raiz, zonaEl, mundo);

  // ---- estado
  let zonaAtual = 0, euAtual: EuMapa = { x: 0, y: 0, face: 0 }, pontosAtuais: PontoMapa[] = [], terr: Terreno | null = null, terrZona = -1, grauTxt = "", jogTxt = "";
  let nivel = lerZoom();
  const g = canvas.getContext("2d")!;
  const gz = zCanvas.getContext("2d")!;
  // mapa da zona: zoom relativo ao "encaixe" e centro em tiles
  let zm = 1, zcx = 0, zcy = 0;

  const fecharMundo = () => mundo.classList.remove("open");
  const fecharZona = () => zonaEl.classList.remove("open");
  const abrirMundo = () => {
    fecharZona();
    img.src ||= "/assets/ui/mapa_mundi.webp"; // só baixa quando alguém abre
    const z: ZoneDef | undefined = ZONES[zonaAtual];
    const aqui = caixas.find((c) => c.r.zona === zonaAtual);
    onde.textContent = aqui ? `Você está em ${z?.name}` : `Você está em ${z?.name ?? "?"} (fora deste mapa)`;
    for (const c of caixas) {
      if (c.r.zona === undefined) continue;
      c.d.classList.toggle("aqui", c === aqui);
      c.s.hidden = c !== aqui;
      c.s.textContent = "📍 Você está aqui";
    }
    mundo.classList.add("open");
    aqui?.d.scrollIntoView({ block: "nearest", inline: "center" });
  };

  const encaixe = (W: number, H: number, z: ZoneDef) => Math.min(W / (z.w + z.h), H / ((z.w + z.h) * ISO_K)) * 0.94;
  const redesenharZona = () => {
    const z = ZONES[zonaAtual];
    if (!z || !zonaEl.classList.contains("open")) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), r = zQuadro.getBoundingClientRect();
    const W = Math.max(50, Math.round(r.width * dpr)), H = Math.max(50, Math.round(r.height * dpr));
    if (zCanvas.width !== W || zCanvas.height !== H) { zCanvas.width = W; zCanvas.height = H; }
    const v: Vista = { g: gz, W, H, cx: zcx, cy: zcy, s: encaixe(W, H, z) * zm, px: dpr };
    gz.fillStyle = "#0a0d12"; gz.fillRect(0, 0, W, H);
    pintarChao(v, z, terr);
    alvosZona = pintarMarcas(v, z, euAtual, pontosAtuais, { rotulos: true, escala: dpr * 1.1 });
    // rosa fixa no canto: N sempre em cima
    const raio = 34 * dpr;
    gz.fillStyle = "rgba(10,13,18,.7)"; gz.beginPath(); gz.arc(raio + 14 * dpr, raio + 14 * dpr, raio + 4 * dpr, 0, Math.PI * 2); gz.fill();
    pintarRosa(gz, raio + 14 * dpr, raio - 8 * dpr, 13 * dpr, dpr * 0.6);
  };
  const centrarEmMim = () => { zcx = euAtual.x; zcy = euAtual.y; };
  const abrirZona = () => {
    fecharMundo();
    const z = ZONES[zonaAtual];
    if (!z) return;
    const gr = grauDaZona(z);
    zTit.textContent = `${gr.simbolo} ${nomeMapa(z)}`;
    zTit.style.color = gr.cor;
    zm = 1; zcx = z.w / 2; zcy = z.h / 2;
    zonaEl.classList.add("open");
    redesenharZona();
  };
  const zoomZona = (f: number) => { zm = Math.min(12, Math.max(0.6, zm * f)); redesenharZona(); };
  zMais.addEventListener("click", () => zoomZona(1.5));
  zMenos.addEventListener("click", () => zoomZona(1 / 1.5));
  zEu.addEventListener("click", () => { centrarEmMim(); if (zm < 3) zm = 3; redesenharZona(); });
  zMundo.addEventListener("click", abrirMundo);
  zFechar.addEventListener("click", fecharZona);
  zonaEl.addEventListener("pointerdown", (e) => { if (e.target === zonaEl) fecharZona(); });
  zCanvas.addEventListener("wheel", (e) => { e.preventDefault(); e.stopPropagation(); zoomZona(e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  let arrasto: { x: number; y: number } | null = null;
  /** saída sob o ponteiro (em pixels de tela) e a dica com nome e grau do destino */
  const saidaEm = (e: PointerEvent) => {
    const r = zCanvas.getBoundingClientRect(), dpr = zCanvas.width / Math.max(1, r.width);
    const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr, lim = (e.pointerType === "touch" ? 22 : 12) * dpr;
    let melhor: AlvoPortal | null = null, d0 = lim;
    for (const a of alvosZona) { const d = Math.hypot(a.x - x, a.y - 7 * dpr - y); /* a plaquinha fica acima do ponto */ if (d < d0) { d0 = d; melhor = a; } }
    return melhor ? { a: melhor, x: melhor.x / dpr, y: melhor.y / dpr } : null;
  };
  const mostrarDica = (h: { a: AlvoPortal; x: number; y: number } | null) => {
    const dz = h ? ZONES[h.a.to] : null;
    if (!h || !dz) { zDica.hidden = true; return; }
    const gr = grauDaZona(dz);
    zDica.innerHTML = "";
    zDica.append(mk("b", "", `Saída: ${nomeMapa(dz)}`), mk("span", "", `${gr.simbolo} ${gr.nome}`));
    (zDica.lastChild as HTMLElement).style.color = gr.cor;
    zDica.style.left = `${h.x}px`; zDica.style.top = `${h.y}px`;
    zDica.hidden = false;
  };
  let segurarT = 0;
  zCanvas.addEventListener("pointerdown", (e) => {
    arrasto = { x: e.clientX, y: e.clientY }; zCanvas.setPointerCapture(e.pointerId); zCanvas.style.cursor = "grabbing";
    clearTimeout(segurarT); zDica.hidden = true;
    if (e.pointerType !== "mouse") { const h = saidaEm(e); if (h) segurarT = window.setTimeout(() => mostrarDica(h), 900); } // segurar ~1 s (toque)
  });
  zCanvas.addEventListener("pointerup", (e) => { arrasto = null; zCanvas.style.cursor = "grab"; clearTimeout(segurarT); if (e.pointerType !== "mouse") window.setTimeout(() => { zDica.hidden = true; }, 1800); });
  zCanvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") zDica.hidden = true; });
  zCanvas.addEventListener("pointermove", (e) => {
    const z = ZONES[zonaAtual];
    if (!arrasto && e.pointerType === "mouse") { mostrarDica(saidaEm(e)); return; }
    if (arrasto && Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) > 4) clearTimeout(segurarT);
    if (!arrasto || !z) return;
    const dpr = zCanvas.width / Math.max(1, zCanvas.getBoundingClientRect().width), s = encaixe(zCanvas.width, zCanvas.height, z) * zm;
    const dX = (e.clientX - arrasto.x) * dpr, dY = (e.clientY - arrasto.y) * dpr;
    arrasto = { x: e.clientX, y: e.clientY };
    // desfaz a projeção: arrastar o mapa para a direita move o centro para trás
    zcx -= (dX / s + dY / (s * ISO_K)) / 2; zcy -= (dY / (s * ISO_K) - dX / s) / 2;
    redesenharZona();
  });
  window.addEventListener("resize", redesenharZona);

  botao.addEventListener("click", () => { botao.blur(); abrirZona(); });
  const ajustarZoom = (n: number) => { nivel = Math.min(NIVEIS_ZOOM.length - 1, Math.max(0, n)); gravarZoom(nivel); mais.disabled = nivel === 0; menos.disabled = nivel === NIVEIS_ZOOM.length - 1; desenharPequeno(); };
  mais.addEventListener("click", () => ajustarZoom(nivel - 1));
  menos.addEventListener("click", () => ajustarZoom(nivel + 1));
  env.addEventListener("wheel", (e) => { e.preventDefault(); e.stopPropagation(); ajustarZoom(nivel + (e.deltaY < 0 ? -1 : 1)); }, { passive: false });
  x.addEventListener("click", fecharMundo);
  mVoltar.addEventListener("click", abrirZona);
  mundo.addEventListener("pointerdown", (e) => { if (e.target === mundo) fecharMundo(); });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") { if (mundo.classList.contains("open") || zonaEl.classList.contains("open")) { e.preventDefault(); fecharMundo(); fecharZona(); } return; } // preventDefault: o menu ☰ não abre junto
    if ((e.code !== "KeyN" && e.code !== "KeyM") || e.repeat || e.ctrlKey || e.metaKey || e.altKey || digitando()) return;
    if (e.code === "KeyM") { if (mundo.classList.contains("open")) fecharMundo(); else abrirMundo(); } // M: mapa-múndi
    else if (zonaEl.classList.contains("open")) fecharZona(); else abrirZona(); // N: mapa da zona (minimapa ampliado)
  });

  function desenharPequeno() {
    const z = ZONES[zonaAtual];
    if (!z) return;
    const S = canvas.width, C = S / 2, R = C - 34, raio = NIVEIS_ZOOM[nivel];
    const v: Vista = { g, W: S, H: S, cx: euAtual.x, cy: euAtual.y, s: R / (raio * Math.SQRT2), px: 1 };
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath(); g.arc(C, C, C - 3, 0, Math.PI * 2); g.fillStyle = "#0a0d12"; g.fill(); g.clip();
    pintarChao(v, z, terr);
    pintarMarcas(v, z, euAtual, pontosAtuais, { prender: R - 4, escala: 1 });
    g.restore();
    g.beginPath(); g.arc(C, C, C - 3, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = "#c9a45c"; g.stroke();
    pintarRosa(g, C, C - 22, 28, 1);
  }
  ajustarZoom(nivel);

  return {
    atualizar(zona, eu, pontos, jogadores) {
      const z = ZONES[zona];
      if (!z) return;
      if (zona !== zonaAtual) { zonaAtual = zona; if (zonaEl.classList.contains("open")) abrirZona(); }
      euAtual = eu; pontosAtuais = pontos;
      if (terrZona !== zona) { // o chão chega depois: redesenha quando carregar
        terrZona = zona; terr = null;
        void terrenoDaZona(zona).then((t) => { if (terrZona === zona) { terr = t; desenharPequeno(); redesenharZona(); } });
      }
      const gr = grauDaZona(z), gt = `${gr.simbolo} ${nomeMapa(z)}`, jt = `👥 ${faixaJogadores(jogadores)}`;
      if (gt !== grauTxt) { grauTxt = gt; infoGrau.textContent = gt; infoGrau.style.color = gr.cor; }
      if (jt !== jogTxt) { jogTxt = jt; infoJog.textContent = jt; infoJog.title = "Jogadores nesta zona (faixa)"; }
      desenharPequeno();
      redesenharZona();
    },
    abrirMundo, fecharMundo, abrirZona, fecharZona,
    mundoAberto: () => mundo.classList.contains("open"),
    zonaAberta: () => zonaEl.classList.contains("open"),
  };
}
