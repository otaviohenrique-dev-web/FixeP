import type { TipoFerramenta } from "./coleta";
import type { Rarity } from "./items";

/**
 * Profissões de coleta: graus (raridade), níveis, XP e os 24 materiais. O servidor decide tudo; o cliente só exibe.
 * Dados puros (sem imports de runtime): items.ts gera os itens e coleta.ts gera os nós a partir daqui.
 */

export type Grau = 1 | 2 | 3;

export interface DefinicaoGrau {
  grau: Grau;
  nome: string;
  raridade: Rarity; // raridade do item (cor na mochila)
  cor: string;
  nivelNecessario: Grau; // nível da profissão que libera o grau
  tempoColetaMs: number;
  cargas: number;
  recargaTotalSegundos: number; // de zero cargas até o máximo; cada carga volta sozinha a cada total / cargas
  quantidadeMin: number;
  quantidadeMax: number;
  xp: number; // por carga coletada
}

/** Os graus (e tudo o que muda com eles) ficam só aqui: mudar a raridade da coleta é mexer nesta tabela. */
export const GRAUS: Record<Grau, DefinicaoGrau> = {
  1: { grau: 1, nome: "Profano", raridade: "common", cor: "#f2f2f2", nivelNecessario: 1, tempoColetaMs: 3000, cargas: 3, recargaTotalSegundos: 300, quantidadeMin: 1, quantidadeMax: 3, xp: 10 },
  2: { grau: 2, nome: "Amaldiçoado", raridade: "rare", cor: "#2f8bff", nivelNecessario: 2, tempoColetaMs: 4500, cargas: 2, recargaTotalSegundos: 600, quantidadeMin: 1, quantidadeMax: 2, xp: 30 },
  3: { grau: 3, nome: "Abissal", raridade: "legendary", cor: "#ff9d2e", nivelNecessario: 3, tempoColetaMs: 7000, cargas: 1, recargaTotalSegundos: 900, quantidadeMin: 1, quantidadeMax: 1, xp: 80 },
};
export const GRAUS_LISTA: readonly DefinicaoGrau[] = Object.values(GRAUS);

/** XP total da profissão para chegar a cada nível (nível 1, 2, 3). O XP para no último limiar. */
export const PROFISSAO_XP_NIVEL: readonly number[] = [0, 300, 1800];
export const PROFISSAO_NIVEL_MAX = PROFISSAO_XP_NIVEL.length;
export const PROFISSAO_XP_MAX = PROFISSAO_XP_NIVEL[PROFISSAO_NIVEL_MAX - 1];

/** Recursos de mãos vazias (categoria inicial): sem ferramenta, na zona azul, exigem só o nível 1. São os ingredientes das ferramentas de grau 1. */
export const COLETA_MAO = { nome: "À mão", cor: "#d9cba8", tempoColetaMs: 2500, cargas: 3, recargaTotalSegundos: 180, quantidadeMin: 1, quantidadeMax: 2, xp: 5 } as const;

export type ProfissaoId = "mineracao" | "herborismo" | "esfolamento" | "lenhador";

export interface DefinicaoMaterial {
  recursoId: string; // id do nó de coleta
  itemId: string;
  nome: string;
  no: string; // nome do nó no mapa
  grau: Grau;
  cor: string; // cor do desenho do nó
}

export interface DefinicaoProfissao {
  id: ProfissaoId;
  area: string;
  nome: string;
  titulos: readonly [string, string, string]; // um por nível
  ferramenta: TipoFerramenta;
  materiais: readonly DefinicaoMaterial[];
  aMao: DefinicaoMaterial; // o recurso que se pega sem ferramenta (fora da lista dos graus)
}

const m = (grau: Grau, recursoId: string, nome: string, no: string, cor: string): DefinicaoMaterial => ({ grau, recursoId, itemId: `mat_${recursoId}`, nome, no, cor });

export const PROFISSOES: Record<ProfissaoId, DefinicaoProfissao> = {
  mineracao: {
    id: "mineracao", area: "Mineração e Escavação", nome: "Escavador de Abismos", ferramenta: "picareta",
    titulos: ["Quebra-Pedras", "Garimpeiro das Sombras", "Mestre do Subsolo"],
    aMao: m(1, "pedra_solta", "Pedra Lascada", "Pedras Soltas", "#a8a29a"),
    materiais: [
      m(1, "ferro_bruto", "Ferro Bruto", "Veio de Ferro Bruto", "#c07a4a"),
      m(1, "pedra_negra", "Pedra Negra", "Rocha Negra", "#3b3844"),
      m(2, "prata_palida", "Prata Pálida", "Veio de Prata Pálida", "#cfe0ec"),
      m(2, "obsidiana_sangrenta", "Obsidiana Sangrenta", "Lasca de Obsidiana Sangrenta", "#a3202e"),
      m(3, "estilhaco_eclipse", "Estilhaço de Eclipse", "Fenda do Eclipse", "#8b5cf6"),
      m(3, "minerio_alma", "Minério de Alma", "Veio de Almas", "#4ff0d0"),
    ],
  },
  herborismo: {
    id: "herborismo", area: "Herborismo e Botânica", nome: "Colhedor de Pragas", ferramenta: "foice",
    titulos: ["Catador de Raízes", "Ervanário Maldito", "Senhor da Flora Pútrida"],
    aMao: m(1, "fibra_silvestre", "Fibra Áspera", "Fibras Silvestres", "#b9a566"),
    materiais: [
      m(1, "musgo_cinzento", "Musgo Cinzento", "Moita de Musgo Cinzento", "#8d9a8a"),
      m(1, "erva_cicuta", "Erva-Cicuta", "Touceira de Cicuta", "#6f9a3a"),
      m(2, "flor_cadaver", "Flor-Cadáver", "Flor-Cadáver", "#b0456a"),
      m(2, "esporo_nevoa", "Esporo da Névoa", "Fungo da Névoa", "#a9c4e8"),
      m(3, "lagrima_mandragora", "Lágrima de Mandrágora", "Mandrágora Chorosa", "#58c8ff"),
      m(3, "lotus_vazio", "Lótus do Vazio", "Lótus do Vazio", "#b25cff"),
    ],
  },
  esfolamento: {
    id: "esfolamento", area: "Esfolamento e Caça", nome: "Esfolador de Aberrações", ferramenta: "faca_esfola",
    titulos: ["Retalhador", "Esfolador de Feras", "Açougueiro de Pesadelos"],
    aMao: m(1, "resto_carcaca", "Tendão Roído", "Restos de Carcaça", "#9a5a50"),
    materiais: [
      m(1, "couro_rasgado", "Couro Rasgado", "Carcaça Rasgada", "#8a5a3c"),
      m(1, "osso_fendido", "Osso Fendido", "Ossada Fendida", "#d8cfb4"),
      m(2, "escama_quimera", "Escama de Quimera", "Carcaça de Quimera", "#3fa58a"),
      m(2, "glandula_acida", "Glândula Ácida", "Carcaça Ácida", "#b6d83a"),
      m(3, "coracao_petrificado", "Coração Petrificado", "Colosso Petrificado", "#8f8a99"),
      m(3, "pele_demonio", "Pele de Demônio", "Cadáver de Demônio", "#d4362c"),
    ],
  },
  lenhador: {
    id: "lenhador", area: "Extração de Madeira", nome: "Lenhador de Bosques Mortos", ferramenta: "machado",
    titulos: ["Cortador de Galhos", "Lenhador Sombrio", "Carrasco das Florestas"],
    aMao: m(1, "galho_caido", "Galho Ressequido", "Galhos Caídos", "#8a6a48"),
    materiais: [
      m(1, "madeira_podre", "Madeira Podre", "Toco Apodrecido", "#6f6a3e"),
      m(1, "tronco_cinzento", "Tronco Cinzento", "Árvore Cinzenta", "#8b8780"),
      m(2, "madeira_sangue", "Madeira de Sangue", "Árvore Sangrenta", "#9c2f2f"),
      m(2, "ebano_retorcido", "Ébano Retorcido", "Ébano Retorcido", "#3a2c3f"),
      m(3, "raiz_arvore_forca", "Raiz da Árvore-Forca", "Árvore-Forca", "#c0964a"),
      m(3, "cerne_petrificado", "Cerne Petrificado", "Cerne Petrificado", "#7fb6c8"),
    ],
  },
};
export const PROFISSOES_LISTA: readonly DefinicaoProfissao[] = Object.values(PROFISSOES);

/** XP guardado por profissão (ausente = 0). */
export type XpProfissoes = Partial<Record<ProfissaoId, number>>;
export const ehProfissao = (id: string): id is ProfissaoId => Object.prototype.hasOwnProperty.call(PROFISSOES, id);
export const xpValido = (xp: unknown): number => Math.min(PROFISSAO_XP_MAX, Math.max(0, Math.floor(Number(xp) || 0)));
export function nivelProfissao(xp: number): Grau {
  let n = 1;
  while (n < PROFISSAO_NIVEL_MAX && xp >= PROFISSAO_XP_NIVEL[n]) n++;
  return n as Grau;
}
export const tituloProfissao = (id: ProfissaoId, nivel: number): string => PROFISSOES[id].titulos[nivel - 1];
/** Soma XP (nunca passa do teto); `subiu` = o novo nível, se mudou. */
export function ganharXpProfissao(xp: number, ganho: number): { xp: number; subiu: Grau | null } {
  const novo = xpValido(xp + ganho), n = nivelProfissao(novo);
  return { xp: novo, subiu: n > nivelProfissao(xp) ? n : null };
}

/** Estado enviado ao dono: XP de todas e, se acabou de subir, qual e para que nível. */
export interface ProfissoesEvent { xp: XpProfissoes; subiu?: { id: ProfissaoId; nivel: Grau } }
