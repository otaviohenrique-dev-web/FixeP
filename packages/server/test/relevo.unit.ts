// Relevo: os mapas continuam válidos para o servidor e todo ponto de coleta continua alcançável a pé.
import { readFileSync } from "node:fs";
import { parsearMapaTmj, isTileBloqueado } from "@frixep/shared";
import { carregarMapaServidor } from "../src/mapas/carregador-tmj.js";

const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok:", m); };

for (const nome of ["orla_de_cinzas", "bosque_retorcido", "fenda_do_eclipse"]) {
  await carregarMapaServidor(`${nome}.tmj`); // recusa nó de coleta em tile bloqueado
  const bruto = JSON.parse(readFileSync(new URL(`../data/mapas/${nome}.tmj`, import.meta.url), "utf8"));
  const mapa = parsearMapaTmj(bruto);
  const alt: number[] = bruto.layers.find((l: { name: string }) => l.name === "altura")?.data ?? [];
  let ruins = 0;
  for (let y = 1; y < mapa.altura - 1; y++) for (let x = 1; x < mapa.largura - 1; x++) {
    if (isTileBloqueado(mapa, x, y)) continue;
    const h = alt[y * mapa.largura + x] ?? 0;
    for (const [nx, ny] of [[x + 1, y], [x, y + 1]]) if (!isTileBloqueado(mapa, nx, ny) && Math.abs(h - (alt[ny * mapa.largura + nx] ?? 0)) > 12) ruins++;
  }
  ok(ruins === 0, `${nome}: não dá para andar de um nível a outro sem rampa`);
}
