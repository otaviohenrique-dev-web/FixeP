// Põe cada ponto de coleta do .tmj do Bosque na posição inicial (geração 0) calculada pelo servidor, para o mapa e o servidor concordarem.
import fs from "node:fs";
import { parsearMapaTmj, ZONES } from "../packages/shared/src/index.ts";
import { posicoesDosNos } from "../packages/server/src/game/coleta.ts";

const arq = new URL("../packages/server/data/mapas/bosque_retorcido.tmj", import.meta.url);
const tmj = JSON.parse(fs.readFileSync(arq, "utf8"));
const mapa = parsearMapaTmj(tmj);
const z = ZONES[7];
const pos = new Map(posicoesDosNos(mapa, z.spawn, 7, 0).map(([id, x, y]) => [id, [x, y]]));
let n = 0;
for (const o of tmj.layers.find((l: { name: string }) => l.name === "pontos").objects) {
  const p = pos.get(o.id);
  if (o.type === "coleta" && p) { o.x = Math.round((p[0] + 0.5) * 46); o.y = Math.round((p[1] + 0.5) * 46); n++; }
}
fs.writeFileSync(arq, JSON.stringify(tmj));
console.log("nós posicionados:", n);
