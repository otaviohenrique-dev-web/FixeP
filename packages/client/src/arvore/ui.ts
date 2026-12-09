// ÁRVORE DO DESTINO · tela. DOM + SVG leve; toda a lógica de dados está em modelo.ts / combate.ts (puros).
// Layout radial com zoom (roda do mouse / pinça) e arrastar; centro = personagem; ramos em volta.
// Clicar num nó abre o painel de detalhes (requisitos, bônus, desbloqueios, recompensas por nível). Tecla K ou o botão
// "Destino" do menu abrem; Esc fecha. O cliente só mostra: o servidor decide XP, nível e a escolha de skills.
import type { ProficienciaEvent, ProfissoesEvent } from "@frixep/shared";
import { isTypingTarget } from "./../keys";
import {
  montarArvore, filtrarNos, visiveis, zoomEm, limitarVista, centrarEm, escalaInicial, progressoNo, normalizar, RAIO_NO,
  type ContextoArvore, type NoDef, type Vista, type Pos, type RamoDef,
} from "./modelo";
import { RAMOS } from "./ramos";
import { ID_RESUMO, construirResumo, marcosNovos } from "./resumo";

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
const ESTADO_TXT: Record<string, string> = { bloqueado: "Bloqueado", disponivel: "Disponível", progresso: "Em progresso", completo: "Completo" };

const CSS = `
.ad-back{position:fixed;inset:0;z-index:75;display:none;background:rgba(3,6,12,.82);align-items:stretch;justify-content:center}
.ad-back.open{display:flex}
.ad-card{position:relative;display:flex;flex-direction:column;width:100%;height:100%;max-width:1500px;background:radial-gradient(circle at 50% 45%,#10192a 0,#080d17 75%);color:#e9dcc0;font-family:Georgia,serif;overflow:hidden}
.ad-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(255,150,70,.35);background:rgba(8,13,22,.92);z-index:3}
.ad-title{margin:0;font:700 15px/1 "Cinzel",Georgia,serif;letter-spacing:.16em;color:#ffb072;white-space:nowrap}
.ad-busca{flex:1 1 150px;min-width:110px;max-width:280px;min-height:36px;padding:4px 10px;border-radius:6px;background:rgba(8,14,24,.85);color:#f0dfb8;border:1px solid rgba(160,200,240,.3);font:400 13px Georgia,serif}
.ad-busca:focus{outline:none;border-color:#ffb072}
.ad-chk{display:flex;align-items:center;gap:6px;font:400 12px Georgia,serif;color:#c6d8ea;cursor:pointer;min-height:36px}
.ad-chk input{width:16px;height:16px;accent-color:#ffb072}
.ad-bt{flex:none;min-width:40px;min-height:40px;padding:0 10px;border-radius:6px;cursor:pointer;background:#1b2436;color:#ffe9b0;border:1px solid rgba(201,176,122,.55);font:700 14px "Cinzel",Georgia,serif;touch-action:manipulation}
.ad-bt:hover,.ad-bt:focus-visible{border-color:#ffd27a;outline:none}
.ad-bt.ac{margin-left:auto;font-size:12px}
.ad-main{position:relative;flex:1;min-height:0;display:grid;grid-template-columns:230px minmax(0,1fr) 330px}
.ad-lista{overflow-y:auto;overscroll-behavior:contain;padding:8px;border-right:1px solid rgba(255,150,70,.22);background:rgba(8,13,22,.7);display:flex;flex-direction:column;gap:4px}
.ad-lh{margin:6px 2px 2px;font:700 11px "Cinzel",Georgia,serif;letter-spacing:.1em;color:#c9b07a;text-transform:uppercase}
.ad-li{display:flex;flex-direction:column;gap:3px;text-align:left;min-height:44px;padding:5px 8px;border-radius:6px;cursor:pointer;background:rgba(18,27,42,.8);color:#e9dcc0;border:1px solid rgba(160,200,240,.2);font:400 12px Georgia,serif;touch-action:manipulation}
.ad-li:hover,.ad-li:focus-visible,.ad-li.on{border-color:#ffb072;outline:none}
.ad-li.blq{opacity:.55}
.ad-li b{font:700 12px "Cinzel",Georgia,serif;color:#f0dfb8;display:flex;justify-content:space-between;gap:6px}
.ad-li i{font-style:normal;color:#f3d77a}
.ad-bar{height:5px;border-radius:3px;background:rgba(160,200,240,.16);overflow:hidden}
.ad-bar>span{display:block;height:100%;background:linear-gradient(90deg,#c9702c,#ffd27a)}
.ad-tela{position:relative;min-width:0;min-height:0;overflow:hidden;cursor:grab}
.ad-tela.arr{cursor:grabbing}
.ad-svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;outline:none}
.ad-svg:focus-visible{box-shadow:inset 0 0 0 2px rgba(255,176,114,.6)}
.ad-aresta{fill:none;stroke-width:3;stroke-linecap:round;opacity:.6}
.ad-aresta.blq{stroke-dasharray:3 7;opacity:.35}
.ad-aresta.dim,.ad-no.dim{opacity:.18}
.ad-no{cursor:pointer;outline:none}
.ad-no .base{fill:#101a2a;stroke-width:3}
.ad-no.blq .base{fill:#141922;stroke:#4a5666!important;stroke-dasharray:4 4}
.ad-no.completo .base{fill:#2a2210;stroke:#f3d77a!important}
.ad-no .anel{fill:none;stroke-width:4;stroke-linecap:round;transform:rotate(-90deg)}
.ad-no .ic{fill:none;stroke:#e9dcc0;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ad-no.blq .ic{stroke:#6b7787}
.ad-no .rot{fill:#f0dfb8;font:700 12px "Cinzel",Georgia,serif;text-anchor:middle;paint-order:stroke;stroke:#05080f;stroke-width:3px;pointer-events:none}
.ad-no .niv{fill:#ffd27a;font:700 11px Georgia,serif;text-anchor:middle;paint-order:stroke;stroke:#05080f;stroke-width:3px;pointer-events:none}
.ad-no .eq{fill:none;stroke:#f3d77a;stroke-width:2;filter:drop-shadow(0 0 5px #f3d77a)}
.ad-no .sel{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:5 4}
.ad-no:hover .base,.ad-no:focus-visible .base{stroke:#fff!important}
.ad-no.ach .base{stroke:#7dff9a!important}
.ad-svg.peq .rot,.ad-svg.peq .niv{display:none}
.ad-svg.peq .ad-no.sel-on .rot,.ad-svg.peq .ad-no:hover .rot{display:block}
.ad-centro circle{fill:#1a1408;stroke:#f3d77a;stroke-width:3}
.ad-centro .ic{fill:none;stroke:#f3d77a;stroke-width:2;stroke-linecap:round}
.ad-centro text{fill:#f3d77a;font:700 12px "Cinzel",Georgia,serif;text-anchor:middle;paint-order:stroke;stroke:#05080f;stroke-width:3px}
.ad-det{overflow-y:auto;overscroll-behavior:contain;padding:14px;border-left:2px solid #8a6a38;background:linear-gradient(180deg,#2b2417,#1c180f);color:#eadfc4}
.ad-det h3{margin:0 0 2px;font:700 17px/1.2 "Cinzel",Georgia,serif;color:#f3d77a}
.ad-det .sub{margin:0 0 8px;font:italic 12px Georgia,serif;color:#b9a77c}
.ad-det h4{margin:12px 0 4px;font:700 11px "Cinzel",Georgia,serif;letter-spacing:.12em;color:#ffb072;text-transform:uppercase;border-bottom:1px solid rgba(255,176,114,.3);padding-bottom:2px}
.ad-det p,.ad-det li{font:400 12.5px/1.4 Georgia,serif;color:#e3d6b6}
.ad-det ul{margin:0;padding-left:16px}
.ad-det .vazio{color:#8d8266}
.ad-nv{display:flex;justify-content:space-between;align-items:baseline;font:700 13px "Cinzel",Georgia,serif;color:#f3d77a;margin-top:6px}
.ad-det .ad-bar{height:9px;margin:4px 0}
.ad-xp{font:400 11px Georgia,serif;color:#b9a77c}
.ad-chip{display:inline-block;padding:1px 8px;border-radius:10px;font:700 10px "Cinzel",Georgia,serif;letter-spacing:.06em;border:1px solid #8a6a38;color:#e3d6b6}
.ad-chip.eq{color:#2a1f10;background:#f3d77a;border-color:#f3d77a;margin-left:4px}
.ad-rec{list-style:none;padding:0!important}
.ad-rec li{display:flex;gap:8px;padding:3px 0;border-bottom:1px dotted rgba(138,106,56,.45)}
.ad-rec li.ok{color:#f3d77a}
.ad-rec b{flex:none;min-width:48px;font:700 11px "Cinzel",Georgia,serif}
.ad-op{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.ad-op button{min-height:44px;padding:6px 10px;border-radius:6px;cursor:pointer;text-align:left;background:#2a1f10;color:#ffe9b0;border:1px solid rgba(255,176,114,.5);font:700 12px "Cinzel",Georgia,serif;touch-action:manipulation}
.ad-op button[aria-pressed=true]{border-color:#f3d77a;background:#4a3818;box-shadow:inset 0 0 0 1px rgba(243,215,122,.5)}
.ad-op button:hover,.ad-op button:focus-visible{border-color:#ffd27a;outline:none}
.ad-op button:disabled{opacity:.5;cursor:default;border-color:rgba(160,200,240,.3)}
.ad-mot{margin:-2px 2px 2px;font:italic 11px/1.3 Georgia,serif;color:#ffb072}
.ad-dx{display:none}
.ad-bt.on{background:#4a3818;border-color:#f3d77a}
.ad-no .hit{fill:transparent;stroke:none}
.ad-no .selo{fill:#f3d77a;stroke:#05080f;stroke-width:2}
.ad-no .selo-t{fill:#2a1f10;font:700 12px Georgia,serif;text-anchor:middle;pointer-events:none}
.ad-no.subiu .base{animation:ad-sobe .9s ease-out 2}
@keyframes ad-sobe{0%{filter:drop-shadow(0 0 0 #f3d77a)}40%{filter:drop-shadow(0 0 14px #f3d77a)}100%{filter:drop-shadow(0 0 0 #f3d77a)}}
.ad-centro{cursor:pointer;outline:none}
.ad-centro:hover circle,.ad-centro:focus-visible circle{stroke:#fff}
.ad-dica{position:absolute;z-index:6;left:50%;top:10px;transform:translateX(-50%);width:min(440px,calc(100% - 24px));padding:10px 38px 10px 12px;border-radius:8px;background:rgba(30,24,12,.96);border:1px solid #f3d77a;color:#f4e6b8;font:400 12.5px/1.45 Georgia,serif;box-shadow:0 6px 20px rgba(0,0,0,.6)}
.ad-dica b{display:block;font:700 11px "Cinzel",Georgia,serif;letter-spacing:.12em;color:#ffb072;margin-bottom:3px}
.ad-dica button{position:absolute;top:2px;right:2px;min-width:44px;min-height:44px;border:0;background:transparent;color:#f3d77a;font:700 18px Georgia,serif;cursor:pointer}
.ad-acao{margin:6px 0;padding:6px 10px;border-radius:6px;background:rgba(243,215,122,.14);border:1px solid rgba(243,215,122,.5);color:#f3d77a;font:700 12px "Cinzel",Georgia,serif}
@media (prefers-reduced-motion:reduce){.ad-no.subiu .base{animation:none;filter:drop-shadow(0 0 8px #f3d77a)}.ad-lista,.ad-det{transition:none!important}}
.ad-vazio{padding:20px;text-align:center;color:#8d8266;font:italic 13px Georgia,serif}
@media (max-width:820px){
  .ad-main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  .ad-lista{position:absolute;z-index:4;left:0;top:0;bottom:0;width:min(78vw,300px);transform:translateX(-102%);transition:transform .2s;background:rgba(8,13,22,.97)}
  .ad-card.lista .ad-lista{transform:none}
  .ad-det{position:absolute;z-index:5;left:0;right:0;bottom:0;max-height:52%;border-left:0;border-top:2px solid #8a6a38;transform:translateY(105%);transition:transform .2s;padding:10px 14px 14px}
  .ad-card.det .ad-det{transform:none}
  .ad-dx{display:block;position:sticky;top:-10px;float:right;margin:-4px -6px 0 6px;min-width:44px;min-height:44px}
  .ad-title{font-size:13px;letter-spacing:.08em;flex:1 1 auto}
  .ad-head{gap:6px;padding:6px 8px}
  .ad-bt.zm{display:none}
  .ad-bt,.ad-busca,.ad-chk{min-height:44px}
  .ad-bt{min-width:44px}
  .ad-chk input{width:22px;height:22px}
  .ad-bt.fx{order:1}
  .ad-busca{order:4;flex:1 1 140px}
  .ad-chk{order:5;font-size:11px}
  .ad-bt.ac{margin-left:0;order:3}
  .ad-busca{max-width:none}
}
@media (max-width:820px) and (max-height:500px){.ad-det{max-height:70%}}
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
  const btLista = el("button", "ad-bt", "☰ Lista");
  btLista.type = "button";
  btLista.setAttribute("aria-label", "Mostrar ou ocultar a lista de nós");
  const titulo = el("h2", "ad-title", "Árvore do Destino");
  const busca = el("input", "ad-busca");
  busca.type = "search";
  busca.placeholder = "Procurar…";
  busca.setAttribute("aria-label", "Procurar nó pelo nome");
  const chkL = el("label", "ad-chk");
  const chk = el("input");
  chk.type = "checkbox";
  chk.checked = true;
  chkL.append(chk, document.createTextNode("Mostrar bloqueados"));
  const mk = (t: string, rot: string, cls = "") => { const b = el("button", "ad-bt " + cls, t); b.type = "button"; b.setAttribute("aria-label", rot); b.title = rot; return b; };
  const btMenos = mk("−", "Afastar (zoom −)", "zm"), btMais = mk("+", "Aproximar (zoom +)", "zm"), btCentro = mk("◎", "Centralizar no personagem"), btX = mk("×", "Fechar");
  const btAcao = mk("Evoluir agora", "Mostrar só o que dá para evoluir agora", "ac");
  btAcao.setAttribute("aria-pressed", "false");
  head.append(btLista, titulo, busca, chkL, btAcao, btMenos, btMais, btCentro, btX);
  btX.classList.add("fx");

  // --- corpo
  const main = el("div", "ad-main");
  const lista = el("aside", "ad-lista");
  lista.setAttribute("aria-label", "Lista de nós");
  const tela = el("div", "ad-tela");
  const svg = svgEl("svg", { tabindex: 0, role: "application", "aria-label": "Árvore do Destino: arraste para mover, roda do mouse ou pinça para ampliar. Tab percorre os nós." }, "ad-svg");
  const gVista = svgEl("g");
  const gArestas = svgEl("g"), gNos = svgEl("g"), gCentro = svgEl("g", {}, "ad-centro");
  gVista.append(gArestas, gCentro, gNos);
  svg.append(gVista);
  tela.append(svg);
  const det = el("aside", "ad-det");
  det.setAttribute("aria-live", "polite");
  main.append(lista, tela, det);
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
  const elNos = new Map<string, SVGGElement>(), elArestas: { a: string; b: string; e: SVGPathElement }[] = [];
  let arrastou = false;

  const tamanho = () => ({ w: tela.clientWidth || 800, h: tela.clientHeight || 600 });
  const aplicarVista = () => {
    gVista.setAttribute("transform", `translate(${vista.x} ${vista.y}) scale(${vista.k})`);
    svg.classList.toggle("peq", vista.k < 0.6);
    if (!dados) return;
    const vis = visiveis(dados.layout.pos, vista, tamanho());
    for (const [id, g] of elNos) g.style.display = vis.has(id) ? "" : "none"; // culling: nó fora da tela não pesa
    // alvo de toque: ao afastar o zoom o círculo invisível cresce até ~44px de tela (limitado para não cobrir o vizinho)
    for (const h of elHits) h.c.setAttribute("r", String(Math.min(32, Math.max(h.raio, 22 / vista.k))));
    for (const a of elArestas) a.e.style.display = vis.has(a.a) || vis.has(a.b) ? "" : "none";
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
    const { nos, ramos, layout } = dados;
    novos = marcosNovos(nos, lerVisto());
    const subiram = new Set<string>();
    for (const n of nos) { const a = niveisAntes.get(n.id); if (a !== undefined && n.nivel !== undefined && !n.rank && n.nivel > a) subiram.add(n.id); if (n.nivel !== undefined) niveisAntes.set(n.id, n.nivel); }
    const nAcoes = nos.filter((n) => n.acao && !n.grupo).length + nos.filter((n) => n.acao && n.grupo).length;
    btAcao.textContent = nAcoes ? `Evoluir agora (${nAcoes})` : "Evoluir agora";
    btAcao.classList.toggle("on", filtro.soAcao);
    btAcao.setAttribute("aria-pressed", String(filtro.soAcao));
    const corDe = new Map<string, RamoDef>(ramos.map((r) => [r.id, r]));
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
    const tc = svgEl("text", { y: 68, style: "font-size:10px;fill:#c9b07a" }); tc.textContent = CLASSE_NOME[ctx.cls] ?? ctx.cls; gCentro.append(tc);

    // arestas
    for (const n of nos) {
      if (!f.visiveis.has(n.id)) continue;
      const p = layout.pos.get(n.id)!, q = n.pai ? layout.pos.get(n.pai) : { x: 0, y: 0 };
      if (!q) continue;
      const cor = corDe.get(n.ramo)?.cor ?? "#888";
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      const e = svgEl("path", { d: `M${q.x} ${q.y}Q${mx + (p.y - q.y) * 0.08} ${my - (p.x - q.x) * 0.08} ${p.x} ${p.y}`, stroke: cor }, "ad-aresta" + (n.estado === "bloqueado" ? " blq" : "") + (buscando && !f.achados.has(n.id) ? " dim" : ""));
      gArestas.append(e);
      elArestas.push({ a: n.id, b: n.pai ?? "", e });
    }
    // nós
    for (const n of nos) {
      if (!f.visiveis.has(n.id)) continue;
      const p = layout.pos.get(n.id)!;
      const cor = corDe.get(n.ramo)?.cor ?? "#888";
      const raio = n.pai === null ? RAIO_NO + 5 : n.grupo ? RAIO_NO - 5 : RAIO_NO;
      const g = svgEl("g", {
        transform: `translate(${p.x} ${p.y})`, tabindex: 0, role: "button",
        "aria-label": `${n.nome}${n.nivel !== undefined ? `, ${n.rank ? "rank" : "nível"} ${n.nivel} de ${n.max}` : ""}, ${ESTADO_TXT[n.estado]}${n.equipado ? ", equipado" : ""}`,
      }, `ad-no ${n.estado === "bloqueado" ? "blq" : n.estado}${buscando && f.achados.has(n.id) ? " ach" : ""}${buscando && !f.achados.has(n.id) ? " dim" : ""}${n.id === sel ? " sel-on" : ""}${subiram.has(n.id) ? " subiu" : ""}`);
      g.dataset.id = n.id;
      const hit = svgEl("circle", { r: raio }, "hit"); g.append(hit); elHits.push({ c: hit, raio });
      g.append(svgEl("circle", { r: raio, stroke: cor }, "base"));
      if (n.max && n.estado !== "bloqueado") {
        const rr = raio + 5, circ = 2 * Math.PI * rr;
        g.append(svgEl("circle", { r: rr, stroke: cor, "stroke-dasharray": `${circ * progressoNo(n)} ${circ}`, opacity: n.estado === "completo" ? 0 : 0.95 }, "anel"));
      }
      g.append(iconeSvg(n.estado === "bloqueado" && !n.emBreve ? "cadeado" : n.icone, "ic", raio > 20 ? 1 : 0.8));
      if (n.equipado) g.append(svgEl("circle", { r: raio + 9 }, "eq"));
      if (n.id === sel) g.append(svgEl("circle", { r: raio + 13 }, "sel"));
      if (n.acao || novos.has(n.id)) {
        const sx = raio * 0.75; g.append(svgEl("circle", { cx: sx, cy: -sx, r: 9 }, "selo"));
        const st = svgEl("text", { x: sx, y: -sx + 4 }, "selo-t"); st.textContent = n.acao ? "!" : "↑"; g.append(st);
      }
      const rot = svgEl("text", { y: raio + 19 }, "rot"); rot.textContent = n.nome; g.append(rot);
      if (n.nivel !== undefined && n.estado !== "bloqueado") { const nv = svgEl("text", { y: raio + 32 }, "niv"); nv.textContent = n.rank ? `${n.nivel}/${n.max}` : `Nv ${n.nivel}`; g.append(nv); }
      g.addEventListener("click", () => { if (!arrastou) selecionar(n.id, false); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); selecionar(n.id, false); } });
      gNos.append(g);
      elNos.set(n.id, g);
    }
    renderLista(nos, f.visiveis, f.achados, buscando);
    renderDetalhe(sel === ID_RESUMO ? construirResumo(ctx, nos) : sel ? porId.get(sel) ?? null : null);
    aplicarVista();
  }

  function renderLista(nos: NoDef[], vis: Set<string>, achados: Set<string>, buscando: boolean) {
    lista.replaceChildren();
    const bres = el("button", "ad-li" + (sel === ID_RESUMO ? " on" : "")); bres.type = "button";
    const tres = el("b", "", "Resumo do personagem"); bres.append(tres);
    bres.addEventListener("click", () => { card.classList.remove("lista"); selecionar(ID_RESUMO, false); });
    lista.append(bres);
    let ramoAtual = "";
    for (const n of nos) {
      if (!vis.has(n.id) || (buscando && !achados.has(n.id))) continue;
      if (n.grupo && n.pai !== null && n.nivel === undefined) continue; // só ramos e itens na lista
      if (n.ramo !== ramoAtual) { ramoAtual = n.ramo; lista.append(el("p", "ad-lh", dados!.ramos.find((r) => r.id === n.ramo)?.nome ?? n.ramo)); }
      const b = el("button", "ad-li" + (n.estado === "bloqueado" ? " blq" : "") + (n.id === sel ? " on" : ""));
      b.type = "button";
      const t = el("b"); t.append(document.createTextNode((n.equipado ? "★ " : "") + (n.acao ? "! " : "") + n.nome));
      const i = el("i", "", n.nivel !== undefined ? (n.rank ? `${n.nivel}/${n.max}` : `Nv ${n.nivel}`) : n.emBreve ? "em breve" : "");
      t.append(i);
      b.append(t);
      if (n.max) { const bar = el("div", "ad-bar"), s = el("span"); s.style.width = `${Math.round(progressoNo(n) * 100)}%`; bar.append(s); b.append(bar); }
      b.addEventListener("click", () => { card.classList.remove("lista"); selecionar(n.id, true); });
      lista.append(b);
    }
    if (lista.children.length <= 1) lista.append(el("p", "ad-vazio", filtro.soAcao && !buscando ? "Nada para evoluir agora. Jogue um pouco e volte aqui!" : "Nada encontrado. Tente outro nome."));
  }

  function renderDetalhe(n: NoDef | null) {
    det.replaceChildren();
    card.classList.toggle("det", !!n);
    if (!n) { det.append(el("p", "ad-vazio", "Toque num nó da árvore para ver os requisitos, os bônus e o que ele desbloqueia. Toque no personagem, no centro, para ver o resumo.")); return; }
    const fechar = el("button", "ad-bt ad-dx", "×"); fechar.type = "button"; fechar.setAttribute("aria-label", "Fechar detalhes");
    fechar.addEventListener("click", () => { sel = null; render(); });
    det.append(fechar, el("h3", "", n.nome));
    const sub = el("p", "sub", n.subtitulo ?? "");
    det.append(sub);
    const chips = el("p"); chips.append(el("span", "ad-chip", ESTADO_TXT[n.estado]));
    if (n.equipado) chips.append(el("span", "ad-chip eq", "Equipado"));
    det.append(chips);
    if (n.acao) det.append(el("div", "ad-acao", `Pronto: ${n.acao}`));
    if (n.max && n.nivel !== undefined) {
      const nv = el("div", "ad-nv"); nv.append(el("span", "", `${n.rank ? "Rank" : "Nível"} ${n.nivel} / ${n.max}`));
      det.append(nv);
      const bar = el("div", "ad-bar"), s = el("span"); s.style.width = `${Math.round(progressoNo(n) * 100)}%`; bar.append(s);
      det.append(bar, n.rank ? el("div", "ad-xp", n.nivel >= n.max ? "Rank máximo" : "") : el("div", "ad-xp", n.xpProx ? `XP: ${n.xpNivel} / ${n.xpProx} para o nível ${n.nivel + 1}` : "Nível máximo"));
    }
    if (n.descricao) det.append(el("p", "", n.descricao));
    const secao = (t: string, itens: string[], vazio = "") => {
      if (!itens.length && !vazio) return;
      det.append(el("h4", "", t));
      if (!itens.length) { det.append(el("p", "vazio", vazio)); return; }
      const ul = el("ul"); for (const x of itens) ul.append(el("li", "", x)); det.append(ul);
    };
    secao("Requisitos para o próximo nível", n.requisitos);
    secao("Bônus", n.linhas);
    secao("Desbloqueios", n.desbloqueios);
    if (n.opcoes?.length) {
      det.append(el("h4", "", n.opcoesTitulo ?? "Escolha"));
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
    if (n.recompensas.length) {
      det.append(el("h4", "", "Recompensas por nível"));
      const ul = el("ul", "ad-rec");
      for (const r of n.recompensas) { const li = el("li", r.ok ? "ok" : ""); li.append(el("b", "", `${r.ok ? "✓ " : ""}Nv ${r.nivel}`), document.createTextNode(r.texto)); ul.append(li); }
      det.append(ul);
    }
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
  btLista.addEventListener("click", () => card.classList.toggle("lista"));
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
  chk.addEventListener("change", () => { filtro = { ...filtro, mostrarBloqueados: chk.checked }; render(); });
  back.addEventListener("pointerdown", (e) => { if (e.target === back) close(); });
  new ResizeObserver(() => { if (aberto) ajustar(vista); }).observe(tela);

  function dicaPrimeira() {
    try { if (localStorage.getItem(LS_DICA)) return; localStorage.setItem(LS_DICA, "1"); } catch { return; }
    const d = el("div", "ad-dica"); d.setAttribute("role", "note");
    const touch = matchMedia("(pointer: coarse)").matches;
    d.append(el("b", "", "Como usar a árvore"), document.createTextNode(touch
      ? "Arraste para mover, use dois dedos para ampliar e toque num nó para ver os detalhes. Segure o dedo num nó para aproximar. ☰ Lista mostra tudo em texto; o ! dourado marca o que já dá para evoluir."
      : "Arraste para mover e use a roda do mouse para ampliar. Clique num nó para ver os detalhes e no personagem, no centro, para o resumo. A tecla K abre e fecha a árvore; o ! dourado marca o que já dá para evoluir."));
    const x = el("button", "", "×"); x.type = "button"; x.setAttribute("aria-label", "Entendi, fechar a dica");
    x.addEventListener("click", () => d.remove());
    d.append(x); tela.append(d);
    setTimeout(() => d.remove(), 20000);
  }
  function open() {
    if (aberto) return;
    aberto = true;
    back.classList.add("open");
    card.classList.remove("lista");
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
