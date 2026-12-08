/**
 * Projeção do chão (fonte única). A câmera olha o chão inclinada a ~45° (estilo Albion):
 * o tile quadrado do mundo vira um losango de 64 x 46 px (a 45° exatos seria 64 x 45,25; 46 deixa a metade inteira e o traço nítido).
 * Antes era 64 x 32 (isométrico 2:1, ~30°). Tudo que desenha no plano do chão (losangos, círculos, sombras, anéis)
 * usa estas constantes, para o ângulo mudar num lugar só.
 *
 * Eixos: +x (grade) aponta para baixo-direita (HX, HY); +y aponta para baixo-esquerda (-HX, HY).
 */
export const TILE_W = 64;
export const TILE_H = 46;
/** meio tile: os vetores de um passo na grade, em pixels de tela */
export const HX = TILE_W / 2;
export const HY = TILE_H / 2;
/** achatamento de um círculo deitado no chão (altura / largura). 2:1 era 0,5 */
export const ISO_K = TILE_H / TILE_W;
/** altura no chão de algo que tem `w` de largura (para elipses, anéis e sombras) */
export const chaoH = (w: number) => w * ISO_K;

// ------------------------------------------------------------ relevo
/** Altura do terreno (px de tela, para cima) por tile. O servidor é plano; só o desenho sobe. */
let alturas: { data: number[]; w: number; h: number } | null = null;
export function setAlturas(data: number[] | undefined, w = 0, h = 0) {
  alturas = data?.length ? { data, w, h } : null;
}
/** Altura do tile (x, y inteiros). */
export const alturaTile = (x: number, y: number) => (alturas && x >= 0 && y >= 0 && x < alturas.w && y < alturas.h ? alturas.data[y * alturas.w + x] : 0);
/** Altura num ponto qualquer: mistura os quatro centros de tile vizinhos, para subir a rampa sem degraus. */
export function altura(x: number, y: number): number {
  if (!alturas) return 0;
  const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
  return (alturaTile(x0, y0) * (1 - tx) + alturaTile(x0 + 1, y0) * tx) * (1 - ty) + (alturaTile(x0, y0 + 1) * (1 - tx) + alturaTile(x0 + 1, y0 + 1) * tx) * ty;
}
/** Mundo -> tela, já erguido pelo relevo. */
export const toScreen = (x: number, y: number) => ({ sx: (x - y) * HX, sy: (x + y) * HY - altura(x, y) });
/** Tela -> mundo (inverso de toScreen): desce da altura máxima até encostar no chão, ou seja, pega a superfície que está na frente. */
export function toGrid(sx: number, sy: number) {
  const em = (h: number) => ({ x: (sx / HX + (sy + h) / HY) / 2, y: ((sy + h) / HY - sx / HX) / 2 });
  if (!alturas) return em(0);
  const sobra = (h: number) => { const p = em(h); return h - altura(p.x, p.y); }; // > 0: o raio ainda está no ar
  let acima = 64, abaixo = 64;
  while (abaixo > 0 && sobra(abaixo) > 0) { acima = abaixo; abaixo = Math.max(0, abaixo - 2); }
  for (let i = 0; i < 8; i++) { const meio = (acima + abaixo) / 2; if (sobra(meio) > 0) acima = meio; else abaixo = meio; }
  return em(abaixo);
}
/** Profundidade de desenho de quem está em (x, y): a do chão plano, sem a elevação. */
export const profundidade = (x: number, y: number) => (x + y) * HY;
