// Zonas de risco: regras do PvP por zona e queda da mochila (nada se duplica nem some).
import assert from "node:assert/strict";
import { ZoneRoom } from "../src/rooms/ZoneRoom.js";
import { Player, Enemy, ZoneState } from "../src/rooms/entities.js";
import { emptyInventory, addItem } from "../src/game/inventory.js";
import { openDb } from "../src/db/index.js";
import { Repo } from "../src/db/repo.js";
import { PERDA_QUEDA, GROUND_MAX, HUB_ZONE, ZONES, entradaPerigosa } from "@frixep/shared";

process.env.PGLITE_DIR = "memory"; delete process.env.DATABASE_URL;
const db = await openDb(), repo = new Repo(db);

type Sala = any;
function sala(zona: number, ids = ["a", "b"]) {
  const room: Sala = new ZoneRoom();
  room.setState(new ZoneState()); room.zone = ZONES[zona]; room.t = 100;
  const gravadas: { charId: string; zona: number; bolsa: number }[] = [];
  room.repo = {
    inventoryRows: (i: any) => repo.inventoryRows(i),
    saveQueda: async (charId: string, rows: any, z: number) => { gravadas.push({ charId, zona: z, bolsa: rows.items.length }); },
    saveInventory: async () => {},
  };
  room.notify = () => {}; room.sendInv = () => {}; room.broadcast = () => {};
  for (const id of ids) {
    const p = new Player(); p.name = id; p.charId = `c-${id}`; p.x = 100; p.y = 100;
    p.inv = emptyInventory(); p.inv.iron = 500; p.inv.obols = 3; p.inv.equip.weapon = "espada_1m_common";
    addItem(p.inv, "warrior_armor_rare", 1, ["vigor"]); addItem(p.inv, "pocao_de_vida", 5); addItem(p.inv, "mat_ferro_bruto", 40);
    p.inv.slots[0]!.rf = 3;
    room.refreshStats(p); room.state.players.set(id, p);
  }
  const P = (id: string) => room.state.players.get(id);
  const chao = () => [...room.state.items.values()] as any[];
  const bolsa = (id: string) => P(id).inv.slots.filter(Boolean);
  const matar = (v: string, por?: string) => { P(v).hp = 1; P(v).shield = false; room.damagePlayer(v, P(v), 100000, por); };
  return { room, P, chao, bolsa, matar, gravadas };
}
const pvp = (s: ReturnType<typeof sala>, ...ids: string[]) => ids.forEach((id) => (s.P(id).pvp = true));
let n = 0;
const ok = (nome: string, v: unknown) => { assert.ok(v, nome); n++; console.log(`ok: ${nome}`); };


// ---- queda no PvE: levanta no lugar, sem voltar a Brasalume
{
  const z = sala(6); const a = z.P("a");
  z.room.damagePlayer("a", a, 100000, undefined);
  ok("queda: morte por inimigo vira queda", a.dead && a.quedaPve && a.rise === 0);
  ok("queda: cada peça vestida perde durabilidade", a.inv.equipDu?.weapon === 100 - PERDA_QUEDA);
  for (let i = 0; i < 40; i++) { z.room.t += 0.2; z.room.updatePlayer("a", a, 0.2); }
  ok("queda: sozinho levanta em ~8 s, no mesmo lugar", !a.dead && a.x === 100 && a.hp > 1);
  z.P("b").hp = 1; z.room.damagePlayer("b", z.P("b"), 100000, "a");
  ok("queda: morte por jogador mantém o fluxo antigo", z.P("b").dead && !z.P("b").quedaPve && z.P("b").rise === -1);
  ok("queda: morte por jogador não gasta durabilidade", z.P("b").inv.equipDu?.weapon === undefined);
  const g = sala(6); g.P("a").party = g.P("b").party = "g";
  g.room.damagePlayer("a", g.P("a"), 100000, undefined);
  const e: any = new Enemy(); e.st = "chase"; e.targetId = "b"; g.room.state.enemies.set("e1", e);
  for (let i = 0; i < 25; i++) { g.room.t += 0.2; g.room.updatePlayer("a", g.P("a"), 0.2); }
  const lento = g.P("a").queda;
  e.st = "dead";
  for (let i = 0; i < 25; i++) { g.room.t += 0.2; g.room.updatePlayer("a", g.P("a"), 0.2); }
  ok("queda: em grupo lutando é lento e, resolvida a luta, acelera", lento < 0.25 && !g.P("a").dead);
}
console.log(`${n}/${n} verificações passaram`);
