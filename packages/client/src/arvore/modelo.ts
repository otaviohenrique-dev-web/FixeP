// ÁRVORE DO DESTINO · motor puro (sem DOM): tipos dos nós, layout radial automático, zoom/pan e filtros.
// Orientado a dados: cada RAMO (Combate, Profissões, ...) é um "provedor" (ramos.ts) que devolve uma lista plana de nós
// com `pai`. O layout calcula as posições a partir da hierarquia; a tela (ui.ts) só desenha o que este módulo entrega.
// O cliente nunca calcula resultado de jogo: os números vêm do servidor/shared e aqui só são organizados para mostrar.

export type EstadoNo = "bloqueado" | "disponivel" | "progresso" | "completo";

export interface RamoDef {
  id: string;
  nome: string;
  cor: string; // cor das arestas e dos nós do ramo
  emBreve?: boolean;
}

export interface Recompensa { nivel: number; texto: string; ok: boolean }
/** Botão de ação no painel do nó (ex.: escolher a skill da peça). `id` é opaco: quem monta a árvore decide o que ele faz. */
export interface OpcaoNo { id: string; rotulo: string; ativa: boolean; dica?: string; desativada?: boolean; motivo?: string } // desativada = botão travado; `motivo` aparece sob o botão

export interface NoDef {
  id: string;
  ramo: string; // RamoDef.id
  pai: string | null; // null = nó-raiz do ramo (liga ao centro/personagem)
  nome: string;
  icone: string; // chave de ICONES (ui.ts)
  estado: EstadoNo;
  nivel?: number;
  max?: number;
  xpNivel?: number; // XP dentro do nível atual
  xpProx?: number; // XP necessário para o próximo nível (0 = nível máximo)
  rank?: boolean; // nível é um "rank" de talento (sem XP): mostra n/max e a barra é n/max
  equipado?: boolean; // destaque: o item está equipado agora
  grupo?: boolean; // nó de agrupamento (sem nível próprio)
  emBreve?: boolean;
  subtitulo?: string;
  descricao?: string;
  requisitos: string[]; // "Abata criaturas de grau N+ com ..."
  recompensas: Recompensa[]; // marcos (1/25/50/75/100)
  desbloqueios: string[]; // skills e coisas que o nó libera
  linhas: string[]; // bônus atual e observações
  opcoes?: OpcaoNo[];
  opcoesTitulo?: string;
  familia?: { porNivel: number; parcela: number; total: number; max: number; membros: number; soma: number }; // nó de família: bônus compartilhado entre irmãs
  acao?: string; // há algo para fazer agora neste nó (ponto de talento, receita pronta...): vira o selo "!" e entra no filtro "o que posso evoluir"
}

/** Tudo que um provedor de ramo precisa para montar seus nós (estado do jogador, só leitura). */
export interface ContextoArvore {
  cls: string;
  nivel: number;
  nome: string;
  equip: { weapon?: string | null; offhand?: string | null; helmet?: string | null; armor?: string | null; boots?: string | null };
  slotEsc: string; // JSON das escolhas das peças (me.slotEsc)
  prof: { chave: string; xp: number; nivel: number; proximo: number; grauMin: number; marcos: number[] }[];
  emCombate?: boolean;
  cidade?: boolean; // zona segura (troca de variação e reset de talento só aqui)
  profissoesXp?: Record<string, number>; // XP de coleta por profissão (Evt.Profissoes)
  talentosJson?: string; // me.talentos
  talentosResets?: number;
  variacoesJson?: string; // me.variacoes
  poder?: number; // poder total (me.poder, oficial do servidor)
  inv?: InvArvore; // mochila e equipamento (Evt.Inv), para o ramo Craft
  pertoFerreira?: boolean; // dentro do alcance da Brasa (NPC_REACH): libera o atalho "Abrir a Ferreira"
}

/** O que o ramo Craft lê do inventário: quantidades por item, moedas, refino/gemas/durabilidade do que está vestido. */
export interface InvArvore {
  itens: Record<string, number>;
  tostoes: number;
  obolos: number;
  equipRf?: Record<string, number>;
  equipGm?: Record<string, string[]>;
  equipDu?: Record<string, number>;
}

export interface RamoProvedor {
  ramo: RamoDef;
  /** Nós do ramo (o primeiro, com pai null, é o nó-raiz do ramo). */
  construir(ctx: ContextoArvore): NoDef[];
}

// ------------------------------------------------------------------ layout radial
export const ANEL = 150; // distância entre anéis
export const FOLGA = 64; // distância mínima entre folhas vizinhas (maior que o diâmetro do nó)
export const RAIO_NO = 24;

export interface Pos { x: number; y: number; ang: number; r: number; prof: number }
export interface LayoutResultado { pos: Map<string, Pos>; limites: { minX: number; minY: number; maxX: number; maxY: number }; fatia: Map<string, { a0: number; a1: number }> }

const folhasDe = (filhos: Map<string, string[]>, id: string, memo: Map<string, number>): number => {
  const c = memo.get(id);
  if (c !== undefined) return c;
  const f = filhos.get(id) ?? [];
  const n = f.length ? f.reduce((s, x) => s + folhasDe(filhos, x, memo), 0) : 1;
  memo.set(id, n);
  return n;
};

/**
 * Posiciona os nós em volta do centro (0,0). Cada raiz (pai null) ganha uma fatia do círculo proporcional ao número
 * de folhas (mínimo 2), na ordem recebida, no sentido horário; a primeira fica centrada no topo. Dentro da fatia,
 * os filhos dividem o ângulo pelo número de folhas; o anel de cada nível cresce o suficiente para as folhas não se tocarem.
 * Determinística e sem efeitos colaterais.
 */
export function layoutRadial(nos: readonly { id: string; pai: string | null }[]): LayoutResultado {
  const filhos = new Map<string, string[]>();
  const ids = new Set(nos.map((n) => n.id));
  const raizes: string[] = [];
  for (const n of nos) {
    if (n.pai === null || !ids.has(n.pai)) raizes.push(n.id);
    else (filhos.get(n.pai) ?? filhos.set(n.pai, []).get(n.pai)!).push(n.id);
  }
  const memo = new Map<string, number>();
  const pesos = raizes.map((r) => Math.max(2, folhasDe(filhos, r, memo)));
  const soma = pesos.reduce((a, b) => a + b, 0) || 1;
  const pos = new Map<string, Pos>(), fatia = new Map<string, { a0: number; a1: number }>();
  let ang = -Math.PI / 2 - ((pesos[0] ?? 0) / soma) * Math.PI; // a primeira fatia fica centrada no topo

  raizes.forEach((raiz, i) => {
    const larg = (pesos[i] / soma) * Math.PI * 2;
    const a0 = ang, a1 = ang + larg;
    ang = a1;
    // profundidade máxima e folhas do ramo
    let profMax = 1;
    const medir = (id: string, d: number) => { profMax = Math.max(profMax, d); for (const f of filhos.get(id) ?? []) medir(f, d + 1); };
    medir(raiz, 1);
    const folhas = folhasDe(filhos, raiz, memo);
    const precisa = (folhas * FOLGA) / (larg * 0.9); // raio mínimo para as folhas caberem no arco
    const rMax = Math.max(profMax * ANEL, profMax > 1 ? precisa : 0);
    const raio = (d: number) => (d <= 1 ? ANEL : ANEL + ((rMax - ANEL) * (d - 1)) / Math.max(1, profMax - 1));
    const colocar = (id: string, b0: number, b1: number, d: number) => {
      const a = (b0 + b1) / 2, r = raio(d);
      pos.set(id, { x: Math.cos(a) * r, y: Math.sin(a) * r, ang: a, r, prof: d });
      fatia.set(id, { a0: b0, a1: b1 });
      const fs = filhos.get(id) ?? [];
      const tot = fs.reduce((s, f) => s + folhasDe(filhos, f, memo), 0) || 1;
      let c = b0;
      for (const f of fs) { const w = ((b1 - b0) * folhasDe(filhos, f, memo)) / tot; colocar(f, c, c + w, d + 1); c += w; }
    };
    colocar(raiz, a0, a1, 1);
  });

  let minX = 0, minY = 0, maxX = 0, maxY = 0;
  for (const p of pos.values()) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  return { pos, limites: { minX: minX - RAIO_NO * 3, minY: minY - RAIO_NO * 3, maxX: maxX + RAIO_NO * 3, maxY: maxY + RAIO_NO * 3 }, fatia };
}

// ------------------------------------------------------------------ zoom e arrastar
export interface Vista { x: number; y: number; k: number } // translação em px de tela e escala; ponto do mundo (wx,wy) → (x + wx*k, y + wy*k)
export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 2.5;
export interface Tamanho { w: number; h: number }
type Limites = LayoutResultado["limites"];

/** Limita escala e arrasto: o conteúdo nunca sai todo da tela (sempre sobra uma faixa visível). */
export function limitarVista(v: Vista, lim: Limites, tela: Tamanho): Vista {
  const k = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.k));
  // o centro da tela precisa ficar dentro da caixa do conteúdo (com folga): x de tela do centro = (w/2 - v.x)/k
  const cx = Math.min(lim.maxX, Math.max(lim.minX, (tela.w / 2 - v.x) / k));
  const cy = Math.min(lim.maxY, Math.max(lim.minY, (tela.h / 2 - v.y) / k));
  return { k, x: tela.w / 2 - cx * k, y: tela.h / 2 - cy * k };
}

/** Zoom ancorado num ponto da tela (a roda do mouse e a pinça usam isto): o ponto sob o cursor não se mexe. */
export function zoomEm(v: Vista, fator: number, px: number, py: number): Vista {
  const k = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.k * fator));
  const f = k / v.k;
  return { k, x: px - (px - v.x) * f, y: py - (py - v.y) * f };
}

/** Vista que centra o ponto do mundo (wx,wy) na tela, com a escala k. */
export const centrarEm = (wx: number, wy: number, k: number, tela: Tamanho): Vista => ({ k, x: tela.w / 2 - wx * k, y: tela.h / 2 - wy * k });

/** Escala inicial: a árvore toda cabe se for pequena; no celular começa mais perto do personagem. */
export const escalaInicial = (tela: Tamanho): number => { const menor = Math.min(tela.w, tela.h); return Math.min(1.1, Math.max(menor < 700 ? 0.7 : 0.45, menor / 640)); }; // celular: nunca menor que 0,7 para o nó ficar tocável

/** Culling: ids dos nós cujo círculo (com margem) cruza a tela. */
export function visiveis(pos: ReadonlyMap<string, Pos>, v: Vista, tela: Tamanho, margemMundo = RAIO_NO * 4): Set<string> {
  const out = new Set<string>();
  const x0 = -v.x / v.k - margemMundo, x1 = (tela.w - v.x) / v.k + margemMundo;
  const y0 = -v.y / v.k - margemMundo, y1 = (tela.h - v.y) / v.k + margemMundo;
  for (const [id, p] of pos) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) out.add(id);
  return out;
}

// ------------------------------------------------------------------ busca e filtro
/** minúsculas e sem acento, para a busca "Procurar…". */
export const normalizar = (s: string): string => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export interface Filtro { busca: string; mostrarBloqueados: boolean; soAcao?: boolean }
export interface FiltroResultado { visiveis: Set<string>; achados: Set<string> }

/**
 * Quais nós aparecem. Sem busca: todos (menos os bloqueados, se o filtro os esconde). Com busca: os que casam e todos os
 * seus ancestrais (para a aresta continuar ligada). Nós "em breve" contam como bloqueados.
 */
export function filtrarNos(nos: readonly NoDef[], f: Filtro): FiltroResultado {
  const porId = new Map(nos.map((n) => [n.id, n]));
  const q = normalizar(f.busca);
  const escondido = (n: NoDef) => (!f.mostrarBloqueados && n.estado === "bloqueado") || (!!f.soAcao && !n.acao);
  const achados = new Set<string>(), vis = new Set<string>();
  for (const n of nos) {
    if (escondido(n)) continue;
    if (q && !normalizar(`${n.nome} ${n.subtitulo ?? ""} ${n.desbloqueios.join(" ")}`).includes(q)) continue;
    achados.add(n.id);
  }
  for (const id of achados) { let c: NoDef | undefined = porId.get(id); while (c && !vis.has(c.id)) { vis.add(c.id); c = c.pai ? porId.get(c.pai) : undefined; } }
  // com "só o que dá para evoluir", os pais de um nó com ação ficam (mesmo sem ação) para a aresta continuar ligada
  // sem busca, nós ocultos também escondem seus filhos (a aresta não fica solta)
  if (!q) for (const id of [...vis]) { let c = porId.get(id); while (c?.pai) { if (!vis.has(c.pai)) { vis.delete(id); break; } c = porId.get(c.pai); } }
  return { visiveis: vis, achados: q ? achados : new Set() };
}

/** Progresso 0–1 do nível atual (para a barra de XP e o anel do nó). */
export const progressoNo = (n: Pick<NoDef, "xpNivel" | "xpProx" | "nivel" | "max">): number =>
  n.max && n.nivel !== undefined && n.nivel >= n.max ? 1 : n.xpProx ? Math.min(1, Math.max(0, (n.xpNivel ?? 0) / n.xpProx)) : 0;

/** Monta a lista plana de todos os ramos (na ordem recebida) e o layout; é o que a tela consome. */
export function montarArvore(provedores: readonly RamoProvedor[], ctx: ContextoArvore): { nos: NoDef[]; ramos: RamoDef[]; layout: LayoutResultado } {
  const nos: NoDef[] = [];
  for (const p of provedores) for (const n of p.construir(ctx)) nos.push(n);
  return { nos, ramos: provedores.map((p) => p.ramo), layout: layoutRadial(nos) };
}
