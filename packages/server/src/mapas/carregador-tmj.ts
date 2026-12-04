// packages/server/src/mapas/carregador-tmj.ts
// Carrega e valida mapas .tmj no servidor Colyseus para colisão autoritativa e instanciamento de nós

import fs from 'node:fs/promises';
import path from 'node:path';
import {
  MapaParseadoFrixeP,
  TiledMapJSON,
  parsearMapaTmj,
  isTileBloqueado,
} from '@frixep/shared/src/tmj-loader';
import { RECURSOS_COLETA } from '@frixep/shared/src/coleta';

const cacheMapas = new Map<string, MapaParseadoFrixeP>();

export async function carregarMapaServidor(arquivoTmj: string): Promise<MapaParseadoFrixeP> {
  const cached = cacheMapas.get(arquivoTmj);
  if (cached) return cached;

  const caminhos = [
    path.resolve(process.cwd(), 'data/mapas', arquivoTmj),
    path.resolve(process.cwd(), 'packages/server/data/mapas', arquivoTmj),
  ];
  let caminho = caminhos[0];
  for (const candidato of caminhos) {
    try { await fs.access(candidato); caminho = candidato; break; } catch { /* tenta o layout seguinte */ }
  }
  const conteudo = await fs.readFile(caminho, 'utf-8');
  const jsonBruto = JSON.parse(conteudo) as TiledMapJSON;

  const mapa = parsearMapaTmj(jsonBruto);

  // Validação de integridade na inicialização da sala. Um mapa inválido não
  // entra no cache: continuar com nó desconhecido ou sobre colisão criaria
  // coleta impossível e divergência entre cliente e servidor.
  const erros: string[] = [];
  for (const no of mapa.nosColeta) {
    if (!RECURSOS_COLETA[no.recursoId]) {
      erros.push(`recurso desconhecido "${no.recursoId}" no objeto "${no.nome}" (id=${no.id})`);
    }
    if (isTileBloqueado(mapa, no.tileX, no.tileY)) {
      erros.push(`nó de coleta "${no.nome}" sobre tile bloqueado (${no.tileX}, ${no.tileY})`);
    }
  }
  if (erros.length) throw new Error(`[TMJ:${arquivoTmj}] mapa inválido: ${erros.join('; ')}`);

  cacheMapas.set(arquivoTmj, mapa);
  return mapa;
}

/** Carrega um mapa somente quando o artefato Tiled já foi publicado.
 * O fallback nulo mantém o mapa legado funcionando durante a migração. */
export async function carregarMapaServidorSeExistir(arquivoTmj: string): Promise<MapaParseadoFrixeP | null> {
  try { return await carregarMapaServidor(arquivoTmj); }
  catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

export function limparCacheMapas(): void {
  cacheMapas.clear();
}


