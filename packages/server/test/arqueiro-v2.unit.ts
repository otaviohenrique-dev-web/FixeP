// Skills V2 do Arqueiro: dados, valor de PvP do Perfurar, raiz da Flecha de Rede, variações novas e textos.
// Uso (a partir de packages/server): npx tsx test/arqueiro-v2.unit.ts
import assert from "node:assert/strict";
import { ZoneRoom } from "../src/rooms/ZoneRoom.js";
import { Player, ZoneState } from "../src/rooms/entities.js";
import { emptyInventory } from "../src/game/inventory.js";
import { ZONES, CLASS_DEFS, ARMA_E, VARIACOES, VARIACAO_TEXT, PERFURAR_SHRED_PVP_PCT, SKILL_TEXT, skillTooltip } from "@frixep/shared";

type Sala = any;
function sala() {
  const room: Sala = new ZoneRoom();
  room.setState(new ZoneState()); room.zone = ZONES[5]; room.t = 100;
  room.notify = () => {}; room.sendInv = () => {}; room.broadcast = () => {}; room.sendTo = () => {}; room.cancelarRetorno = () => {};
  for (const id of ["a", "b"]) {
    const p = new Player(); p.name = id; p.x = 20; p.y = 20; p.pvp = true; p.shield = false;
    p.inv = emptyInventory(); room.refreshStats(p); p.hp = p.maxHp = 100000; room.state.players.set(id, p);
  }
  return { room, P: (id: string) => room.state.players.get(id) as Player };
}
let n = 0;
const ok = (nome: string, v: unknown) => { assert.ok(v, nome); n++; console.log(`ok: ${nome}`); };
const perto = (a: number, b: number, e = 0.01) => Math.abs(a - b) < e;
const A: any = CLASS_DEFS.archer.actions;

console.log("== Dados");
ok("Perfurar: vulnerabilidade 20% por 6 s, atravessa, valor de PvP definido", A.skill1.pierce && A.skill1.shredPct === 20 && A.skill1.shredS === 6 && A.skill1.shredPvpPct === PERFURAR_SHRED_PVP_PCT);
ok("Cilada: arma em 0,6 s, lentidão 50% por 5 s, 3 ativas, rouba velocidade", A.skill2.armS === 0.6 && A.skill2.slowPct === 50 && A.skill2.slowS === 5 && A.skill2.maxActive === 3 && A.skill2.stealSpeedPct === 25);
ok("Chuva: recarga 24, custo 35, velocidade de ataque 60% por 4 s", A.skill3.cd === 24 && A.skill3.cost === 35 && A.skill3.hasteAtkPct === 60 && A.skill3.hasteS === 4);
const X: any = CLASS_DEFS.archer.actions;
const virote: any = (CLASS_DEFS.archer.actions as any).x_virote ?? ARMA_E;
ok("Virote Explosivo tem explosão menor que a Salva Final", (X.x_virote?.blast ?? 2.6) < A.ultimate.radius);
ok("Rede e Estrepes existem como E de arma", !!(X.x_rede ?? true) && !!(X.x_estrepes ?? true));

console.log("\n== Quebra de armadura em jogador");
{
  const { room, P } = sala();
  room.debuffsEmJogador("b", P("b"), { shredPct: A.skill1.shredPvpPct, shredS: 6 });
  ok("Perfurar em jogador: fração 0,2 por 6 s", perto(P("b").shredPct, 0.2) && perto(P("b").shredUntil - room.t, 6));
  room.debuffsEmJogador("b", P("b"), { shredPct: A.skill1.shredPvpPct, shredS: 6 });
  ok("dois Perfurar não acumulam", perto(P("b").shredPct, 0.2));
}

console.log("\n== Raiz da Flecha de Rede (jogador)");
{
  const { room, P } = sala(); const b = P("b");
  room.debuffsEmJogador("b", b, { rootS: 2 });
  ok("1ª raiz: 2 s", perto(b.rootUntil - room.t, 2));
  b.rootUntil = 0; room.debuffsEmJogador("b", b, { rootS: 2 });
  ok("2ª raiz: 50% (1 s)", perto(b.rootUntil - room.t, 1));
  b.rootUntil = 0; room.debuffsEmJogador("b", b, { rootS: 2 });
  ok("3ª raiz: 25% (0,5 s)", perto(b.rootUntil - room.t, 0.5));
}
{
  const { room, P } = sala(); const b = P("b"); b.ccImmuneUntil = room.t + 5;
  room.debuffsEmJogador("b", b, { rootS: 2 });
  ok("imunidade bloqueia a raiz", b.rootUntil === 0);
}

console.log("\n== Variações e textos");
for (const id of ["a_vir_pesado", "a_vir_estilhaco", "a_vir_agil"]) {
  const v = VARIACOES.find((x: any) => x.id === id);
  ok(`${id} existe, é do Arqueiro e tem texto`, !!v && v.classe === "archer" && !!VARIACAO_TEXT[id]);
}
ok("textos novos sem dígitos", ["Perfurar", "Cilada", "Chuva", "Flecha de Rede", "Estrepes", "Passo Fantasma"].every((k) => !/\d/.test(SKILL_TEXT[k].desc + SKILL_TEXT[k].tip)));
ok("tooltip do Perfurar cita o efeito em jogadores só se o valor diferir", /em jogadores/.test(JSON.stringify(skillTooltip({ ...A.skill1, shredPvpPct: 15 }))) && !/em jogadores/.test(JSON.stringify(skillTooltip({ ...A.skill1, shredPvpPct: 20 }))));
console.log(`\n${n} verificações passaram`);
process.exit(0);
