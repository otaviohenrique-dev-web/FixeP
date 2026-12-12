// Relevo: o barranco é parede rente à beirada (dos dois lados) e todo ponto de coleta continua alcançável a pé.
import { readFileSync } from "node:fs";
import { parsearMapaTmj, isTileBloqueado, passoLivre, pontoAndavel, PLAYER_RADIUS, DEGRAU_MAX } from "@frixep/shared";
import { carregarMapaServidor } from "../src/mapas/carregador-tmj.js";

const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok:", m); };

for (const nome of ["orla_de_cinzas", "bosque_retorcido", "fenda_do_eclipse"]) {
  await carregarMapaServidor(`${nome}.tmj`); // recusa nó de coleta em tile bloqueado
  const bruto = JSON.parse(readFileSync(new URL(`../data/mapas/${nome}.tmj`, import.meta.url), "utf8"));
  const mapa = parsearMapaTmj(bruto);
  const alt = mapa.alturas ?? [];
  const w = mapa.largura, h = (x: number, y: number) => alt[y * w + x] ?? 0;
  const livre = (x: number, y: number) => mapa.gridColisao[y * w + x] === 0;
  // longe de qualquer parede ou tronco, para medir só o barranco
  const limpo = (x: number, y: number) => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => livre(x + i, y + j)));
  let atravessa = 0, longe = 0, medidas = 0;
  for (let y = 2; y < mapa.altura - 2; y++) for (let x = 2; x < w - 2; x++) {
    if (isTileBloqueado(mapa, x, y) || isTileBloqueado(mapa, x + 1, y) || Math.abs(h(x, y) - h(x + 1, y)) <= DEGRAU_MAX) continue;
    if (passoLivre(mapa, x, y, x + 1, y) || pontoAndavel(mapa, x + 0.5 - PLAYER_RADIUS + 0.05, y, PLAYER_RADIUS)) atravessa++;
    // trecho reto de barranco: encosta a um fio da linha da beirada
    if (limpo(x, y) && [-1, 1].every((j) => h(x, y + j) === h(x, y))) { medidas++; if (!pontoAndavel(mapa, x + 0.5 - PLAYER_RADIUS - 0.05, y, PLAYER_RADIUS)) longe++; }
  }
  ok(atravessa === 0, `${nome}: não dá para andar de um nível a outro sem rampa`);
  ok(longe === 0, `${nome}: a colisão fica rente à beirada (${medidas} pontos)`);
}
