// ÁRVORE DO DESTINO · tela. DOM + SVG leve; toda a lógica de dados está em modelo.ts / combate.ts (puros).
// Layout radial com zoom (roda do mouse / pinça) e arrastar; centro = personagem; ramos em volta.
// Visual limpo (estilo Albion): escudos com contador, raízes cinza (bloqueado) ou douradas (em evolução); clicar num nó abre
// um tooltip curto (nome, nível, próximo marco). Tecla K ou o botão
// "Destino" do menu abrem; Esc fecha. O cliente só mostra: o servidor decide XP, nível e a escolha de skills.
import type { ProficienciaEvent, ProfissoesEvent } from "@frixep/shared";
import { isTypingTarget } from "./../keys";
import {
  montarArvore, filtrarNos, visiveis, zoomEm, limitarVista, centrarEm, escalaInicial, progressoNo, normalizar, RAIO_NO,
  type ContextoArvore, type NoDef, type Vista, type Pos, type RamoDef,
} from "./modelo";
import { RAMOS } from "./ramos";
import { ID_RESUMO, construirResumo, marcosNovos, proximoMarco } from "./resumo";

export interface ArvoreUi {
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  refresh(): void;
  onProficiencia(m: ProficienciaEvent): void;
  onProfissoes(m: ProfissoesEvent): void;
}
export interface ArvoreOpts {
  /** estado do personagem (sem a proficiência, que o módulo guarda); null enquanto não entrou */
  contexto(): Omit<ContextoArvore, "prof" | "profissoesXp"> | null;
  /** pede ao servidor o estado das proficiências (Msg.ProficienciaSync) */
  pedirSync(): void;
  /** o jogador clicou numa opção do painel (id opaco do NoDef.opcoes) */
  opcao(id: string): void;
}

const NS = "http://www.w3.org/2000/svg";
const ICONES: Record<string, string> = {
  arma: "M6 18l-2 2M8 16l-3-3M8 16L19 5V3h-2L6 14M13 11l3 3",
  espadas: "M4 4l9 9M20 4l-9 9M13 13l-3 3M11 13l3 3M5 19l3-3M19 19l-3-3",
  escudo: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z",
  elmo: "M5 15a7 7 0 0114 0v5H5zM9 15h6M12 8v4",
  peitoral: "M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3-2 2h-4z",
  botas: "M8 3h5v9l6 3v4H5v-5l3-1z",
  estrela: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  ofic: "M4 9c4-5 12-5 16 0M12 7v14M9 21h6",
  variacao: "M4 7h11l-3-3M20 17H9l3 3",
  martelo: "M14 4l6 6-3 3-6-6zM12 10L4 18l2 2 8-8",
  cadeado: "M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z",
  pessoa: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-5 4-8 8-8s8 3 8 8",
};
const CLASSE_NOME: Record<string, string> = { warrior: "Guerreiro", archer: "Arqueiro", cleric: "Clérigo", mage: "Mago" };
// cor de cada ramo em tons de tinta sobre o pergaminho (contraste com o bege)
const COR_RAMO: Record<string, string> = { combate: "#a3341c", profissoes: "#3d7a2c", talentos: "#2a5c9a", variacoes: "#6e3a8e", craft: "#9a6410" };
const corRamo = (id: string) => COR_RAMO[id] ?? "#6b4a26";
const ESTADO_TXT: Record<string, string> = { bloqueado: "Bloqueado", disponivel: "Disponível", progresso: "Em progresso", completo: "Completo" };
const quadrado = (r: number) => { const q = r * 0.9, k = r * 0.3; return `M${-q + k} ${-q}H${q - k}Q${q} ${-q} ${q} ${-q + k}V${q - k}Q${q} ${q} ${q - k} ${q}H${-q + k}Q${-q} ${q} ${-q} ${q - k}V${-q + k}Q${-q} ${-q} ${-q + k} ${-q}Z`; };
const escudo = (r: number) => `M0 ${-r * 1.1}L${r} ${-r * 0.6}L${r * 0.85} ${r * 0.3}L0 ${r * 1.15}L${-r * 0.85} ${r * 0.3}L${-r} ${-r * 0.6}Z`;

const CSS = `
.ad-back{position:fixed;inset:0;z-index:75;display:none;background:rgba(30,20,10,.88);align-items:stretch;justify-content:center}
.ad-back.open{display:flex}
.ad-card{position:relative;display:flex;flex-direction:column;width:100%;height:100%;max-width:1500px;background:#d8c496;box-shadow:inset 0 0 90px rgba(90,60,25,.45);border:3px solid #6b4a26;color:#3a2814;font-family:Georgia,serif;overflow:hidden}
.ad-head{position:absolute;z-index:3;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:8px 12px;background:linear-gradient(180deg,rgba(216,196,150,.95),rgba(216,196,150,0));pointer-events:none}
.ad-head>*{pointer-events:auto}
.ad-title{margin:0;font:700 13px/1 "Cinzel",Georgia,serif;letter-spacing:.14em;color:#4a2f14;white-space:nowrap;text-transform:uppercase}
.ad-busca{flex:0 1 190px;min-width:90px;min-height:34px;margin-left:auto;padding:4px 12px;border-radius:17px;background:#ead9ae;color:#3a2814;border:1px solid #8a6a38;font:400 13px Georgia,serif}
.ad-busca:focus{outline:none;border-color:#7a1f14}
.ad-bt{flex:none;min-width:38px;min-height:38px;padding:0 10px;border-radius:8px;cursor:pointer;background:#ead9ae;color:#4a2f14;border:1px solid #8a6a38;font:700 15px "Cinzel",Georgia,serif;touch-action:manipulation}
.ad-bt:hover,.ad-bt:focus-visible{border-color:#7a1f14;color:#7a1f14;outline:none}
.ad-bt.on{background:#6b4a26;color:#f1e3bd}
.ad-bt.ac{border-radius:8px;font-size:13px}
.ad-main{position:relative;flex:1;min-height:0}
.ad-tela{position:absolute;inset:0;overflow:hidden;cursor:grab}
.ad-tela.arr{cursor:grabbing}
.ad-svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;outline:none}
.ad-raiz .cx{fill:none;stroke:#5a4024;stroke-width:9;stroke-linecap:round;opacity:.55}
.ad-raiz .mi{fill:none;stroke:#b3a07a;stroke-width:5;stroke-linecap:round}
.ad-raiz .nu{fill:none;stroke:#8f7d58;stroke-width:2;stroke-linecap:round}
.ad-raiz.dp .mi{stroke:var(--rc,#a38a5a);opacity:.55}
.ad-raiz.dp .nu{stroke:#7d6a45}
.ad-raiz.on .mi{stroke:var(--rc,#8c1c13)}
.ad-raiz.on .nu{stroke:#e3a52b}
.ad-raiz.dim,.ad-no.dim{opacity:.2}
.ad-no{cursor:pointer;outline:none}
.ad-no .base{fill:#ead9ae;stroke:#6b4a26;stroke-width:3;stroke-linejoin:round}
.ad-no.disponivel .base,.ad-no.progresso .base{stroke:var(--rc,#8a6a38)}
.ad-no.progresso .ic,.ad-no.completo .ic{stroke:var(--rc,#3a2814)}
.ad-no.blq .base{fill:#c4b189;stroke:#9b8761}
.ad-no.completo .base{fill:#f0d58a;stroke:var(--rc,#8c1c13)}
.ad-no .ic{fill:none;stroke:#3a2814;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ad-no.blq .ic{stroke:#8f7d58}
.ad-no .tag{fill:#f1e3bd;stroke:#6b4a26;stroke-width:1}
.ad-no.blq .tag{stroke:#9b8761}
.ad-no .cnt{fill:#3a2814;font:700 10px Georgia,serif;text-anchor:middle;pointer-events:none}
.ad-no.blq .cnt{fill:#8f7d58}
.ad-no .eq{fill:none;stroke:#c8921f;stroke-width:3;stroke-linejoin:round}
.ad-no .sel{fill:none;stroke:#8c1c13;stroke-width:2;stroke-dasharray:5 4}
.ad-no:hover .base,.ad-no:focus-visible .base{stroke:#8c1c13}
.ad-no.ach .base{stroke:#7dff9a}
.ad-no .hit{fill:transparent;stroke:none}
.ad-no .selo{fill:#c8921f;stroke:#3a2814;stroke-width:2}
.ad-no .selo-t{fill:#2a1a08;font:700 11px Georgia,serif;text-anchor:middle;pointer-events:none}
.ad-no.subiu .base{animation:ad-sobe .9s ease-out 2}
@keyframes ad-sobe{0%{filter:drop-shadow(0 0 0 #c8921f)}40%{filter:drop-shadow(0 0 12px #c8921f)}100%{filter:drop-shadow(0 0 0 #c8921f)}}
.ad-centro{cursor:pointer;outline:none}
.ad-centro circle{fill:#f0d58a;stroke:#8c1c13;stroke-width:3}
.ad-centro .ic{fill:none;stroke:#3a2814;stroke-width:2;stroke-linecap:round}
.ad-centro text{fill:#3a2814;font:700 11px "Cinzel",Georgia,serif;text-anchor:middle;paint-order:stroke;stroke:#e6d3a3;stroke-width:3px}
.ad-centro:hover circle,.ad-centro:focus-visible circle{stroke:#c8921f}
.ad-tip{display:none;position:absolute;z-index:5;width:260px;padding:10px 12px 12px;border-radius:8px;background:#ecdcb0;border:2px solid #6b4a26;box-shadow:0 4px 12px rgba(40,25,10,.5);color:#3a2814}
.ad-card.det .ad-tip{display:block}
.ad-tip h3{margin:0 28px 4px 0;font:700 15px/1.2 "Cinzel",Georgia,serif;color:#4a2f14}
.ad-tip p{margin:3px 0;font:400 12px/1.35 Georgia,serif;color:#4d3920}
.ad-tip .lv{display:flex;justify-content:space-between;font:700 12px Georgia,serif;color:#3a2814}
.ad-tip .est{color:#7a6a4c;font-style:italic}
.ad-tip .ac{color:#8c1c13}
.ad-bar{height:5px;border-radius:3px;margin:4px 0;background:#c4b189;overflow:hidden}
.ad-bar>span{display:block;height:100%;background:var(--rc,#a8351f)}
.ad-fam{margin:4px 0;padding:6px 8px;border-radius:6px;background:rgba(107,74,38,.12);border-left:3px solid var(--rc,#6b4a26)}
.ad-tip .ad-fam .rg{font-weight:700;color:#3a2814}
.ad-tip .ad-fam .sm{font-size:11px;color:#7a6a4c}
.ad-tx{position:absolute;top:2px;right:2px;min-width:36px;min-height:36px;border:0;background:transparent;color:#4a2f14;font:700 18px Georgia,serif;cursor:pointer}
.ad-op{display:flex;flex-direction:column;gap:5px;margin-top:6px}
.ad-op button{min-height:38px;padding:4px 8px;border-radius:6px;cursor:pointer;text-align:left;background:#ead9ae;color:#3a2814;border:1px solid #8a6a38;font:700 12px "Cinzel",Georgia,serif;touch-action:manipulation}
.ad-op button[aria-pressed=true]{border-color:#8c1c13;background:#f0d58a}
.ad-op button:hover,.ad-op button:focus-visible{border-color:#8c1c13;outline:none}
.ad-op button:disabled{opacity:.5;cursor:default}
.ad-mot{font:italic 11px/1.3 Georgia,serif;color:#8c1c13}
.ad-dica{position:absolute;z-index:6;left:50%;bottom:14px;transform:translateX(-50%);width:min(380px,calc(100% - 24px));padding:8px 40px 8px 12px;border-radius:8px;background:#ecdcb0;border:2px solid #6b4a26;color:#3a2814;font:400 12px/1.4 Georgia,serif}
.ad-dica button{position:absolute;top:0;right:0;min-width:44px;min-height:44px;border:0;background:transparent;color:#4a2f14;font:700 18px Georgia,serif;cursor:pointer}
@media (prefers-reduced-motion:reduce){.ad-no.subiu .base{animation:none;filter:drop-shadow(0 0 8px #c8921f)}}
.ad-vazio{padding:20px;text-align:center;color:#7a6a4c;font:italic 13px Georgia,serif}
@media (max-width:820px){
  .ad-title{display:none}
  .ad-busca{margin-left:0;flex:1 1 60px;min-width:0}
  .ad-bt.zm{display:none}
  .ad-head{gap:6px;padding:6px 8px}
  .ad-bt{min-width:44px;min-height:44px}
  .ad-tip{left:8px!important;right:8px;top:auto!important;bottom:8px;width:auto!important;max-height:45%;overflow-y:auto}
}
`;

const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, cls = ""): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (cls) e.setAttribute("class", cls);
  return e;
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const iconeSvg = (chave: string, cls: string, escala: number): SVGPathElement => {
  const p = svgEl("path", { d: ICONES[chave] ?? ICONES.estrela, transform: `translate(${-12 * escala} ${-12 * escala}) scale(${escala})` }, cls);
  return p;
};

export function mountArvore(opts: ArvoreOpts): ArvoreUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  const back = el("div", "ad-back");
  const card = el("div", "ad-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Árvore do Destino");
  back.append(card);
  document.body.append(back);

  // --- cabeçalho
  const head = el("div", "ad-head");
  const titulo = el("h2", "ad-title", "Árvore do Destino");
  const busca = el("input", "ad-busca");
  busca.type = "search";
  busca.placeholder = "Procurar…";
  busca.setAttribute("aria-label", "Procurar nó pelo nome");
  const mk = (t: string, rot: string, cls = "") => { const b = el("button", "ad-bt " + cls, t); b.type = "button"; b.setAttribute("aria-label", rot); b.title = rot; return b; };
  const btMenos = mk("−", "Afastar (zoom −)", "zm"), btMais = mk("+", "Aproximar (zoom +)", "zm"), btCentro = mk("◎", "Centralizar no personagem"), btX = mk("×", "Fechar");
  const btBloq = mk("🔒", "Mostrar bloqueados", "on");
  btBloq.setAttribute("aria-pressed", "true");
  const btAcao = mk("!", "Mostrar só o que dá para evoluir agora", "ac");
  btAcao.setAttribute("aria-pressed", "false");
  head.append(titulo, busca, btBloq, btAcao, btMenos, btMais, btCentro, btX);

  // --- corpo
  const main = el("div", "ad-main");
  const tela = el("div", "ad-tela");
  const svg = svgEl("svg", { tabindex: 0, role: "application", "aria-label": "Árvore do Destino: arraste para mover, roda do mouse ou pinça para ampliar. Tab percorre os nós." }, "ad-svg");
  const gVista = svgEl("g");
  const gArestas = svgEl("g"), gNos = svgEl("g"), gCentro = svgEl("g", {}, "ad-centro");
  gVista.append(gArestas, gCentro, gNos);
  svg.append(gVista);
  tela.append(svg);
  const det = el("aside", "ad-tip");
  det.setAttribute("aria-live", "polite");
  tela.append(det);
  main.append(tela);
  card.append(head, main);

  // --- estado
  let aberto = false;
  let linhas: ContextoArvore["prof"] = [];
  let profXp: Record<string, number> = {};
  let vista: Vista = { x: 0, y: 0, k: 1 };
  let sel: string | null = null;
  let dados: ReturnType<typeof montarArvore> | null = null;
  let filtro: { busca: string; mostrarBloqueados: boolean; soAcao: boolean } = { busca: "", mostrarBloqueados: true, soAcao: false };
  const niveisAntes = new Map<string, number>(); // para animar o nó que subiu de nível enquanto a árvore está aberta
  let novos = new Set<string>(); // nós com marco novo ainda não visto
  const LS_MARCOS = "frixep.arvore.marcos", LS_DICA = "frixep.arvore.dica";
  const lerVisto = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(LS_MARCOS) ?? "{}") ?? {}; } catch { return {}; } };
  const gravarVisto = (id: string, m: number) => { try { const v = lerVisto(); v[id] = m; localStorage.setItem(LS_MARCOS, JSON.stringify(v)); } catch { /* sem armazenamento: o selo só reaparece */ } };
  const elHits: { c: SVGCircleElement; raio: number }[] = [];
  const elNos = new Map<string, SVGGElement>(), elArestas: { a: string; b: string; e: SVGGElement }[] = [];
  let arrastou = false;

  const tamanho = () => ({ w: tela.clientWidth || 800, h: tela.clientHeight || 600 });
  const aplicarVista = () => {
    gVista.setAttribute("transform", `translate(${vista.x} ${vista.y}) scale(${vista.k})`);
    posTip();
    if (!dados) return;
    const vis = visiveis(dados.layout.pos, vista, tamanho());
    for (const [id, g] of elNos) g.style.display = vis.has(id) ? "" : "none"; // culling: nó fora da tela não pesa
    // alvo de toque: ao afastar o zoom o círculo invisível cresce até ~44px de tela (limitado para não cobrir o vizinho)
    for (const h of elHits) h.c.setAttribute("r", String(Math.min(32, Math.max(h.raio, 22 / vista.k))));
    for (const a of elArestas) a.e.style.display = vis.has(a.a) || vis.has(a.b) ? "" : "none";
  };
  // o tooltip acompanha o nó selecionado (no celular o CSS o prende embaixo)
  const posTip = () => {
    if (!sel || !dados) return;
    const p = sel === ID_RESUMO ? { x: 0, y: 0 } : dados.layout.pos.get(sel);
    if (!p) return;
    const t = tamanho(), w = Math.min(260, t.w - 16), h = det.offsetHeight;
    const sx = vista.x + p.x * vista.k, sy = vista.y + p.y * vista.k, off = 30 * vista.k + 12;
    const left = sx + off + w > t.w - 8 ? sx - off - w : sx + off;
    det.style.width = `${w}px`;
    det.style.left = `${Math.max(8, Math.min(t.w - w - 8, left))}px`;
    det.style.top = `${Math.max(48, Math.min(t.h - h - 8, sy - 36))}px`;
  };
  const ajustar = (v: Vista) => { vista = dados ? limitarVista(v, dados.layout.limites, tamanho()) : v; aplicarVista(); };
  let raf = 0;
  const agendar = (v: Vista) => { vista = v; if (!raf) raf = requestAnimationFrame(() => { raf = 0; ajustar(vista); }); };

  function contexto(): ContextoArvore | null {
    const c = opts.contexto();
    return c ? { ...c, prof: linhas, profissoesXp: profXp } : null;
  }

  // --- desenho
  function render() {
    const ctx = contexto();
    gArestas.replaceChildren(); gNos.replaceChildren(); gCentro.replaceChildren(); elNos.clear(); elArestas.length = 0; elHits.length = 0;
    if (!ctx) { det.replaceChildren(el("p", "ad-vazio", "Entre no jogo para ver a árvore.")); return; }
    dados = montarArvore(RAMOS, ctx);
    const { nos, layout } = dados;
    novos = marcosNovos(nos, lerVisto());
    const subiram = new Set<string>();
    for (const n of nos) { const a = niveisAntes.get(n.id); if (a !== undefined && n.nivel !== undefined && !n.rank && n.nivel > a) subiram.add(n.id); if (n.nivel !== undefined) niveisAntes.set(n.id, n.nivel); }
    const nAcoes = nos.filter((n) => n.acao && !n.grupo).length + nos.filter((n) => n.acao && n.grupo).length;
    btAcao.textContent = nAcoes ? `! ${nAcoes}` : "!";
    btAcao.classList.toggle("on", filtro.soAcao);
    btAcao.setAttribute("aria-pressed", String(filtro.soAcao));
    const f = filtrarNos(nos, filtro);
    const porId = new Map(nos.map((n) => [n.id, n]));
    const buscando = normalizar(filtro.busca) !== "";

    // centro: o personagem
    gCentro.setAttribute("tabindex", "0"); gCentro.setAttribute("role", "button");
    gCentro.setAttribute("aria-label", `${ctx.nome}: abrir o resumo do personagem`);
    gCentro.append(svgEl("circle", { r: 34 }), iconeSvg("pessoa", "ic", 1.5));
    gCentro.onclick = () => { if (!arrastou) selecionar(ID_RESUMO, false); };
    gCentro.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); selecionar(ID_RESUMO, false); } };
    const tn = svgEl("text", { y: 54 }); tn.textContent = `${ctx.nome} · Nv ${ctx.nivel}`; gCentro.append(tn);

    // raízes: cinza e apagada = bloqueado; dourada = em evolução (leitura só pelo visual)
    for (const n of nos) {
      if (!f.visiveis.has(n.id)) continue;
      const p = layout.pos.get(n.id)!, q = n.pai ? layout.pos.get(n.pai) : { x: 0, y: 0 };
      if (!q) continue;
      const d = `M${q.x} ${q.y}L${p.x} ${p.y}`;
      const e = svgEl("g", {}, "ad-raiz" + (n.estado === "bloqueado" ? "" : n.estado === "disponivel" ? " dp" : " on") + (buscando && !f.achados.has(n.id) ? " dim" : ""));
      e.style.setProperty("--rc", corRamo(n.ramo));
      e.append(svgEl("path", { d }, "cx"), svgEl("path", { d }, "mi"), svgEl("path", { d }, "nu"));
      gArestas.append(e);
      elArestas.push({ a: n.id, b: n.pai ?? "", e });
    }
    // nós: escudo com ícone e contador pequeno em cima
    for (const n of nos) {
      if (!f.visiveis.has(n.id)) continue;
      const p = layout.pos.get(n.id)!;
      const raio = n.pai === null ? RAIO_NO + 5 : n.grupo ? RAIO_NO - 5 : RAIO_NO;
      const g = svgEl("g", {
        transform: `translate(${p.x} ${p.y})`, tabindex: 0, role: "button",
        "aria-label": `${n.nome}${n.nivel !== undefined ? `, ${n.rank ? "rank" : "nível"} ${n.nivel} de ${n.max}` : ""}, ${ESTADO_TXT[n.estado]}${n.equipado ? ", equipado" : ""}`,
      }, `ad-no ${n.estado === "bloqueado" ? "blq" : n.estado}${buscando && f.achados.has(n.id) ? " ach" : ""}${buscando && !f.achados.has(n.id) ? " dim" : ""}${n.id === sel ? " sel-on" : ""}${subiram.has(n.id) ? " subiu" : ""}`);
      g.dataset.id = n.id;
      g.style.setProperty("--rc", corRamo(n.ramo));
      const hit = svgEl("circle", { r: raio }, "hit"); g.append(hit); elHits.push({ c: hit, raio });
      if (n.equipado) g.append(svgEl("path", { d: (n.rank ? quadrado : escudo)(raio + 5) }, "eq"));
      g.append(svgEl("path", { d: (n.rank ? quadrado : escudo)(raio) }, "base"));
      g.append(iconeSvg(n.estado === "bloqueado" && !n.emBreve ? "cadeado" : n.icone, "ic", raio > 20 ? 1 : 0.8));
      if (n.id === sel) g.append(svgEl("path", { d: (n.rank ? quadrado : escudo)(raio + 9) }, "sel"));
      if (n.nivel !== undefined) {
        const txt = `${n.nivel}/${n.max ?? "?"}`, w = txt.length * 6 + 10;
        g.append(svgEl("rect", { x: -w / 2, y: -raio - 22, width: w, height: 14, rx: 4 }, "tag"));
        const c = svgEl("text", { y: -raio - 11 }, "cnt"); c.textContent = txt; g.append(c);
      }
      if (n.acao || novos.has(n.id)) {
        const sx = raio * 0.8; g.append(svgEl("circle", { cx: sx, cy: -sx, r: 8 }, "selo"));
        const st = svgEl("text", { x: sx, y: -sx + 4 }, "selo-t"); st.textContent = n.acao ? "!" : "↑"; g.append(st);
      }
      g.addEventListener("click", () => { if (!arrastou) selecionar(n.id, false); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); selecionar(n.id, false); } });
      gNos.append(g);
      elNos.set(n.id, g);
    }
    renderDetalhe(sel === ID_RESUMO ? construirResumo(ctx, nos) : sel ? porId.get(sel) ?? null : null);
    aplicarVista();
  }

  function renderDetalhe(n: NoDef | null) {
    det.replaceChildren();
    if (n) det.style.setProperty("--rc", corRamo(n.ramo));
    card.classList.toggle("det", !!n);
    if (!n) return;
    const fechar = el("button", "ad-tx", "×"); fechar.type = "button"; fechar.setAttribute("aria-label", "Fechar detalhes");
    fechar.addEventListener("click", () => { sel = null; render(); });
    det.append(fechar, el("h3", "", n.nome));
    if (n.max && n.nivel !== undefined) {
      const lv = el("div", "lv"); lv.append(el("span", "", `${n.rank ? "Rank" : "Nível"} ${n.nivel}/${n.max}`));
      if (n.equipado) lv.append(el("span", "ac", "Equipado"));
      const bar = el("div", "ad-bar"), s = el("span"); s.style.width = `${Math.round(progressoNo(n) * 100)}%`; bar.append(s);
      det.append(lv, bar);
      const m = proximoMarco(n);
      if (m) det.append(el("p", "", `Próximo marco: Nv ${m.nivel} · ${m.texto}`));
    } else if (n.estado === "bloqueado") det.append(el("p", "est", n.emBreve ? "Em breve" : n.requisitos[0] ?? "Bloqueado"));
    if (n.familia) {
      const fm = n.familia, pc = (v: number) => `${String(Math.round(v * 1000) / 1000).replace(".", ",")}%`;
      const box = el("div", "ad-fam");
      box.append(el("p", "rg", `Cada nível numa peça dá +${pc(fm.porNivel)} de poder às irmãs da família (${Math.round(fm.parcela * 100)}% do próprio)`));
      const lv = el("div", "lv"); lv.append(el("span", "", n.pai === null ? "Famílias dando agora" : "Família dando agora"), el("span", "ac", `+${pc(fm.total)}`));
      const bar = el("div", "ad-bar"), s2 = el("span"); s2.style.width = `${Math.round(Math.min(1, fm.total / (fm.max || 1)) * 100)}%`; bar.append(s2);
      box.append(lv, bar, el("p", "sm", `Soma ${fm.soma} níveis · máx. +${pc(fm.max)}`));
      det.append(box);
    }
    if (n.id === ID_RESUMO) for (const l of n.linhas.slice(0, 6)) det.append(el("p", "", l));
    if (n.acao) det.append(el("p", "ac", `! ${n.acao}`));
    if (n.opcoes?.length) {
      const box = el("div", "ad-op");
      for (const o of n.opcoes) {
        const b = el("button", "", o.rotulo); b.type = "button"; b.setAttribute("aria-pressed", String(o.ativa)); if (o.dica || o.motivo) b.title = o.motivo ?? o.dica!;
        b.disabled = !!o.desativada;
        b.addEventListener("click", () => opts.opcao(o.id));
        box.append(b);
        if (o.desativada && o.motivo) box.append(el("small", "ad-mot", o.motivo));
      }
      det.append(box);
    }
    posTip();
  }

  function selecionar(id: string, centrar: boolean) {
    sel = id;
    const vn = dados?.nos.find((x) => x.id === id);
    if (vn) { const m = vn.recompensas.reduce((a, r) => (r.ok ? Math.max(a, r.nivel) : a), 0); if (m > 0) gravarVisto(id, m); } // ver o nó apaga o selo "novo"
    if (centrar && dados) { const p: Pos | undefined = dados.layout.pos.get(id); if (p) { const k = Math.max(vista.k, 0.8); ajustar(centrarEm(p.x, p.y, k, tamanho())); } }
    render();
  }

  // --- gestos: arrastar, pinça, roda
  const ptrs = new Map<number, { x: number; y: number }>();
  let ini = { x: 0, y: 0 }, pinca0 = 0;
  const rel = (e: PointerEvent) => { const r = tela.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  svg.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, rel(e));
    if (ptrs.size === 1) { arrastou = false; ini = rel(e); } else { arrastou = true; pinca0 = 0; }
  });
  svg.addEventListener("pointermove", (e) => {
    const a = ptrs.get(e.pointerId);
    if (!a) return;
    const p = rel(e);
    if (ptrs.size >= 2) {
      const o = [...ptrs.entries()].find(([id]) => id !== e.pointerId)![1];
      const d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(p.x - o.x, p.y - o.y);
      if (d0 > 8) agendar(zoomEm({ ...vista, x: vista.x + (p.x - a.x) / 2, y: vista.y + (p.y - a.y) / 2 }, d1 / d0, (p.x + o.x) / 2, (p.y + o.y) / 2));
      ptrs.set(e.pointerId, p);
      return;
    }
    if (!arrastou && Math.hypot(p.x - ini.x, p.y - ini.y) > 6) { arrastou = true; tela.classList.add("arr"); }
    if (arrastou) agendar({ ...vista, x: vista.x + (p.x - a.x), y: vista.y + (p.y - a.y) });
    ptrs.set(e.pointerId, p);
  });
  const soltar = (e: PointerEvent) => { ptrs.delete(e.pointerId); if (!ptrs.size) { tela.classList.remove("arr"); setTimeout(() => { arrastou = false; }, 0); } };
  // toque longo num nó: aproxima e centraliza nele (útil no celular, onde o nó é pequeno)
  let tLongo = 0;
  const limparLongo = () => { clearTimeout(tLongo); tLongo = 0; };
  svg.addEventListener("pointerdown", (e) => {
    limparLongo();
    const alvo = (e.target as Element | null)?.closest?.(".ad-no") as SVGGElement | null;
    if (!alvo || ptrs.size > 1) return;
    tLongo = window.setTimeout(() => { tLongo = 0; if (!arrastou && ptrs.size === 1) { arrastou = true; selecionar(alvo.dataset.id!, true); } }, 550);
  });
  svg.addEventListener("pointermove", () => { if (arrastou) limparLongo(); });
  svg.addEventListener("pointerup", limparLongo);
  svg.addEventListener("pointercancel", limparLongo);
  svg.addEventListener("pointerup", soltar);
  svg.addEventListener("pointercancel", soltar);
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = tela.getBoundingClientRect();
    agendar(zoomEm(vista, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top));
  }, { passive: false });
  svg.addEventListener("keydown", (e) => {
    const t = tamanho(); const passo = 60;
    if (e.key === "ArrowLeft") ajustar({ ...vista, x: vista.x + passo });
    else if (e.key === "ArrowRight") ajustar({ ...vista, x: vista.x - passo });
    else if (e.key === "ArrowUp") ajustar({ ...vista, y: vista.y + passo });
    else if (e.key === "ArrowDown") ajustar({ ...vista, y: vista.y - passo });
    else if (e.key === "+" || e.key === "=") ajustar(zoomEm(vista, 1.25, t.w / 2, t.h / 2));
    else if (e.key === "-") ajustar(zoomEm(vista, 0.8, t.w / 2, t.h / 2));
    else if (e.key === "0") centrar();
    else return;
    e.preventDefault();
  });

  function centrar() { const t = tamanho(); ajustar(centrarEm(0, 0, escalaInicial(t), t)); }
  btCentro.addEventListener("click", centrar);
  btMais.addEventListener("click", () => { const t = tamanho(); ajustar(zoomEm(vista, 1.3, t.w / 2, t.h / 2)); });
  btMenos.addEventListener("click", () => { const t = tamanho(); ajustar(zoomEm(vista, 1 / 1.3, t.w / 2, t.h / 2)); });
  btX.addEventListener("click", close);
  busca.addEventListener("input", () => { filtro = { ...filtro, busca: busca.value }; render(); });
  busca.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !dados) return;
    const f = filtrarNos(dados.nos, filtro);
    const q = normalizar(filtro.busca);
    const achou = dados.nos.filter((n) => f.achados.has(n.id));
    const prim = achou.find((n) => normalizar(n.nome).includes(q) && !(n.grupo && n.pai !== null)) ?? achou.find((n) => !(n.grupo && n.pai !== null)) ?? achou[0]; // prefere quem tem o termo no nome
    if (prim) { e.preventDefault(); selecionar(prim.id, true); }
  });
  btAcao.addEventListener("click", () => { filtro = { ...filtro, soAcao: !filtro.soAcao }; render(); });
  btBloq.addEventListener("click", () => { filtro = { ...filtro, mostrarBloqueados: !filtro.mostrarBloqueados }; btBloq.classList.toggle("on", filtro.mostrarBloqueados); btBloq.setAttribute("aria-pressed", String(filtro.mostrarBloqueados)); render(); });
  back.addEventListener("pointerdown", (e) => { if (e.target === back) close(); });
  new ResizeObserver(() => { if (aberto) ajustar(vista); }).observe(tela);

  function dicaPrimeira() {
    try { if (localStorage.getItem(LS_DICA)) return; localStorage.setItem(LS_DICA, "1"); } catch { return; }
    const d = el("div", "ad-dica"); d.setAttribute("role", "note");
    const touch = matchMedia("(pointer: coarse)").matches;
    d.append(document.createTextNode(touch
      ? "Arraste, use dois dedos para ampliar, toque num nó. Raiz dourada = em evolução; cinza = bloqueado."
      : "Arraste, use a roda para ampliar, clique num nó. Raiz dourada = em evolução; cinza = bloqueado. K fecha."));
    const x = el("button", "", "×"); x.type = "button"; x.setAttribute("aria-label", "Entendi, fechar a dica");
    x.addEventListener("click", () => d.remove());
    d.append(x); tela.append(d);
    setTimeout(() => d.remove(), 20000);
  }
  function open() {
    if (aberto) return;
    aberto = true;
    back.classList.add("open");
    opts.pedirSync();
    render();
    const t = tamanho();
    vista = centrarEm(0, 0, escalaInicial(t), t); // foco no personagem
    aplicarVista();
    svg.focus({ preventScroll: true });
    dicaPrimeira();
  }
  function close() { if (!aberto) return; aberto = false; back.classList.remove("open"); }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && aberto) { e.preventDefault(); e.stopImmediatePropagation(); return close(); }
    if (e.code !== "KeyK" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget()) return;
    if (aberto) close(); else open();
  }, true);

  return {
    open, close, toggle: () => (aberto ? close() : open()), isOpen: () => aberto,
    refresh: () => { if (aberto) render(); },
    onProfissoes: (m) => { profXp = { ...(m?.xp ?? {}) } as Record<string, number>; if (aberto) render(); },
    onProficiencia: (m) => { linhas = m.itens.map((l) => ({ chave: l.chave, xp: l.xp, nivel: l.nivel, proximo: l.proximo, grauMin: l.grauMin, marcos: l.marcos })); if (aberto) render(); },
  };
}
