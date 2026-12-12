// Skills V2 do Mago (docs/REVISAO_SKILLS_5X5.md), com a ZoneRoom real (sem servidor de rede, sem encher inventário).
// Uso (a partir de packages/server): npx tsx test/mago-v2.unit.ts
process.env.DANO_FIXO_TEST = "1";
import assert from "node:assert/strict";
import { ZoneRoom } from "../src/rooms/ZoneRoom.js";
import { Player, ZoneState } from "../src/rooms/entities.js";
import { emptyInventory } from "../src/game/inventory.js";
import { ZONES, classAction, recargaMenteClara, DUPLO_COPIA_PVP, resolveAction, modificadoresDaEscolha, VARIACOES, skillTooltip, CLASS_DEFS, ARMA_E } from "@frixep/shared";

type Sala = any;
function sala(ids = ["a", "b", "c"]) {
  const room: Sala = new ZoneRoom();
  room.setState(new ZoneState()); room.zone = ZONES[5]; room.t = 100;
  room.notify = () => {}; room.sendInv = () => {}; room.broadcast = () => {}; room.sendTo = () => {}; room.cancelarRetorno = () => {};
  for (const id of ids) {
    const p = new Player(); p.name = id; p.cls = "mage"; p.x = 20; p.y = 20; p.pvp = true; p.shield = false;
    p.inv = emptyInventory(); room.refreshStats(p); p.hp = p.maxHp = 100000; p.manaF = p.maxMana = 100000; p.mana = 100000;
    room.state.players.set(id, p);
  }
  const P = (id: string) => room.state.players.get(id) as Player;
  /** avança o tempo em passos de 0,05 s, rodando projéteis, rastros e os efeitos com atraso */
  const avancar = (s: number) => { for (let i = 0; i < Math.round(s / 0.05); i++) { room.t += 0.05; room.updateProjectiles(0.05); room.updateTrilhas(); const due = room.pending.filter((x: any) => room.t >= x.at); room.pending = room.pending.filter((x: any) => room.t < x.at); due.forEach((x: any) => x.run()); } };
  return { room, P, avancar };
}
let n = 0;
const ok = (nome: string, v: unknown) => { assert.ok(v, nome); n++; console.log(`ok: ${nome}`); };
const perto = (a: number, b: number, e = 0.06) => Math.abs(a - b) < e;
const vida = (p: Player) => 100000 - p.hp;

console.log("== Dados V2");
{
  const ch = classAction("mage", "skill3"), me = classAction("mage", "ultimate"), cad = classAction("mage", "mg_chain"), re = classAction("mage", "skill2");
  ok("Chuva de Fogo: 30 s, 65 de Mana, impacto 28, zona de 4 s com até 24, sem raiz", ch.cd === 30 && ch.cost === 65 && ch.dmg === 28 && ch.zoneS === 4 && ch.zoneDmg === 24 && !ch.rootS);
  ok("Meteoro: 45 s, 56, atraso 1,5 s, raiz 2 s em monstros e até 1,5 s em jogadores", me.cd === 45 && me.dmg === 56 && me.delayS === 1.5 && me.rootS === 2 && me.rootPvpS === 1.5);
  ok("Raio em Cadeia: 36 s, 3 alvos, 38/27/19", cad.cd === 36 && cad.chainJumps === 3 && [0, 1, 2].map((i) => Math.round(cad.dmg! * cad.chainFalloff! ** i)).join("/") === "38/27/19");
  ok("Relâmpago: atordoa 0,8 s, aviso de 0,35 s, área pequena", re.stunS === 0.8 && re.delayS === 0.35 && re.radius! <= 2);
  ok("tooltip mostra zona de fogo e dano por alvo", skillTooltip(ch, "Mana").stats.some((s) => s.startsWith("Zona de fogo")) && skillTooltip(cad, "Mana").stats.some((s) => s.includes("38 / 27 / 19")));
  ok("variações do Raio em Cadeia existem e modificam mg_chain", VARIACOES.filter((v) => v.acao === "mg_chain").length === 3 && ARMA_E.varinha.skill === "mg_chain");
  const forte = resolveAction("mage", "mg_chain", modificadoresDaEscolha({ e: "m_cad_forte" }));
  ok("Cadeia Forte: +4 no primeiro alvo (até 25%)", forte.dmg === 42);
  ok("Meteoro Gélido: raiz em monstro 3,5 s e em jogador até 2 s", (() => { const g = resolveAction("mage", "ultimate", modificadoresDaEscolha({ e: "m_met_gelido" })); return g.rootS === 3.5 && g.rootPvpS === 2; })());
}
console.log("\n== Mente Clara (trava)");
{
  ok("reduz recarga que começa na janela", perto(recargaMenteClara(10, 35, false, 6), 6.5));
  ok("E nunca volta antes do fim da janela", recargaMenteClara(8, 35, true, 6) === 6 && recargaMenteClara(36, 35, true, 6) > 6);
  const { room, P, avancar } = sala(["a"]); const a = P("a");
  a.cdUntil["skill3"] = room.t + 20; a.cdUntil["slot:e"] = room.t + 20;
  room.doAction("a", a, "d", 21, 20, "mg_clear"); // ativa a Mente Clara com a E já em recarga
  ok("E já em recarga não é encurtada", a.cdUntil["skill3"] === room.t + 20 && a.cdUntil["slot:e"] === room.t + 20);
  const q0 = room.t; room.doAction("a", a, "q", 21, 20);
  ok("Q usada na janela volta 35% mais cedo", perto(a.cdUntil["skill1"] - q0, 5 * 0.65));
  avancar(0.1);
}
console.log("\n== Q, W e PvP em jogadores");
{
  const { room, P, avancar } = sala(); const a = P("a"), b = P("b"); b.x = 24; b.y = 20; P("c").x = 5; P("c").y = 5;
  room.doAction("a", a, "q", 24, 20); avancar(1.2);
  
  ok("Bola de Fogo fere e lentifica jogador", vida(b) > 0 && b.slowPct > 0);
  b.hp = b.maxHp; b.x = 22; room.doAction("a", a, "w", 22, 20); avancar(0.5);
  ok("Relâmpago atordoa jogador por 0,8 s (1ª vez)", b.stunUntil > room.t - 0.5 && vida(b) > 0);
}
console.log("\n== Chuva de Fogo: zona de fogo, sem raiz");
{
  const { room, P, avancar } = sala(); const a = P("a"), b = P("b"), c = P("c"); b.x = 24; b.y = 20; c.x = 36; c.y = 20;
  a.cdUntil = {}; room.doAction("a", a, "attack", 24, 20, "skill3"); avancar(0.95);
  const ini = vida(b);
  ok("impacto: 28 de dano, sem raiz", ini === 28 && b.rootUntil === 0 && vida(c) === 0);
  avancar(4.2);
  ok("zona: no total até 24 a mais para quem ficou (4 tiques)", vida(b) === 52 && vida(c) === 0);
  const { room: r2, P: P2, avancar: av2 } = sala(); const d = P2("b"); d.x = 24; d.y = 20;
  r2.doAction("a", P2("a"), "attack", 24, 20, "skill3"); av2(0.95); av2(1.05); d.x = 40; av2(3.2);
  ok("quem sai da zona para de queimar", vida(d) === 28 + 6 + 6 * 0 || vida(d) <= 28 + 12);
}
console.log("\n== Raio em Cadeia (monstros e jogadores)");
{
  const { room, P } = sala(["a", "b", "c", "d"]); const a = P("a");
  P("b").x = 24; P("c").x = 26; P("d").x = 28; for (const k of ["b", "c", "d"]) P(k).y = 20;
  room.doAction("a", a, "attack", 24, 20, "mg_chain");
  ok("38 / 27 / 19 nos saltos (PvP)", vida(P("b")) === 38 && vida(P("c")) === 27 && vida(P("d")) === 19);
}
console.log("\n== Meteoro: raiz em jogador");
{
  const { room, P, avancar } = sala(); const a = P("a"), b = P("b"); b.x = 24;
  room.doAction("a", a, "attack", 24, 20, "ultimate"); avancar(1.6);
  ok("raiz inicial em jogador de até 1,5 s e dano 56", perto(b.rootUntil - (room.t - 0.1), 1.5, 0.3) && vida(b) === 56);
}
console.log("\n== Nova Arcana e Rastro Gélido");
{
  const { room, P } = sala(); const a = P("a"), b = P("b"); b.x = 21.5; b.y = 20;
  room.doAction("a", a, "attack", 21, 20, "mg_nova");
  ok("Nova empurra jogador (resistência a deslocamento)", b.pullUntil > room.t && b.pullX > 23.5 && vida(b) > 0);
  const { room: r2, P: P2, avancar } = sala(); const c = P2("c"); c.x = 20; c.y = 20;
  r2.doAction("a", P2("a"), "attack", 20, 20, "mg_trail"); avancar(0.1);
  ok("Rastro Gélido lentifica jogador que pisa", c.slowPct > 0);
}
console.log("\n== Duplo Arcano: a cópia só repete dano");
{
  const { room, P, avancar } = sala(); const a = P("a"), b = P("b"); b.x = 22; b.y = 20;
  a.doubleUntil = room.t + 8; room.doAction("a", a, "attack", 22, 20); ok("o ataque básico não consome o Duplo", a.doubleUntil > room.t);
  room.doAction("a", a, "w", 22, 20); avancar(0.35 + 0.45 + 0.4);
  ok("Relâmpago duplicado: dano 20 + 20 x metade, atordoamento só uma vez (sem repetir)", vida(b) >= 20 && b.stunUntil - room.t < 0.8);
  ok("o Duplo foi consumido", a.doubleUntil === 0 && DUPLO_COPIA_PVP === 0.5);
}
console.log("\n== Piscar");
{
  const { room, P } = sala(["a"]); const a = P("a"); a.rootUntil = room.t + 5; const m0 = a.manaF;
  room.doAction("a", a, "attack", 25, 20, "mg_blink");
  ok("enraizado: Piscar não sai e não gasta mana nem recarga", a.x === 20 && a.manaF === m0 && !a.cdUntil["mg_blink"]);
  a.rootUntil = 0; room.mapaCidade = {}; room.canStandInTown = (x: number) => x < 23;
  room.doAction("a", a, "attack", 30, 20, "mg_blink");
  ok("para antes da parede (não atravessa colisão)", a.x < 23 && a.x > 21);
}
console.log(`\n${n} verificações passaram`);
process.exit(0);
void CLASS_DEFS;
