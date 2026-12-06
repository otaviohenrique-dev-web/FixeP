// packages/shared/src/tmj-loader.ts
// Parser unificado e puro (sem dependências de DOM/Phaser) para mapas .tmj (Tiled JSON)
// Compatível com mapas isométricos 240x240 (64x46 px) do FrixeP

export interface TiledProperty {
  name: string;
  type: 'string' | 'int' | 'float' | 'bool' | 'color' | 'file';
  value: string | number | boolean;
}

export interface TiledPoint {
  x: number;
  y: number;
}

export interface TiledObject {
  id: number;
  name: string;
  type?: string;
  class?: string; // Tiled >= 1.9 usa "class" no lugar de "type" em alguns exports
  x: number;
  y: number;
  width?: number;
  height?: number;
  point?: boolean;
  polygon?: TiledPoint[];
  properties?: TiledProperty[];
}

export interface TiledLayer {
  id: number;
  name: string;
  type: 'tilelayer' | 'objectgroup' | 'imagelayer' | 'group';
  visible: boolean;
  opacity: number;
  width?: number;
  height?: number;
  data?: number[];
  objects?: TiledObject[];
  properties?: TiledProperty[];
}

export interface TiledMapJSON {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  orientation: 'isometric' | 'orthogonal' | 'staggered' | 'hexagonal';
  layers: TiledLayer[];
  properties?: TiledProperty[];
}

export interface NoColetaSpawn {
  id: number;
  nome: string;
  tileX: number;
  tileY: number;
  pixelX: number;
  pixelY: number;
  recursoId: string;
  poi: boolean;
  /** retângulo [x0, y0, x1, y1] em tiles onde o nó pode nascer (propriedade `area`); sem ela vale o mapa todo */
  area?: [number, number, number, number];
}

export interface PortalMapa {
  id: number;
  nome: string;
  tileX: number;
  tileY: number;
  destinoZona: string;
  destinoSpawn: string;
}

export interface SpawnJogadorMapa {
  id: number;
  nome: string;
  tileX: number;
  tileY: number;
}

export interface TerritorioMapa {
  id: number;
  territorioId: string;
  nome: string;
  poligonoTiles: TiledPoint[];
}

export interface MapaParseadoFrixeP {
  largura: number;
  altura: number;
  tileWidth: number;
  tileHeight: number;
  gridColisao: Uint8Array; // 0 = livre, 1 = bloqueado (tile inteiro), 2 = tronco (só um círculo pequeno no centro do tile bloqueia: árvores)
  nosColeta: NoColetaSpawn[];
  portais: PortalMapa[];
  spawns: Record<string, SpawnJogadorMapa>;
  territorios: TerritorioMapa[];
  camadasTiles: {
    chao?: number[];
    decoracao?: number[];
    objetos?: number[];
  };
}

function lerArea(txt: string): [number, number, number, number] | undefined {
  const v = txt.split(',').map(Number);
  return v.length === 4 && v.every(Number.isFinite) ? [v[0], v[1], v[2], v[3]] : undefined;
}

function lerPropriedade<T extends string | number | boolean>(
  props: TiledProperty[] | undefined,
  chave: string,
  padrao: T
): T {
  if (!props) return padrao;
  const encontrada = props.find((p) => p.name === chave);
  return encontrada !== undefined ? (encontrada.value as T) : padrao;
}

/**
 * Converte coordenadas de objeto do Tiled (em pixels no espaço isométrico)
 * para índices de tile (tileX, tileY).
 * No Tiled isométrico, o eixo X/Y de objetos usa tileheight como unidade base.
 */
export function tiledPixelParaTileIso(
  pixelX: number,
  pixelY: number,
  tileHeight: number
): { tileX: number; tileY: number } {
  const tileX = Math.floor(pixelX / tileHeight);
  const tileY = Math.floor(pixelY / tileHeight);
  return { tileX, tileY };
}

/**
 * Faz o parse completo de um arquivo .tmj já carregado em memória.
 */
export function parsearMapaTmj(tmj: TiledMapJSON): MapaParseadoFrixeP {
  const { width, height, tilewidth, tileheight, layers } = tmj;
  const totalTiles = width * height;
  const gridColisao = new Uint8Array(totalTiles);

  const nosColeta: NoColetaSpawn[] = [];
  const portais: PortalMapa[] = [];
  const spawns: Record<string, SpawnJogadorMapa> = {};
  const territorios: TerritorioMapa[] = [];
  const camadasTiles: MapaParseadoFrixeP['camadasTiles'] = {};

  for (const layer of layers) {
    const nomeNorm = layer.name.toLowerCase().trim();

    if (layer.type === 'tilelayer' && Array.isArray(layer.data)) {
      if (nomeNorm === 'colisao') {
        for (let i = 0; i < totalTiles; i++) {
          // Qualquer GID diferente de 0 na camada "colisao" bloqueia o tile
          gridColisao[i] = layer.data[i] === 2 ? 2 : layer.data[i] !== 0 ? 1 : 0;
        }
      } else if (nomeNorm === 'chao') {
        camadasTiles.chao = layer.data;
      } else if (nomeNorm === 'decoracao') {
        camadasTiles.decoracao = layer.data;
      } else if (nomeNorm === 'objetos') {
        camadasTiles.objetos = layer.data;
      }
    }

    if (layer.type === 'objectgroup' && nomeNorm === 'pontos' && Array.isArray(layer.objects)) {
      for (const obj of layer.objects) {
        const tipoObj = (obj.type || obj.class || '').toLowerCase().trim();
        const { tileX, tileY } = tiledPixelParaTileIso(obj.x, obj.y, tileheight);

        if (tipoObj === 'coleta') {
          const recursoId = lerPropriedade<string>(obj.properties, 'recurso_id', '');
          if (!recursoId) continue;

          nosColeta.push({
            id: obj.id,
            nome: obj.name || `no_${obj.id}`,
            tileX,
            tileY,
            pixelX: obj.x,
            pixelY: obj.y,
            recursoId,
            poi: lerPropriedade<boolean>(obj.properties, 'poi', false),
            area: lerArea(lerPropriedade<string>(obj.properties, 'area', '')),
          });
        } else if (tipoObj === 'portal') {
          portais.push({
            id: obj.id,
            nome: obj.name || `portal_${obj.id}`,
            tileX,
            tileY,
            destinoZona: lerPropriedade<string>(obj.properties, 'destino_zona', ''),
            destinoSpawn: lerPropriedade<string>(obj.properties, 'destino_spawn', 'padrao'),
          });
        } else if (tipoObj === 'spawn') {
          const key = obj.name || 'padrao';
          spawns[key] = {
            id: obj.id,
            nome: key,
            tileX,
            tileY,
          };
        } else if (tipoObj === 'territorio' && Array.isArray(obj.polygon)) {
          const territorioId = lerPropriedade<string>(obj.properties, 'territorio_id', obj.name);
          const poligonoTiles = obj.polygon.map((pt) => {
            const tile = tiledPixelParaTileIso(obj.x + pt.x, obj.y + pt.y, tileheight);
            return { x: tile.tileX, y: tile.tileY };
          });
          territorios.push({
            id: obj.id,
            territorioId,
            nome: obj.name || territorioId,
            poligonoTiles,
          });
        }
      }
    }
  }

  return {
    largura: width,
    altura: height,
    tileWidth: tilewidth,
    tileHeight: tileheight,
    gridColisao,
    nosColeta,
    portais,
    spawns,
    territorios,
    camadasTiles,
  };
}

export function isTileBloqueado(mapa: MapaParseadoFrixeP, tileX: number, tileY: number): boolean {
  if (tileX < 0 || tileY < 0 || tileX >= mapa.largura || tileY >= mapa.altura) {
    return true;
  }
  return mapa.gridColisao[tileY * mapa.largura + tileX] > 0;
}

/** Raio do tronco (tile de valor 2 na colisão): árvores bloqueiam só este círculo, não o tile inteiro. */
export const TRONCO_RAIO = 0.2;

/** Um círculo de `raio` centrado em (x, y) cabe aqui? Paredes e água (valor 1) bloqueiam os tiles que o círculo toca; troncos (valor 2), só o círculo pequeno do centro. */
export function pontoAndavel(mapa: MapaParseadoFrixeP, x: number, y: number, raio: number): boolean {
  for (let tx = Math.floor(x - raio + 0.5); tx <= Math.floor(x + raio + 0.5); tx++) {
    for (let ty = Math.floor(y - raio + 0.5); ty <= Math.floor(y + raio + 0.5); ty++) {
      if (tx < 0 || ty < 0 || tx >= mapa.largura || ty >= mapa.altura) return false;
      const v = mapa.gridColisao[ty * mapa.largura + tx];
      if (v === 1) return false;
      if (v === 2 && Math.hypot(x - tx, y - ty) < TRONCO_RAIO + raio) return false;
    }
  }
  return true;
}


