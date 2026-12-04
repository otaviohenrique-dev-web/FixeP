import fs from "node:fs";
import { BRASALUME_HOUSES, BRASALUME_BARRIERS } from "../packages/shared/src/brasalume.ts";

// Run after brasalume-terrain.cjs. Keeps Tiled's other layers and objects intact.
const path = "packages/server/data/mapas/brasalume.tmj";
const source = fs.readFileSync(path, "utf8");
const map = JSON.parse(source);
if (map.width !== 120 || map.height !== 120) throw new Error("Brasalume deve medir 120x120");
const width = map.width, size = width * map.height;
const ground = [...map.layers.find((l: { name: string }) => l.name === "chao").data] as number[];
const collision = Array<number>(size).fill(0);
const occupied = new Uint8Array(size);
const index = (x: number, y: number) => y * width + x;
const valid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < map.height;
const stone = (x: number, y: number) => 1 + ((Math.imul(x + 11, 73) ^ Math.imul(y + 29, 151)) >>> 0) % 16;

for (const h of BRASALUME_HOUSES) {
  if (!valid(h.x - 1, h.y - 1) || !valid(h.x + h.w, h.y + h.d)) throw new Error(`Casa fora do mapa: ${h.id}`);
  for (let y = h.y; y < h.y + h.d; y++) for (let x = h.x; x < h.x + h.w; x++) {
    if (occupied[index(x, y)]) throw new Error(`Casas sobrepostas: ${h.id}`);
    if (ground[index(x, y)] >= 33) throw new Error(`Casa na arena: ${h.id}`);
    occupied[index(x, y)] = 1;
  }
}

// A porta de cada casa ganha uma viela até a rua pavimentada mais próxima.
// A busca evita outras casas e o piso da arena.
for (const h of BRASALUME_HOUSES) {
  const startX = h.door === "R" ? h.x + h.w : h.x + Math.floor((h.w - 1) / 2);
  const startY = h.door === "L" ? h.y + h.d : h.y + Math.floor((h.d - 1) / 2);
  const start = index(startX, startY), previous = new Int32Array(size).fill(-1);
  const queue = [start]; previous[start] = start;
  let found = -1;
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head], x = at % width, y = Math.floor(at / width);
    if (ground[at] <= 16 && at !== start) { found = at; break; }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!valid(nx, ny)) continue;
      const next = index(nx, ny);
      if (previous[next] !== -1 || occupied[next] || ground[next] >= 33) continue;
      previous[next] = at; queue.push(next);
    }
  }
  if (found < 0) throw new Error(`Casa sem acesso: ${h.id}`);
  for (let at = found; at !== start; at = previous[at]) {
    const x = at % width, y = Math.floor(at / width);
    ground[at] = stone(x, y);
  }
  ground[start] = stone(startX, startY);
}

for (const h of BRASALUME_HOUSES) {
  for (let y = h.y - 1; y <= h.y + h.d; y++) for (let x = h.x - 1; x <= h.x + h.w; x++) {
    const at = index(x, y);
    if (ground[at] <= 32) ground[at] = stone(x, y);
  }
  for (let y = h.y; y < h.y + h.d; y++) for (let x = h.x; x < h.x + h.w; x++) {
    collision[index(x, y)] = 1;
  }
}

for (const b of BRASALUME_BARRIERS) collision[index(b.x,b.y)] = 1;

let layer = 0;
const output = source.replace(/("data"\s*:\s*\[)([\s\S]*?)(\])/g, (all, open: string, body: string, close: string) => {
  const values = layer++ === 0 ? ground : layer === 3 ? collision : null;
  if (!values) return all;
  let i = 0;
  const replaced = body.replace(/\b\d+\b/g, () => String(values[i++]));
  if (i !== size) throw new Error(`Camada de tamanho inválido: ${i}`);
  return open + replaced + close;
}).replace(/("name":"colisao"[^}]*?"visible":)true/, "$1false");
if (layer !== 4) throw new Error(`Esperadas 4 camadas de tiles, recebidas ${layer}`);
fs.writeFileSync(path, output);
