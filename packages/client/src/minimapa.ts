import { ZONES, type ZoneDef } from "@frixep/shared";
import { ISO_K } from "./iso";

/**
 * Minimapa e mapa-múndi. O minimapa usa a MESMA projeção da câmera (iso.ts), então o que está acima na tela está acima nele.
 * Convenção da grade (a mesma dos textos do jogo, "portal norte" = y pequeno): N = -y, S = +y, L/E = +x, O = -x.
 * Na tela isso põe o N para cima e à direita, e o NO exatamente para cima. Tudo só DOM e canvas; nada vem do servidor além do estado da sala.
 */
export interface PontoMapa { x: number; y: number; tipo: "grupo" | "hostil" | "outro" | "chefe" }
export interface Minimapa { atualizar(zona: number, eu: { x: number; y: number }, pontos: PontoMapa[]): void; abrirMundo(): void; fecharMundo(): void; mundoAberto(): boolean }

const RAIO = 34; // tiles visíveis do centro à borda
export const ROSA: readonly [string, number, number][] = [
  ["N", 0, -1], ["NE", 1, -1], ["E", 1, 0], ["SE", 1, 1], ["S", 0, 1], ["SO", -1, 1], ["O", -1, 0], ["NO", -1, -1],
];
/** direção da grade -> direção unitária na tela (mesma projeção do chão) */
export const naTela = (dx: number, dy: number) => { const x = dx - dy, y = (dx + dy) * ISO_K, n = Math.hypot(x, y) || 1; return { x: x / n, y: y / n }; };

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
.mm{position:fixed;z-index:15;right:max(14px,env(safe-area-inset-right));top:calc(max(14px,env(safe-area-inset-top)) + 128px);width:156px;padding:0;border:0;background:none;cursor:pointer;font-family:"Cinzel",Georgia,serif}
.mm canvas{display:block;width:100%;aspect-ratio:1;border-radius:50%;filter:drop-shadow(0 4px 10px rgba(0,0,0,.6))}
.mm:focus-visible canvas{outline:2px solid #ffd08a}
@media (orientation:portrait) and (max-width:700px){.mm{width:96px;right:8px;top:calc(max(8px,env(safe-area-inset-top)) + 132px)}}
@media (orientation:landscape) and (max-height:520px){.mm{width:92px;right:auto;left:50%;transform:translateX(-50%);top:max(6px,env(safe-area-inset-top))}}
.mw{position:fixed;inset:0;z-index:62;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px;box-sizing:border-box;background:rgba(6,4,10,.86);font-family:"Cinzel",Georgia,serif;color:#f1e6c4}
.mw.open{display:flex}
.mw-top{display:flex;gap:12px;align-items:center;justify-content:space-between;width:min(1100px,100%);font-size:13px}
.mw-x{flex:none;padding:7px 14px;background:#3a2b20;color:inherit;border:1px solid #8a6a45;border-radius:6px;cursor:pointer;font:inherit}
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

export function mountMinimapa(digitando: () => boolean): Minimapa {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "mm";
  botao.setAttribute("aria-label", "Minimapa: abrir o mapa-múndi (N)");
  botao.title = "Mapa-múndi (N)";
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 312;
  botao.append(canvas);

  const mundo = document.createElement("div");
  mundo.className = "mw";
  mundo.setAttribute("role", "dialog");
  mundo.setAttribute("aria-label", "Mapa-múndi");
  const topo = document.createElement("div");
  topo.className = "mw-top";
  const onde = document.createElement("span");
  const x = document.createElement("button");
  x.type = "button"; x.className = "mw-x"; x.textContent = "Fechar";
  topo.append(onde, x);
  const rolagem = document.createElement("div");
  rolagem.className = "mw-rol";
  const quadro = document.createElement("div");
  quadro.className = "mw-img";
  const img = document.createElement("img");
  img.alt = "Mundo de FrixeP: Brasalume e as regiões 1 a 9";
  quadro.append(img);
  const caixas = REGIOES.map((r) => {
    const d = document.createElement("div");
    d.className = "mw-reg" + (r.zona === undefined ? " trancada" : "");
    d.style.cssText = `left:${(r.x / 1536) * 100}%;top:${(r.y / 1024) * 100}%;width:${(r.w / 1536) * 100}%;height:${(r.h / 1024) * 100}%`;
    d.title = r.zona === undefined ? `${r.nome}: região futura, ainda bloqueada` : r.nome;
    const s = document.createElement("span");
    if (r.zona === undefined) s.textContent = "🔒 Em breve"; else s.hidden = true;
    d.append(s);
    quadro.append(d);
    return { r, d, s };
  });
  rolagem.append(quadro);
  mundo.append(topo, rolagem);
  document.body.append(botao, mundo);

  let zonaAtual = 0;
  const fecharMundo = () => mundo.classList.remove("open");
  const abrirMundo = () => {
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
  botao.addEventListener("click", () => { botao.blur(); abrirMundo(); });
  x.addEventListener("click", fecharMundo);
  mundo.addEventListener("pointerdown", (e) => { if (e.target === mundo) fecharMundo(); });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") { if (mundo.classList.contains("open")) { e.preventDefault(); fecharMundo(); } return; } // preventDefault: o menu ☰ não abre junto
    if (e.code !== "KeyN" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || digitando()) return;
    if (mundo.classList.contains("open")) fecharMundo(); else abrirMundo();
  });

  const g = canvas.getContext("2d")!;
  const S = canvas.width, C = S / 2, R = C - 34, escala = R / (RAIO * Math.SQRT2);
  return {
    atualizar(zona, eu, pontos) {
      zonaAtual = zona;
      const z = ZONES[zona];
      if (!z) return;
      const p = (tx: number, ty: number) => ({ x: C + (tx - eu.x - (ty - eu.y)) * escala, y: C + (tx - eu.x + (ty - eu.y)) * escala * ISO_K });
      g.clearRect(0, 0, S, S);
      g.save();
      g.beginPath(); g.arc(C, C, C - 3, 0, Math.PI * 2); g.fillStyle = "#0a0d12"; g.fill(); g.clip();
      // chão da zona (o losango do mapa)
      g.beginPath();
      [[0, 0], [z.w, 0], [z.w, z.h], [0, z.h]].forEach(([tx, ty], i) => { const q = p(tx, ty); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
      g.closePath();
      g.fillStyle = z.safe ? "#4a3f2c" : z.risco === "preta" ? "#241b36" : z.risco === "amarela" ? "#3d3a1f" : "#2c3a33";
      g.fill(); g.strokeStyle = "#c9a45c"; g.lineWidth = 3; g.stroke();
      const dentro = (q: { x: number; y: number }, r: number) => { const dx = q.x - C, dy = q.y - C, d = Math.hypot(dx, dy); return d <= r ? q : { x: C + (dx / d) * r, y: C + (dy / d) * r }; };
      const bola = (q: { x: number; y: number }, r: number, cor: string) => { g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.strokeStyle = "#000"; g.stroke(); };
      for (const o of z.portals) { // portais fora do alcance ficam presos na borda: dão a direção
        const q = dentro(p(o.x, o.y), R - 4);
        g.save(); g.translate(q.x, q.y); g.rotate(Math.PI / 4); g.fillStyle = "#6fe0ff"; g.fillRect(-6, -6, 12, 12); g.lineWidth = 2; g.strokeStyle = "#000"; g.strokeRect(-6, -6, 12, 12); g.restore();
      }
      for (const o of pontos) {
        const q = o.tipo === "grupo" ? dentro(p(o.x, o.y), R - 4) : p(o.x, o.y);
        bola(q, o.tipo === "chefe" ? 8 : 5, o.tipo === "grupo" ? "#4aa8ff" : o.tipo === "hostil" ? "#ff5a4a" : o.tipo === "chefe" ? "#c86bff" : "#e6eef9");
      }
      bola({ x: C, y: C }, 6, "#6fe08a");
      g.restore();
      g.beginPath(); g.arc(C, C, C - 3, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = "#c9a45c"; g.stroke();
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      for (const [nome, dx, dy] of ROSA) {
        const d = naTela(dx, dy), cardeal = nome.length === 1;
        g.font = `800 ${cardeal ? 28 : 19}px Georgia,serif`;
        g.lineWidth = 6; g.strokeStyle = "#000"; g.fillStyle = nome === "N" ? "#ff8a6a" : cardeal ? "#ffe29a" : "#cdbd94";
        g.strokeText(nome, C + d.x * (C - 22), C + d.y * (C - 22)); g.fillText(nome, C + d.x * (C - 22), C + d.y * (C - 22));
      }
    },
    abrirMundo, fecharMundo,
    mundoAberto: () => mundo.classList.contains("open"),
  };
}
