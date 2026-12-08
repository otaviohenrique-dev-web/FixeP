// Sub-chefes de mundo aberto: tabela de tiers e sorteio do lugar nos mapas reais.
import { readFileSync } from "node:fs";
import { TIERS, sortearTier, TIER_SORTEIO, sortearLocal, TIER_LOCAL, bossDmgMult, parsearMapaTmj, isTileBloqueado, ZONES } from "@frixep/shared";

const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok:", m); };

ok(TIERS[1].vida < TIERS[2].vida && TIERS[2].vida < TIERS[3].vida && TIERS[3].vida < TIERS[4].vida, "vida cresce com o tier");
ok(bossDmgMult(1, TIERS[1].grupo) === 1, "tier 1 solo não apanha extra");
ok(bossDmgMult(1) === 2.5, "o chefe original continua igual");
const n = [0, 0, 0, 0, 0];
for (let i = 0; i < 100000; i++) n[sortearTier(() => (i + 0.5) / 100000)]++;
ok(n[1] > n[3] && n[2] > n[3] && n[3] > n[4] && n[4] > 0, "azul e verde são comuns, vermelho é raro");
ok(n[0] > 0 && TIER_SORTEIO.vagas === 4, "uma vaga pode ficar vazia");

for (const [id, nome] of [[6, "orla_de_cinzas"], [7, "bosque_retorcido"], [8, "fenda_do_eclipse"]] as const) {
  const mapa = parsearMapaTmj(JSON.parse(readFileSync(new URL(`../data/mapas/${nome}.tmj`, import.meta.url), "utf8")));
  const zona = ZONES[id];
  const evitar = [{ ...zona.spawn, r: TIER_LOCAL.daChegada as number }, ...zona.portals.map((p) => ({ x: p.x, y: p.y, r: TIER_LOCAL.dePortal as number }))];
  const locais: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const l = sortearLocal(mapa.largura, mapa.altura, (x, y) => isTileBloqueado(mapa, x, y), zona.spawn, [...evitar, ...locais.map(([x, y]) => ({ x, y, r: TIER_LOCAL.entreChefes }))]);
    if (l) locais.push(l);
  }
  ok(locais.length === 4 && locais.every(([x, y]) => !isTileBloqueado(mapa, x, y)), `${nome}: há lugar livre para os quatro sub-chefes`);
}
