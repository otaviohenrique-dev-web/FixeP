// packages/client/src/mapas/renderizador-tmj.ts
// Integração do mapa .tmj no cliente Phaser 3 com câmera 45° (64x46 px) e culling de viewport (REQ-4.3)

import Phaser from 'phaser';
import {
  MapaParseadoFrixeP,
  TiledMapJSON,
  parsearMapaTmj,
} from '@frixep/shared/src/tmj-loader';

export class RenderizadorMapaIso {
  private scene: Phaser.Scene;
  private mapa!: MapaParseadoFrixeP;
  private spritesAtivos = new Map<string, Phaser.GameObjects.Image>();
  private texturaTilesetKey: string;

  constructor(scene: Phaser.Scene, texturaTilesetKey: string) {
    this.scene = scene;
    this.texturaTilesetKey = texturaTilesetKey;
  }

  public carregarDeCachePhaser(cacheJsonKey: string): MapaParseadoFrixeP {
    const raw = this.scene.cache.json.get(cacheJsonKey) as TiledMapJSON;
    this.mapa = parsearMapaTmj(raw);
    return this.mapa;
  }

  /**
   * Converte coordenadas de tile (tileX, tileY) para posição de tela isométrica (losango 64x46 px).
   */
  public tileParaTelaIso(tileX: number, tileY: number): { x: number; y: number } {
    const halfW = this.mapa.tileWidth / 2;  // 32
    const halfH = this.mapa.tileHeight / 2; // 23
    return {
      x: (tileX - tileY) * halfW,
      y: (tileX + tileY) * halfH,
    };
  }

  /**
   * Converte posição de tela isométrica para índices de tile (tileX, tileY).
   */
  public telaIsoParaTile(worldX: number, worldY: number): { tileX: number; tileY: number } {
    const halfW = this.mapa.tileWidth / 2;
    const halfH = this.mapa.tileHeight / 2;
    const tileX = Math.floor((worldX / halfW + worldY / halfH) / 2);
    const tileY = Math.floor((worldY / halfH - worldX / halfW) / 2);
    return { tileX, tileY };
  }

  /**
   * Atualiza apenas os tiles visíveis na câmera (culling para manter 60 FPS em mapas 240x240).
   * Deve ser chamado no update() da Scene quando a câmera se mover.
   */
  public atualizarViewport(margemTiles = 4): void {
    if (!this.mapa || !this.mapa.camadasTiles.chao) return;

    const cam = this.scene.cameras.main;
    const cantoSupEsq = this.telaIsoParaTile(cam.worldView.left, cam.worldView.top);
    const cantoInfDir = this.telaIsoParaTile(cam.worldView.right, cam.worldView.bottom);
    const cantoSupDir = this.telaIsoParaTile(cam.worldView.right, cam.worldView.top);
    const cantoInfEsq = this.telaIsoParaTile(cam.worldView.left, cam.worldView.bottom);

    const minX = Math.max(0, Math.min(cantoSupEsq.tileX, cantoInfEsq.tileX) - margemTiles);
    const maxX = Math.min(this.mapa.largura - 1, Math.max(cantoSupDir.tileX, cantoInfDir.tileX) + margemTiles);
    const minY = Math.max(0, Math.min(cantoSupEsq.tileY, cantoSupDir.tileY) - margemTiles);
    const maxY = Math.min(this.mapa.altura - 1, Math.max(cantoInfEsq.tileY, cantoInfDir.tileY) + margemTiles);

    const visiveisNestaFrame = new Set<string>();

    const camadas = ["chao", "decoracao", "objetos"] as const;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const idx = y * this.mapa.largura + x;
      const pos = this.tileParaTelaIso(x, y);
      for (const [ordem, nome] of camadas.entries()) {
        const gid = this.mapa.camadasTiles[nome]?.[idx];
        if (!gid) continue;
        const key = `${nome}_${x}_${y}`;
        visiveisNestaFrame.add(key);
        if (!this.spritesAtivos.has(key)) {
          // GID do Tiled começa em 1; frames do Phaser começam em 0.
          const sprite = this.scene.add.image(pos.x, pos.y - ordem * this.mapa.tileHeight, this.texturaTilesetKey, gid - 1);
          sprite.setDepth(pos.y + ordem * 0.01);
          this.spritesAtivos.set(key, sprite);
        }
      }
    }

    // Destrói sprites que saíram da visão da câmera
    for (const [key, sprite] of this.spritesAtivos.entries()) {
      if (!visiveisNestaFrame.has(key)) {
        sprite.destroy();
        this.spritesAtivos.delete(key);
      }
    }
  }
}


