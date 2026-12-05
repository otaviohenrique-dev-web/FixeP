import Phaser from "phaser";

const TOWN_ASSETS = {
  tree: "/assets/props/brasalume/oak_tree.png",
  woman: "/assets/npcs/brasalume/townswoman.png",
  cat: "/assets/animals/brasalume/cat.png",
  stall: "/assets/props/brasalume/market_stall.png",
  woman_se: "/assets/npcs/brasalume/townswoman_south_east.png",
  woman_nw: "/assets/npcs/brasalume/townswoman_north_west.png",
  cat_se: "/assets/animals/brasalume/cat_south_east.png",
  cat_nw: "/assets/animals/brasalume/cat_north_west.png",
} as const;

export type TownAsset = keyof typeof TOWN_ASSETS;
export const townAssetKey = (asset: TownAsset) => `brasalume_${asset}`;

export async function loadTownAssets(scene: Phaser.Scene): Promise<void> {
  await Promise.all(Object.entries(TOWN_ASSETS).map(async ([asset, url]) => {
    const key = townAssetKey(asset as TownAsset);
    if (scene.textures.exists(key)) return;
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Não foi possível carregar ${url}`));
      img.src = url;
    });
    if (!scene.textures.exists(key)) scene.textures.addImage(key, image);
  }));
}
