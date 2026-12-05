import { GRAUS, PROFISSOES_LISTA, type Grau, type ProfissaoId } from "./profissoes";

export type TipoFerramenta = 'picareta' | 'machado' | 'foice' | 'faca_esfola';

export type ModoPvpZona = 'segura' | 'pvp_drop_mochila';

export interface DefinicaoRecurso {
  id: string;
  nome: string;
  tier: Grau; // grau do material (profissoes.ts)
  profissao: ProfissaoId;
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

/** Um recurso (nó) por material de profissão; tempos, cargas, retorno e XP vêm do grau. Uma ferramenta serve a todos os graus: quem libera o grau é o nível. */
export const RECURSOS_COLETA: Record<string, DefinicaoRecurso> = Object.fromEntries(
  PROFISSOES_LISTA.flatMap((p) => p.materiais.map((mat): [string, DefinicaoRecurso] => {
    const g = GRAUS[mat.grau];
    return [mat.recursoId, {
      id: mat.recursoId, nome: mat.no, tier: mat.grau, profissao: p.id, ferramentaNecessaria: p.ferramenta, tierMinimoFerramenta: 1,
      tempoColetaMs: g.tempoColetaMs, cargasMaximas: g.cargas, respawnSegundos: g.respawnSegundos, itemDropId: mat.itemId,
      quantidadeMin: g.quantidadeMin, quantidadeMax: g.quantidadeMax, xpProfissao: g.xp,
    }];
  })),
);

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
