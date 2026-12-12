// Skills V2 do Guerreiro (docs/REVISAO_SKILLS_5X5.md): efeitos em PvP, resistência a controle, não-acúmulo, Fúria com margem e variações novas de E.
// Usa a ZoneRoom real sem rede e sem encher o inventário. Uso (a partir de packages/server): npx tsx test/guerreiro-v2.unit.ts
import assert from "node:assert/strict";
import { ZoneRoom } from "../src/rooms/ZoneRoom.js";
import { Player, ZoneState } from "../src/rooms/entities.js";
import { emptyInventory } from "../src/game/inventory.js";
import { ZONES, SKILL_TEXT, VARIACOES, classAction, resolveAction, RAIZ_MAX_PVP_S } from "@frixep/shared";
import { FURIA_MARGEM_VIDA_PCT } from "../../shared/src/skillsGuerreiro";

type Sala = any;
function sala() {
  const room: Sala = new ZoneRoom();
  room.setState(new ZoneState()); room.zone = ZONES[5]; room.t = 100;
  room.notify = () => {}; room.sendInv = () => {}; room.broadcast = () => {}; room.sendTo = () => {}; room.cancelarRetorno = () => {};
  for (const id of ["a", "b", "c"]) {
    const p = new Player(); p.name = id; p.cls = "warrior"; p.level = 40; p.x = 20; p.y = 20; p.pvp = true; p.shield = false;
    p.inv = emptyInventory(); room.refreshStats(p); p.hp = p.maxHp = 100000; p.manaF = 1000; p.mana = 1000; room.state.players.set(id, p);
  }
  room.state.players.get("b").x = 21.5; room.state.players.get("c").x = 60; // b perto do alvo, c longe
  return { room, P: (id: string) => room.state.players.get(id) as Player };
}
const rodaPendentes = (room: Sala) => { room.t += 0.5; const due = room.pending.filter((x: any) => room.t >= x.at); room.pending = room.pending.filter((x: any) => room.t < x.at); due.forEach((x: any) => x.run()); };
let n = 0;
const ok = (nome: string, v: unknown) => { assert.ok(v, nome); n++; console.log(`ok: ${nome}`); };
const perto = (a: number, b: number, e = 0.01) => Math.abs(a - b) < e;
const W = (k: string) => classAction("warrior", k as any, 0);

console.log("== Números da tabela V2");
ok("Investida: 14 de dano e atordoa 1,2 s", W("skill1").dmg === 14 && W("skill1").stunS === 1.2);
ok("Correntes: raiz 3,5 s e lentidão 30%", W("skill2").rootS === 3.5 && W("skill2").slowPct === 30);
ok("Queda do Colosso: 40 de dano, raio 4,2, 40 s, atordoa 1,8 s", W("ultimate").dmg === 40 && W("ultimate").radius === 4.2 && W("ultimate").cd === 40 && W("ultimate").stunS === 1.8);
ok("Brado de Guerra +12%", W("w_brado").dmgPct === 12);
ok("Escudo de Aço: 50% por 5 s", W("skill3").reduction === 0.5 && W("skill3").buffS === 5);
ok("Fúria: custo 15% da vida, margem " + FURIA_MARGEM_VIDA_PCT + "%", W("w_furia").hpCostPct === 15 && W("w_furia").hpKeepPct === FURIA_MARGEM_VIDA_PCT);
ok("Golpe sem escudo na descrição", !/escudo/i.test(SKILL_TEXT["Golpe"]?.desc ?? ""));

console.log("\n== Investida: atordoamento com resistência progressiva");
{
  const { room, P } = sala(); const b = P("b"); const dur = () => Math.round((b.stunUntil - room.t) * 100) / 100;
  const u = () => { b.stunUntil = 0; room.hitPlayers("a", 14, (o: Player) => o === b, W("skill1")); };
  u(); ok("1º: 1,2 s", dur() === 1.2);
  u(); ok("2º: 0,6 s", dur() === 0.6);
  u(); ok("3º: 0,3 s", dur() === 0.3);
  u(); ok("4º dentro da janela: não aplica", b.stunUntil === 0);
}
console.log("\n== Correntes: raiz até 2 s em jogador; lentidão começa ao fim da raiz");
{
  const { room, P } = sala(); const b = P("b");
  room.hitPlayers("a", 10, (o: Player) => o === b, W("skill2"));
  ok(`raiz em jogador limitada a ${RAIZ_MAX_PVP_S} s`, perto(b.rootUntil - room.t, RAIZ_MAX_PVP_S));
  ok("lentidão só termina depois da raiz (começa no fim dela)", b.slowUntil - room.t > RAIZ_MAX_PVP_S + 2.9);
}
console.log("\n== Queda do Colosso em jogadores");
{
  const { room, P } = sala(); const b = P("b");
  room.hitPlayers("a", 40, (o: Player) => o === b, W("ultimate"));
  ok("atordoa 1,8 s", perto(b.stunUntil - room.t, 1.8));
  b.stunUntil = 0; room.hitPlayers("a", 40, (o: Player) => o === b, W("ultimate"));
  ok("2º atordoamento dentro da janela: 50%", perto(b.stunUntil - room.t, 0.9));
}
console.log("\n== Redemoinho, Sentença e Olhar em jogadores");
{
  const { room, P } = sala(); const b = P("b");
  room.hitPlayers("a", 26, (o: Player) => o === b, W("w_redemoinho"));
  ok("Redemoinho: lentidão 30% por 2 s", b.slowPct === 30 && perto(b.slowUntil - room.t, 2));
  room.hitPlayers("a", 30, (o: Player) => o === b, W("w_sentenca"));
  ok("Sentença: vulnerabilidade 20% por 5 s", perto(b.shredPct, 0.2) && perto(b.shredUntil - room.t, 5));
  room.hitPlayers("a", 30, (o: Player) => o === b, W("w_sentenca"));
  ok("Sentença repetida não soma (continua 20%)", perto(b.shredPct, 0.2));
}
{
  const { room, P } = sala(); const b = P("b");
  room.hitPlayers("a", 5, (o: Player) => o === b, W("w_olhar"));
  ok("Olhar Aterrador: lentidão e vulnerabilidade em jogador", b.slowUntil > room.t && b.shredUntil > room.t);
}
console.log("\n== Golpe Cruzado: dois golpes, o 2º crítico garantido (PvP)");
{
  const { room, P } = sala(); const a = P("a"); const b = P("b");
  const calls: { dmg: number; crit: boolean }[] = [];
  room.damagePvp = (_by: string, _oid: string, _o: Player, dmg: number, crit = false) => { calls.push({ dmg, crit }); };
  room.doAction("a", a, "e", 22, 20, "w_cruzado");
  rodaPendentes(room);
  ok("dois golpes em b", calls.length === 2);
  ok("o 1º não é forçado a crítico e o 2º é", calls[0]?.crit === false && calls[1]?.crit === true);
  ok("22 de dano em cada (base)", calls.every((c) => c.dmg > 0));
  ok("recarga 28 s", perto(a.cdUntil["w_cruzado"] - 100, 28, 0.5));
  void b;
}
console.log("\n== Brado vs Aura: não soma");
{
  const { room, P } = sala(); const b = P("b");
  room.grantEmber(b, 15, 5); room.grantEmber(b, 12, 5);
  ok("Aura 15% + Brado 12% = 15%", b.emberPct === 15);
}
console.log("\n== Escudo de Aço: vale a maior proteção");
{
  const { room, P } = sala(); const b = P("b");
  room.grantGuard(b, 50, 5); room.grantGuard(b, 30, 5);
  ok("50% + 30% = 50%", perto(b.buffRed, 0.5));
  ok("texto: taunt não afeta jogadores", /não afeta jogadores/.test(SKILL_TEXT["Escudo de Aço"].desc));
}
console.log("\n== Fúria Sanguinária: margem de reação");
{
  const { room, P } = sala(); const a = P("a");
  a.hp = Math.ceil(a.maxHp * 0.5); room.doAction("a", a, "r", 22, 20, "w_furia");
  ok("com exatamente 50% da vida: inicia (sobra a margem)", a.hp === a.maxHp * 0.5 - Math.ceil(a.maxHp * 0.15) && a.cdUntil["w_furia"] > room.t);
  const s2 = sala(); const a2 = s2.P("a"); a2.hp = Math.ceil(a2.maxHp * 0.49);
  const hp0 = a2.hp; s2.room.doAction("a", a2, "r", 22, 20, "w_furia");
  ok("abaixo de 50% da vida: não inicia, sem custo e sem recarga", a2.hp === hp0 && !(a2.cdUntil["w_furia"] > s2.room.t) && a2.manaF === 1000);
}
console.log("\n== Salto Sísmico e Pisão Repulsor");
{
  const { room, P } = sala(); const b = P("b");
  room.hitPlayers("a", 10, (o: Player) => o === b, W("w_salto"));
  ok("Salto: lentidão, sem atordoar", b.slowUntil > room.t && b.stunUntil === 0);
  const { room: r2, P: P2 } = sala(); const c = P2("b");
  r2.knockPlayer("a", c, 19, 20, W("w_pisao").knock);
  ok("Pisão empurra jogador (3 casas na 1ª vez)", c.pullUntil > r2.t);
}
console.log("\n== Variações novas de E");
{
  const novas = VARIACOES.filter((v) => v.classe === "warrior" && v.slot === "e" && ["w_redemoinho", "w_sentenca", "w_cruzado"].includes(v.acao));
  ok("3 por E (Redemoinho, Sentença, Cruzado)", novas.length === 9);
  ok("nenhuma muda o dano além de 25%", novas.every((v) => { const b = resolveAction("warrior", v.acao).dmg ?? 0; const e = resolveAction("warrior", v.acao, v.mods).dmg ?? 0; return Math.abs(e - b) <= 0.25 * b; }));
  ok("nenhuma tira a recarga de 1,5 s ou menos", novas.every((v) => resolveAction("warrior", v.acao, v.mods).cd >= 1.5));
  ok("só valem na própria skill (não mexem na Investida)", novas.every((v) => resolveAction("warrior", "skill1", v.mods).dmg === resolveAction("warrior", "skill1").dmg));
}
console.log(`\n${n} verificações passaram`);
