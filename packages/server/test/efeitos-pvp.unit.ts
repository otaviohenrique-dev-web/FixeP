// Skills V2 (base de sistema): debuffs e gatilhos de acerto valem contra JOGADORES, com imunidade, resistência progressiva e
// regras de não-acúmulo. Usa a ZoneRoom real (sem servidor de rede). Uso (a partir de packages/server): npx tsx test/efeitos-pvp.unit.ts
import assert from "node:assert/strict";
import { ZoneRoom } from "../src/rooms/ZoneRoom.js";
import { Player, ZoneState } from "../src/rooms/entities.js";
import { emptyInventory } from "../src/game/inventory.js";
import { ZONES, SKILL_TEXT } from "@frixep/shared";

type Sala = any;
function sala(ids = ["a", "b", "c"]) {
  const room: Sala = new ZoneRoom();
  room.setState(new ZoneState()); room.zone = ZONES[5]; room.t = 100; // zona 5: arena (PvP)
  room.notify = () => {}; room.sendInv = () => {}; room.broadcast = () => {}; room.sendTo = () => {}; room.cancelarRetorno = () => {};
  for (const id of ids) {
    const p = new Player(); p.name = id; p.x = 20; p.y = 20; p.pvp = true; p.shield = false; p.hp = p.maxHp = 100000;
    p.inv = emptyInventory(); room.refreshStats(p); p.hp = p.maxHp = 100000; room.state.players.set(id, p);
  }
  return { room, P: (id: string) => room.state.players.get(id) as Player };
}
let n = 0;
const ok = (nome: string, v: unknown) => { assert.ok(v, nome); n++; console.log(`ok: ${nome}`); };
const perto = (a: number, b: number, e = 0.01) => Math.abs(a - b) < e;

console.log("== Debuffs de golpe em jogadores");
{
  const { room, P } = sala();
  const n0 = room.hitPlayers("a", 10, (o: Player) => o === P("b"), { slowPct: 30, slowS: 2, shredPct: 10, shredS: 4 });
  ok("hitPlayers devolve quantos jogadores acertou", n0 === 1);
  ok("lentidão do golpe vale em jogador (30% por 2 s)", P("b").slowPct === 0.3 || P("b").slowPct === 30 || (P("b").slowPct > 0 && perto(P("b").slowUntil - room.t, 2)));
  ok("quebra de armadura vale em jogador (10% por 4 s)", P("b").shredPct > 0 && perto(P("b").shredUntil - room.t, 4));
  ok("o outro jogador não leva nada", P("c").slowUntil === 0 && P("c").shredUntil === 0);
  ok("o atacante não se afeta", P("a").slowUntil === 0);
}
console.log("\n== Lentidão e quebra: maior efeito, sem soma, com teto");
{
  const { room, P } = sala(); const b = P("b");
  room.slowPlayer(b, 30, 3); room.slowPlayer(b, 40, 3);
  ok("30% + 40% = 40% (maior, não soma)", b.slowPct === 40);
  room.slowPlayer(b, 20, 10);
  ok("um mais fraco não derruba o mais forte", b.slowPct === 40);
  room.slowPlayer(b, 90, 3);
  ok("teto de 50%", b.slowPct === 50);
  room.t += 10; room.slowPlayer(b, 20, 3);
  ok("expirada a anterior, vale só a nova", b.slowPct === 20);
  room.shredPlayer(b, 10, 5); room.shredPlayer(b, 15, 5);
  ok("quebra 10% + 15% = 15% (fração 0,15)", perto(b.shredPct, 0.15));
  room.shredPlayer(b, 50, 5);
  ok("teto de 20%", perto(b.shredPct, 0.2));
  const c = P("c"), d = P("a");
  const antes = [c.hp, d.hp];
  c.shredUntil = 0;
  room.damagePlayer("c", c, 1000, "a"); room.t += 0; // sem quebra
  b.hp = 100000; room.damagePlayer("b", b, 1000, "a");   // b tem quebra de 20%
  const dc = antes[0] - c.hp, db = 100000 - b.hp;
  ok(`jogador com quebra de 20% leva ~20% mais dano (${dc} -> ${db})`, db > dc && perto(db / dc, 1.2, 0.03));
}
console.log("\n== Resistência progressiva a controle (jogador)");
{
  const { room, P } = sala(); const b = P("b");
  const dur = () => Math.round((b.stunUntil - room.t) * 100) / 100;
  room.stunPlayer("b", b, 1.2); ok("1º atordoamento: 1,2 s", dur() === 1.2);
  b.stunUntil = 0; room.stunPlayer("b", b, 1.2); ok("2º: 50% (0,6 s)", dur() === 0.6);
  b.stunUntil = 0; room.stunPlayer("b", b, 1.2); ok("3º: 25% (0,3 s)", dur() === 0.3);
  b.stunUntil = 0; room.stunPlayer("b", b, 1.2); ok("4º dentro de 12 s: não aplica", b.stunUntil === 0);
  room.t += 12.1; room.stunPlayer("b", b, 1.2); ok("passada a janela volta a 100%", dur() === 1.2);
}
{
  const { room, P } = sala(); const b = P("b");
  room.rootPlayer("b", b, 3.5);
  ok("raiz inicial em jogador limitada a 2 s", perto(b.rootUntil - room.t, 2));
  b.rootUntil = 0; room.stunPlayer("b", b, 1);
  ok("raiz e atordoamento dividem o contador (atordoar depois da raiz: 50%)", perto(b.stunUntil - room.t, 0.5));
}
{
  const { room, P } = sala(); const b = P("b");
  b.ccImmuneUntil = room.t + 5;
  room.stunPlayer("b", b, 1); room.rootPlayer("b", b, 1);
  ok("imunidade (Âncora Santa) bloqueia atordoamento e raiz", b.stunUntil === 0 && b.rootUntil === 0);
  room.t += 6; room.stunPlayer("b", b, 1);
  ok("tentativa bloqueada por imunidade NÃO gasta a resistência (próximo vale 100%)", perto(b.stunUntil - room.t, 1));
}
{
  const { room, P } = sala(); const b = P("b");
  const x0 = b.x;
  room.knockPlayer("b", b, 19, 20, 3);
  ok("empurrão desloca o jogador para longe (PvP)", b.pullUntil > room.t && b.pullX > x0 + 2.9);
  b.pullUntil = 0; room.knockPlayer("b", b, 19, 20, 3);
  ok("2º empurrão: 50% do alcance", perto(b.pullX - b.x, 1.5, 0.3));
  b.pullUntil = 0; room.knockPlayer("b", b, 19, 20, 3);
  b.pullUntil = 0; const px = b.pullX; room.knockPlayer("b", b, 19, 20, 3);
  ok("4º empurrão na janela não aplica", b.pullUntil === 0 && b.pullX === px);
  const { room: r2, P: P2 } = sala(); P2("b").rootUntil = r2.t + 3; r2.knockPlayer("b", P2("b"), 19, 20, 3);
  ok("enraizado não é empurrado", P2("b").pullUntil === 0);
}
console.log("\n== Bônus de grupo e reduções: maior valor, sem soma");
{
  const { room, P } = sala(); const b = P("b");
  room.grantEmber(b, 12, 5);
  room.grantEmber(b, 15, 5);
  ok("Brado (12%) + Aura (15%) = 15%", b.emberPct === 15);
  room.grantEmber(b, 12, 20);
  ok("o mais fraco não soma nem prolonga o mais forte", b.emberPct === 15 && perto(b.emberUntil - room.t, 5));
  room.t += 6; room.grantEmber(b, 12, 5);
  ok("expirado o forte, vale o novo", b.emberPct === 12);
  room.grantGuard(b, 10, 5); room.grantGuard(b, 30, 3);
  ok("guarda: maior proteção ativa (30%), sem soma", perto(b.buffRed, 0.3));
  room.grantGuard(b, 10, 9);
  ok("guarda mais fraca não derruba a forte", perto(b.buffRed, 0.3));
}
console.log("\n== Provocação só afeta monstros (texto)");
ok("Escudo de Aço e Grito de Guerra dizem que não afetam jogadores", /não afeta jogadores/.test(SKILL_TEXT["Escudo de Aço"].desc) && /não afeta jogadores/.test(SKILL_TEXT["Grito de Guerra"].desc));
console.log(`\n${n} verificações passaram`);
process.exit(0);
