import { COLETA_MAO, GRAUS, PROFISSOES_LISTA, type Grau, type ProfissaoId } from "./profissoes";

export type TipoFerramenta = 'picareta' | 'machado' | 'foice' | 'faca_esfola';

export type ModoPvpZona = 'segura' | 'pvp_drop_mochila';

export interface DefinicaoRecurso {
  id: string;
  nome: string;
  tier: Grau; // grau do material (profissoes.ts)
  profissao: ProfissaoId;
  ferramentaNecessaria: TipoFerramenta;
  maoLivre: boolean; // coleta sem ferramenta (a categoria inicial)
  tempoColetaMs: number;
  cargasMaximas: number;
  recargaTotalSegundos: number; // de zero ao máximo de cargas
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

/**
 * Um recurso (nó) por material de profissão; tempos, cargas, recarga e XP vêm do grau. Há ainda um recurso de mãos vazias
 * por profissão (`maoLivre`). O nível da profissão libera o grau; a ferramenta decide a velocidade (e se dá para coletar).
 */
export const RECURSOS_COLETA: Record<string, DefinicaoRecurso> = Object.fromEntries(
  PROFISSOES_LISTA.flatMap((p) => [p.aMao, ...p.materiais].map((mat): [string, DefinicaoRecurso] => {
    const maoLivre = mat === p.aMao;
    const g = maoLivre ? COLETA_MAO : GRAUS[mat.grau];
    return [mat.recursoId, {
      id: mat.recursoId, nome: mat.no, tier: mat.grau, profissao: p.id, ferramentaNecessaria: p.ferramenta, maoLivre,
      tempoColetaMs: g.tempoColetaMs, cargasMaximas: g.cargas, recargaTotalSegundos: g.recargaTotalSegundos, itemDropId: mat.itemId,
      quantidadeMin: g.quantidadeMin, quantidadeMax: g.quantidadeMax, xpProfissao: g.xp,
    }];
  })),
);

/** Ferramenta acima do grau do recurso: cada grau de diferença divide o tempo por este fator. */
export const FERRAMENTA_ACELERA = 1.5;
/** Ferramenta um grau abaixo do recurso: o tempo é multiplicado por isto (dois graus abaixo não coleta). */
export const FERRAMENTA_FRACA_MULT = 2;
/** Tempo de canalização com a ferramenta de grau `grauFerramenta` (0 = nenhuma). null = não dá para coletar. */
export function tempoComFerramenta(r: DefinicaoRecurso, grauFerramenta: number): number | null {
  if (r.maoLivre) return r.tempoColetaMs;
  const acima = grauFerramenta - r.tier;
  if (!grauFerramenta || acima < -1) return null;
  return acima < 0 ? r.tempoColetaMs * FERRAMENTA_FRACA_MULT : Math.round(r.tempoColetaMs / FERRAMENTA_ACELERA ** acima);
}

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
/** Intervalo do rodízio de lugares (três levas desencontradas). Um nó só muda se o personagem o esgotou, na primeira virada depois disso. */
export const COLETA_ROTACAO_S = 600;

export type ColetaEvent =
  // nós [id, x, y] onde estão agora PARA ESTE personagem; esgotados = ids sem carga. O tempo de volta nunca vai ao cliente.
  | { s: "estado"; nos: [number, number, number][]; esgotados: number[] }
  | { s: "inicio"; id: number; ms: number }
  | { s: "fim" };
