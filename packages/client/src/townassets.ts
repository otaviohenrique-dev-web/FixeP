import Phaser from "phaser";

const TOWN_ASSETS = {
  tree: "/assets/props/brasalume/oak_tree.png",
  tree_birch: "/assets/props/brasalume/tree_birch.png",
  tree_apple: "/assets/props/brasalume/tree_apple.png",
  tree_cypress: "/assets/props/brasalume/tree_cypress.png",
  tree_linden: "/assets/props/brasalume/tree_linden.png",
  navio: "/assets/props/orla/navio.png",
  farol: "/assets/props/orla/farol.png",
  ruina: "/assets/props/orla/ruina.png",
  ossada: "/assets/props/orla/ossada.png",
  casa_queimada: "/assets/props/orla/casa_queimada.png",
  cabana: "/assets/props/orla/cabana.png",
  cais: "/assets/props/orla/cais.png",
  barco: "/assets/props/orla/barco.png",
  arvore_arco: "/assets/props/bosque/arvore_arco.png",
  salgueiro: "/assets/props/bosque/salgueiro.png",
  arvore_seca: "/assets/props/bosque/arvore_seca.png",
  mangue: "/assets/props/bosque/mangue.png",
  arvore_torta: "/assets/props/bosque/arvore_torta.png",
  woman: "/assets/npcs/brasalume/townswoman.png",
  cat: "/assets/animals/brasalume/cat.png",
  stall: "/assets/props/brasalume/market_stall.png",
  woman_se: "/assets/npcs/brasalume/townswoman_south_east.png",
  woman_nw: "/assets/npcs/brasalume/townswoman_north_west.png",
  cat_se: "/assets/animals/brasalume/cat_south_east.png",
  cat_nw: "/assets/animals/brasalume/cat_north_west.png",
  bench_x: "/assets/props/brasalume/bench_x.png",
  bench_y: "/assets/props/brasalume/bench_y.png",
  crates: "/assets/props/brasalume/crates.png",
  barrels: "/assets/props/brasalume/barrels.png",
  street_lamp: "/assets/props/brasalume/street_lamp.png",
  brazier: "/assets/props/brasalume/brazier.png",
  flower_planter: "/assets/props/brasalume/flower_planter.png",
  shrub: "/assets/props/brasalume/shrub.png",
  fountain: "/assets/props/brasalume/fountain.png",
  dog: "/assets/animals/brasalume/dog.png",
  boy: "/assets/npcs/brasalume/boy.png",
  girl: "/assets/npcs/brasalume/girl.png",
  porter: "/assets/npcs/brasalume/porter.png",
  adventurer: "/assets/npcs/brasalume/adventurer.png",
  handcart: "/assets/props/brasalume/handcart.png",
  notice_board: "/assets/props/brasalume/notice_board.png",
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
