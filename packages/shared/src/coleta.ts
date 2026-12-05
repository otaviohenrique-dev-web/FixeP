export type TipoFerramenta = 'picareta' | 'machado' | 'foice' | 'faca_esfola';

export type ModoPvpZona = 'segura' | 'pvp_drop_mochila';

export interface DefinicaoRecurso {
  id: string;
  nome: string;
  tier: 1 | 2 | 3;
  ferramentaNecessaria: TipoFerramenta;
  tierMinimoFerramenta: 1 | 2 | 3;
  tempoColetaMs: number;
  cargasMaximas: number;
  respawnSegundos: number;
  itemDropId: string;
  quantidadeMin: number;
  quantidadeMax: number;
  xpProfissao: number;
}

export interface ConfiguracaoZona {
  id: string;
  nome: string;
  larguraTiles: number;
  alturaTiles: number;
  modoPvp: ModoPvpZona;
  nosIndividuaisPorJogador: boolean; // true na Zona 1, false nas Zonas 2 e 3
  conexoesPermitidas: string[];
}

// Velocidade base sugerida para cruzar 240 tiles em ~150s (2m30s):
// 240 tiles / 150s = 1.6 tiles/segundo a pé (~2.67 tiles/s com montaria para ~90s)
export const VELOCIDADE_BASE_TILES_SEG = 1.6;
export const MULTIPLICADOR_MONTARIA_GALOPE = 1.67;

export const RECURSOS_COLETA: Record<string, DefinicaoRecurso> = {
  // --- TIER 1 (Zona 1 - Segura) ---
  cobre_bruto: {
    id: 'cobre_bruto',
    nome: 'Veio de Cobre',
    tier: 1,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 1,
    tempoColetaMs: 3000,
    cargasMaximas: 3,
    respawnSegundos: 60,
    itemDropId: 'minerio_cobre',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 10,
  },
  madeira_comum: {
    id: 'madeira_comum',
    nome: 'Pinheiro Jovem',
    tier: 1,
    ferramentaNecessaria: 'machado',
    tierMinimoFerramenta: 1,
    tempoColetaMs: 3000,
    cargasMaximas: 3,
    respawnSegundos: 60,
    itemDropId: 'tora_pinheiro',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 10,
  },
  erva_simples: {
    id: 'erva_simples',
    nome: 'Broto de Sangue-folha',
    tier: 1,
    ferramentaNecessaria: 'foice',
    tierMinimoFerramenta: 1,
    tempoColetaMs: 2500,
    cargasMaximas: 2,
    respawnSegundos: 45,
    itemDropId: 'folha_sangue',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 10,
  },

  // --- TIER 2 (Zona 2 - Disputa / Drop de Mochila) ---
  ferro_bruto: {
    id: 'ferro_bruto',
    nome: 'Veio de Ferro Negro',
    tier: 2,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 2,
    tempoColetaMs: 4000,
    cargasMaximas: 4,
    respawnSegundos: 150,
    itemDropId: 'minerio_ferro',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 25,
  },
  madeira_nobre: {
    id: 'madeira_nobre',
    nome: 'Carvalho Cinzento',
    tier: 2,
    ferramentaNecessaria: 'machado',
    tierMinimoFerramenta: 2,
    tempoColetaMs: 4000,
    cargasMaximas: 4,
    respawnSegundos: 150,
    itemDropId: 'tora_carvalho',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 25,
  },
  gema_bruta: {
    id: 'gema_bruta',
    nome: 'Afloramento Cristalino',
    tier: 2,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 2,
    tempoColetaMs: 4500,
    cargasMaximas: 2,
    respawnSegundos: 240,
    itemDropId: 'cristal_bruto',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 35,
  },

  // --- TIER 3 (Zona 3 - Perigosa / Drop de Mochila) ---
  metal_ancestral: {
    id: 'metal_ancestral',
    nome: 'Veio de Umbrário',
    tier: 3,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 3,
    tempoColetaMs: 5000,
    cargasMaximas: 5,
    respawnSegundos: 300,
    itemDropId: 'minerio_umbrario',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 60,
  },
  erva_sombria: {
    id: 'erva_sombria',
    nome: 'Raiz do Abismo',
    tier: 3,
    ferramentaNecessaria: 'foice',
    tierMinimoFerramenta: 3,
    tempoColetaMs: 4500,
    cargasMaximas: 3,
    respawnSegundos: 240,
    itemDropId: 'raiz_abismo',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 55,
  },
};

export const ZONAS_INICIAIS: Record<string, ConfiguracaoZona> = {
  brasalume: {
    id: 'brasalume',
    nome: 'Brasalume',
    larguraTiles: 120,
    alturaTiles: 120,
    modoPvp: 'segura',
    nosIndividuaisPorJogador: true,
    conexoesPermitidas: ['zona_1'],
  },
  zona_1: {
    id: 'zona_1',
    nome: 'Orla de Cinzas',
    larguraTiles: 240,
    alturaTiles: 240,
    modoPvp: 'segura',
    nosIndividuaisPorJogador: true,
    conexoesPermitidas: ['brasalume', 'zona_2'],
  },
  zona_2: {
    id: 'zona_2',
    nome: 'Bosque Retorcido',
    larguraTiles: 240,
    alturaTiles: 240,
    modoPvp: 'pvp_drop_mochila',
    nosIndividuaisPorJogador: false,
    conexoesPermitidas: ['zona_1', 'zona_3'],
  },
  zona_3: {
    id: 'zona_3',
    nome: 'Fenda do Eclipse',
    larguraTiles: 240,
    alturaTiles: 240,
    modoPvp: 'pvp_drop_mochila',
    nosIndividuaisPorJogador: false,
    conexoesPermitidas: ['zona_2'],
  },
};



/** Distância máxima (tiles) entre o personagem e o nó para coletar. */
export const COLETA_ALCANCE = 1.8;
/** De quanto em quanto tempo cada nó muda de lugar (em três levas desencontradas, para o mapa não trocar todo de uma vez). */
export const COLETA_ROTACAO_S = 600;

export type ColetaEvent =
  | { s: "estado"; nos: [number, number, number][]; esgotados: [number, number][] } // nós [id, x, y] onde estão agora; esgotados [id, segundos para voltar]
  | { s: "inicio"; id: number; ms: number }
  | { s: "fim" };
