import Phaser from "phaser";
import { HX, HY, alturaTile, setAlturas, profundidade } from "./iso";
import { parsearMapaTmj, type Risco } from "@frixep/shared";
import type { NoMapa } from "./gathering";
import { townAssetKey, type TownAsset } from "./townassets";

/**
 * Zonas grandes feitas em .tmj: o chão é desenhado em blocos de CHUNK x CHUNK tiles, criados só perto da câmera e descartados longe dela
 * (uma textura única de 240x240 passaria do limite do navegador). A colisão é do servidor.
 */
const CHUNK = 16, TW = HX * 2, TH = HY * 2;
/** Quanto mais fundo, mais escuro: véu sobre o chão e tom das árvores (a azul fica como está). */
const SOMBRA: Partial<Record<Risco, { veu: string; deco: number }>> = {
  amarela: { veu: "rgba(48,36,6,.45)", deco: 0xb0a070 },
  preta: { veu: "rgba(14,4,30,.64)", deco: 0x71607f },
};
const DECO: Record<number, [TownAsset, number]> = { 1: ["tree", 0.95], 2: ["tree_cypress", 0.9], 3: ["tree_birch", 0.9], 4: ["shrub", 0.6] };
/** Bosque Retorcido (zona amarela): árvores de pântano no lugar das comuns. Origem no pé do tronco, que não é sempre o meio da arte. */
const PANTANO: Record<number, [TownAsset, number][]> = { 1: [["salgueiro", 0.42], ["mangue", 0.5]], 2: [["arvore_torta", 0.625]], 3: [["arvore_seca", 0.465]] };
/** Árvore-Arco: atravessada na ponte, o tronco da esquerda fica mais ao fundo que o da direita (alturas na tela em relação ao centro). */
const ARCO = 5, ARCO_ORIGEM_X = 0.511, ARCO_ORIGEM_Y = 0.872, ARCO_PERNA_Y = 30;

/** Peças grandes da Orla: [arte, altura do centro da base acima do fim da imagem (px)]. */
const MARCOS: Record<number, [TownAsset, number]> = { 6: ["navio", 74], 7: ["farol", 52], 8: ["ruina", 78], 9: ["ossada", 54],
  10: ["casa_queimada", 80], 11: ["cabana", 66], 12: ["cais", 48], 13: ["barco", 44] };

/** Folga no alto da textura de cada bloco, para o terreno erguido. */
const FOLGA = 72;

/** Barranco: as duas faces visíveis de um tile mais alto que o vizinho da frente. `cx, cy` é o centro do topo. */
function faces(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, cx: number, cy: number) {
  for (const [dx, dy, lado, cor] of [[1, 0, 1, "#3b3533"], [0, 1, -1, "#57504a"]] as const) {
    const q = h - alturaTile(x + dx, y + dy);
    if (q <= 0) continue;
    const poligono = (a: number, b: number) => { // faixa da face entre as profundidades a e b
      ctx.beginPath();
      ctx.moveTo(cx + lado * HX, cy + a); ctx.lineTo(cx, cy + HY + a); ctx.lineTo(cx, cy + HY + b); ctx.lineTo(cx + lado * HX, cy + b);
      ctx.closePath(); ctx.fill();
    };
    if (q <= 12) { ctx.fillStyle = "rgba(0,0,0,.2)"; poligono(0, q); continue; } // degrau da rampa: só uma sombra
    ctx.fillStyle = cor; poligono(0, q);
    // rocha: colunas de tons variados, fendas e estratos (fixos por posição)
    const sorte = (n: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + lado) * 43758.5453; return v - Math.floor(v); };
    const ponto = (t: number, p: number): [number, number] => [cx + lado * HX * (1 - t), cy + HY * t + p]; // t: ao longo da beirada
    const bloco = (t0: number, t1: number, p0: number, p1: number, tom: string) => {
      ctx.fillStyle = tom; ctx.beginPath();
      ctx.moveTo(...ponto(t0, p0)); ctx.lineTo(...ponto(t1, p0 + 2)); ctx.lineTo(...ponto(t1, p1)); ctx.lineTo(...ponto(t0, p1 - 2));
      ctx.closePath(); ctx.fill();
    };
    for (let k = 0; k < 4; k++) {
      const p0 = 4 + sorte(k) * (q - 20), alt = 8 + sorte(k + 9) * 16;
      bloco(k / 4, (k + 0.85) / 4, p0, Math.min(q, p0 + alt), sorte(k + 3) < 0.5 ? "rgba(255,226,190,.16)" : "rgba(0,0,0,.28)");
    }
    bloco(sorte(20) * 0.8, sorte(20) * 0.8 + 0.07, 3, q, "rgba(0,0,0,.45)"); // fenda
    bloco(0, 1, q - 9, q, "rgba(0,0,0,.3)"); // pé na sombra
    ctx.fillStyle = "rgba(255,240,210,.5)"; poligono(0, 3); // quina iluminada
  }
}

/** Como o terreno da frente cobre o personagem: translúcido (como as casas) ou sólido com a silhueta por cima. */
export type ModoRelevo = "silhueta" | "translucido";
const RECORTE = 192; // lado do recorte de terreno redesenhado por cima do personagem

type Layers = { chao: number[]; decoracao: number[]; altura?: number[] };
type Wild = { nos: NoMapa[]; layers: Layers; w: number; h: number; tiles: HTMLImageElement };

export async function loadWildMap(file: string): Promise<Wild> {
  const map = await fetch(`/mapas/${file}`, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(`mapa ${file}: ${r.status}`); return r.json(); }) as { width: number; height: number; layers: { name: string; data?: number[] }[] };
  const data = (n: string) => map.layers.find((l) => l.name === n)?.data ?? [];
  const tiles = await new Promise<HTMLImageElement>((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = "/assets/tiles/brasalume_ground_tiles.png"; });
  return { nos: parsearMapaTmj(map as unknown as Parameters<typeof parsearMapaTmj>[0]).nosColeta, layers: { chao: data("chao"), decoracao: data("decoracao"), altura: data("altura") }, w: map.width, h: map.height, tiles };
}

export function createWildMap(scene: Phaser.Scene, map: Awaited<ReturnType<typeof loadWildMap>>, toScreen: (x: number, y: number) => { sx: number; sy: number }, risco?: Risco) {
  const sombra = risco ? SOMBRA[risco] : undefined;
  const { layers, w, h, tiles } = map;
  setAlturas(layers.altura, w, h);
  const live = new Map<string, { key: string; objects: Phaser.GameObjects.Image[] }>();
  // peças grandes: ficam translúcidas quando cobrem o personagem (valor: faixa horizontal coberta, relativa ao x)
  const marcos = new Map<Phaser.GameObjects.Image, [number, number]>();
  const build = (cx: number, cy: number) => {
    const x0 = cx * CHUNK, y0 = cy * CHUNK, x1 = Math.min(w, x0 + CHUNK), y1 = Math.min(h, y0 + CHUNK);
    const canvas = document.createElement("canvas");
    canvas.width = CHUNK * TW; canvas.height = CHUNK * TH + FOLGA;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    const ox = CHUNK * HX;
    const objects: Phaser.GameObjects.Image[] = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const gid = layers.chao[y * w + x] ?? 0;
      const alto = alturaTile(x, y);
      const px = (x - x0 - (y - y0)) * HX + ox - HX, py = (x - x0 + (y - y0)) * HY + FOLGA - alto;
      if (gid) ctx.drawImage(tiles, ((gid - 1) % 4) * TW, Math.floor((gid - 1) / 4) * TH, TW, TH, px, py, TW, TH);
      if (alto) {
        ctx.fillStyle = `rgba(255,236,200,${(alto / 450).toFixed(3)})`; // quanto mais alto, um pouco mais claro
        ctx.beginPath(); ctx.moveTo(px + HX, py); ctx.lineTo(px + TW, py + HY); ctx.lineTo(px + HX, py + TH); ctx.lineTo(px, py + HY); ctx.closePath(); ctx.fill();
        faces(ctx, x, y, alto, px + HX, py + HY);
      }
      if (Math.max(alturaTile(x - 1, y), alturaTile(x, y - 1)) - alto > 12) { // ao pé de um barranco
        ctx.fillStyle = "rgba(0,0,0,.22)";
        ctx.beginPath(); ctx.moveTo(px + HX, py); ctx.lineTo(px + TW, py + HY); ctx.lineTo(px + HX, py + TH); ctx.lineTo(px, py + HY); ctx.closePath(); ctx.fill();
      }
      if (layers.decoracao[y * w + x] === ARCO) { // duas metades, cada uma na profundidade do seu tronco
        const p = toScreen(x + 0.5, y + 1);
        for (const lado of [-1, 1]) {
          const im = scene.add.image(p.sx, p.sy, townAssetKey("arvore_arco")).setOrigin(ARCO_ORIGEM_X, ARCO_ORIGEM_Y).setDepth(profundidade(x + 0.5, y + 1) + lado * ARCO_PERNA_Y);
          const meio = Math.round(im.width * ARCO_ORIGEM_X);
          im.setCrop(lado < 0 ? 0 : meio, 0, lado < 0 ? meio : im.width - meio, im.height);
          if (sombra) im.setTint(sombra.deco);
          marcos.set(im, lado < 0 ? [-im.width * ARCO_ORIGEM_X, 0] : [0, im.width * (1 - ARCO_ORIGEM_X)]); objects.push(im);
        }
      }
      const m = MARCOS[layers.decoracao[y * w + x] ?? 0];
      if (m) {
        const p = toScreen(x + 0.5, y + 0.5);
        const im = scene.add.image(p.sx, p.sy, townAssetKey(m[0])).setDepth(profundidade(x + 0.5, y + 0.5));
        im.setOrigin(0.5, (im.height - 4 - m[1]) / im.height);
        if (sombra) im.setTint(sombra.deco);
        marcos.set(im, [-im.width * 0.35, im.width * 0.35]); objects.push(im);
      }
      const d = DECO[layers.decoracao[y * w + x] ?? 0];
      if (d) {
        const opcoes = risco === "amarela" ? PANTANO[layers.decoracao[y * w + x]] : undefined;
        const arvore = opcoes?.[(x * 7 + y * 13) % opcoes.length]; // variação fixa por posição
        const p = toScreen(x, y);
        const im = scene.add.image(p.sx, p.sy, townAssetKey(arvore?.[0] ?? d[0])).setOrigin(arvore?.[1] ?? 0.5, arvore ? 0.92 : 0.95).setScale(arvore ? 1 : d[1]).setDepth(profundidade(x, y));
        if (sombra) im.setTint(arvore ? 0xd0cec0 : sombra.deco); // as de pântano já são escuras: só um leve sombreado
        objects.push(im);
      }
    }
    if (sombra) { // escurece só onde há chão
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = sombra.veu;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const key = `wild_${risco ?? ""}_${cx}_${cy}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, canvas);
    const o = toScreen(x0, y0);
    objects.push(scene.add.image(o.sx - ox, (x0 + y0) * HY - HY - FOLGA, key).setOrigin(0, 0).setDepth(-10 + (cx + cy) / 1000)); // o bloco da frente cobre o de trás
    live.set(`${cx},${cy}`, { key, objects });
  };
  // terreno mais alto que está NA FRENTE do personagem: o chão em blocos fica sempre atrás, então redesenhamos só esse pedaço por cima
  const chave = "wild_frente";
  if (scene.textures.exists(chave)) scene.textures.remove(chave);
  const tela = scene.textures.createCanvas(chave, RECORTE, RECORTE)!;
  const frente = scene.add.image(0, 0, chave).setVisible(false);
  let ultimo = "";
  const cobrir = (x: number, y: number, modo: ModoRelevo): boolean => {
    const p = toScreen(x, y);
    const marca = `${Math.round(p.sx)},${Math.round(p.sy)},${modo}`;
    if (marca === ultimo) return frente.visible;
    ultimo = marca;
    const left = Math.round(p.sx) - RECORTE / 2, top = Math.round(p.sy) - RECORTE * 0.7;
    const ctx = tela.getContext();
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, RECORTE, RECORTE);
    ctx.imageSmoothingEnabled = false;
    const chaoDele = (x + y) * HY - p.sy; // altura do chão sob os pés
    let cobre = false;
    const tx = Math.floor(x), ty = Math.floor(y);
    for (let j = Math.max(0, ty - 3); j < Math.min(h, ty + 8); j++) for (let i = Math.max(0, tx - 3); i < Math.min(w, tx + 8); i++) {
      const alto = alturaTile(i, j);
      if (alto - chaoDele <= 12 || i + j + 1 <= x + y) continue; // não é mais alto ou não está na frente
      const cx = (i - j) * HX, cy = (i + j) * HY + HY - alto; // centro do topo
      if (Math.abs(cx - p.sx) < HX + 14 && cy - HY < p.sy + 2 && cy + HY + alto > p.sy - 56) cobre = true;
      const px = cx - HX - left, py = cy - HY - top;
      const gid = layers.chao[j * w + i] ?? 0;
      if (gid) ctx.drawImage(tiles, ((gid - 1) % 4) * TW, Math.floor((gid - 1) / 4) * TH, TW, TH, px, py, TW, TH);
      ctx.fillStyle = `rgba(255,236,200,${(alto / 450).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(px + HX, py); ctx.lineTo(px + TW, py + HY); ctx.lineTo(px + HX, py + TH); ctx.lineTo(px, py + HY); ctx.closePath(); ctx.fill();
      faces(ctx, i, j, alto, px + HX, py + HY);
      // borda de trás do platô: sem ela o topo se confunde com o chão e não dá para ver que há algo na frente
      ctx.strokeStyle = "rgba(255,240,210,.7)"; ctx.lineWidth = 2;
      if (alto - alturaTile(i - 1, j) > 12) { ctx.beginPath(); ctx.moveTo(px, py + HY); ctx.lineTo(px + HX, py); ctx.stroke(); }
      if (alto - alturaTile(i, j - 1) > 12) { ctx.beginPath(); ctx.moveTo(px + HX, py); ctx.lineTo(px + TW, py + HY); ctx.stroke(); }
    }
    if (cobre) {
      if (sombra) { ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = sombra.veu; ctx.fillRect(0, 0, RECORTE, RECORTE); }
      ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = "rgba(20,14,10,.35)"; ctx.fillRect(0, 0, RECORTE, RECORTE); // um tom abaixo: dá para ver o que está cobrindo
      // bordas suaves: sem isso o recorte aparece como um retângulo escuro em volta do personagem
      const mx = p.sx - left, my = p.sy - top - 20;
      const g = ctx.createRadialGradient(mx, my, 40, mx, my, 92);
      g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-in"; ctx.fillStyle = g; ctx.fillRect(0, 0, RECORTE, RECORTE);
      tela.refresh();
    }
    frente.setOrigin(0, 0).setPosition(left, top).setDepth((x + y) * HY + 0.6).setAlpha(modo === "translucido" ? 0.6 : 1).setVisible(cobre);
    return cobre;
  };
  return {
    cobrir,
    update(cam: Phaser.Cameras.Scene2D.Camera) {
      const v = cam.worldView, m = 220;
      const meio = cam.midPoint; // a câmera acompanha o personagem
      // a árvore inteira clareia junta: se uma metade cobre o personagem, as duas ficam translúcidas (sem corte no meio)
      const cobertos = new Set<string>();
      for (const [im, [x0, x1]] of marcos) {
        if (!im.active) { marcos.delete(im); continue; }
        const dx = meio.x - im.x;
        if (meio.y < im.depth && meio.y > im.depth - im.height * im.originY && dx >= x0 && dx < x1) cobertos.add(`${im.x},${im.y}`);
      }
      for (const im of marcos.keys()) im.setAlpha(cobertos.has(`${im.x},${im.y}`) ? 0.5 : 1);
      // retângulo da tela -> faixa de tiles (inverso da projeção isométrica)
      const corners = [[v.left - m, v.top - m], [v.right + m, v.top - m], [v.left - m, v.bottom + m + 220], [v.right + m, v.bottom + m + 220]]
        .map(([sx, sy]) => [(sx / HX + sy / HY) / 2, (sy / HY - sx / HX) / 2]);
      const range = (i: number, max: number) => [Math.max(0, Math.floor(Math.min(...corners.map((c) => c[i])) / CHUNK)), Math.min(Math.ceil(max / CHUNK) - 1, Math.floor(Math.max(...corners.map((c) => c[i])) / CHUNK))];
      const [ax, bx] = range(0, w), [ay, by] = range(1, h);
      const wanted = new Set<string>();
      let built = 0;
      for (let cx = ax; cx <= bx; cx++) for (let cy = ay; cy <= by; cy++) {
        // o bloco só interessa se o losango dele tocar a tela
        const left = (cx - cy - 1) * CHUNK * HX, top = (cx + cy) * CHUNK * HY;
        if (left > v.right + m || left + 2 * CHUNK * HX < v.left - m || top > v.bottom + m + 220 || top + 2 * CHUNK * HY < v.top - m) continue;
        const id = `${cx},${cy}`;
        wanted.add(id);
        if (!live.has(id) && built < 3) { build(cx, cy); built++; }
      }
      for (const [id, c] of live) if (!wanted.has(id)) { for (const o of c.objects) o.destroy(); scene.textures.remove(c.key); live.delete(id); }
    },
  };
}
