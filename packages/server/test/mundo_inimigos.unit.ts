// Etapa 2: inimigos e chefes das zonas novas (Orla 6, Bosque 7, Fenda 8): nascem em lugar andável, alcançável e longe das chegadas.
import { ZONES, ARRIVAL_SAFE_RADIUS, expandSpawns, mobsEspalhados, isTileBloqueado } from "@frixep/shared";
import { carregarMapaServidor } from "../src/mapas/carregador-tmj.js";
import { tileLivrePerto } from "../src/game/spawnLivre.js";

let ok = 0, falhas = 0;
const check = (nome: string, v: boolean) => { if (v) ok++; else { falhas++; console.log(`FALHOU  ${nome}`); } };

for (const id of [6, 7, 8]) {
  const z = ZONES[id], mapa = await carregarMapaServidor(z.map!);
  const pts = expandSpawns(z).map((s) => ({ ...s, ...Object.fromEntries([["p", tileLivrePerto(mapa, s.x, s.y)]]) }) as { kind: string; level: number; p: [number, number] });
  const boss = z.boss!;
  // alcançável a pé desde a entrada
  const W = mapa.largura, H = mapa.altura, vis = new Uint8Array(W * H), fila = [Math.round(z.spawn.y) * W + Math.round(z.spawn.x)];
  vis[fila[0]] = 1;
  for (let i = 0; i < fila.length; i++) { const x = fila[i] % W, y = Math.floor(fila[i] / W); for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (nx >= 0 && ny >= 0 && nx < W && ny < H && !vis[ny * W + nx] && !isTileBloqueado(mapa, nx, ny)) { vis[ny * W + nx] = 1; fila.push(ny * W + nx); } }
  const alcanca = (p: [number, number]) => !!vis[Math.round(p[1]) * W + Math.round(p[0])];
  const longe = [z.spawn, ...Object.values(z.arrive), ...z.portals];
  check(`zona ${id} (${z.name}): tem inimigos comuns e um chefe`, pts.length >= 25 && !!boss);
  check(`zona ${id}: todo inimigo nasce em tile andável e alcançável a pé`, pts.every((p) => !isTileBloqueado(mapa, Math.floor(p.p[0] + 0.5), Math.floor(p.p[1] + 0.5)) && alcanca(p.p)));
  check(`zona ${id}: nenhum inimigo a menos de ${ARRIVAL_SAFE_RADIUS} tiles da entrada, das chegadas e dos portais`, pts.every((p) => longe.every((q) => Math.hypot(p.p[0] - q.x, p.p[1] - q.y) > ARRIVAL_SAFE_RADIUS)));
  const bp = tileLivrePerto(mapa, boss.x, boss.y);
  check(`zona ${id}: o chefe ${boss.name} nasce em tile andável e alcançável, longe da entrada`, !isTileBloqueado(mapa, Math.floor(bp[0] + 0.5), Math.floor(bp[1] + 0.5)) && alcanca(bp) && longe.every((q) => Math.hypot(bp[0] - q.x, bp[1] - q.y) > 30));
  const [lo, hi] = [Math.min(...pts.map((p) => p.level)), Math.max(...pts.map((p) => p.level))];
  check(`zona ${id}: níveis dos inimigos ${lo} a ${hi} dentro da faixa da zona`, id === 6 ? lo >= 1 && hi <= 7 : id === 7 ? lo >= 8 && hi <= 15 : lo >= 16 && hi <= 25);
  const soltos = mobsEspalhados(z, (x, y) => !isTileBloqueado(mapa, Math.floor(x + 0.5), Math.floor(y + 0.5)));
  console.log(`zona ${id}: ${pts.length} em grupos + ${soltos.length} soltos`);
  check(`zona ${id}: há mobs soltos pelo mapa, longe das chegadas`, soltos.length >= 40 && soltos.every((s) => longe.every((q) => Math.hypot(s.x - q.x, s.y - q.y) > ARRIVAL_SAFE_RADIUS)));
  check(`zona ${id}: tabela de drops preenchida`, z.drops.gear > 0 && z.lootMult > 0);
}
console.log(`${ok}/${ok + falhas} verificações passaram`);
process.exit(falhas ? 1 : 0);
