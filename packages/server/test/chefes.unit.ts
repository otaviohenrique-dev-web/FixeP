// Mecânicas dos chefes numa sala simulada.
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
let n = 0;
const ok = (nome: string, v: unknown) => { assert.ok(v, nome); n++; console.log(`ok: ${nome}`); };

function chefe(kind: string) {
  const z = sala(6);
  const e: any = new Enemy(); e.kind = kind; e.level = 10; e.x = e.sx = 101; e.y = e.sy = 100; e.maxHp = e.hp = 1000; e.fightStart = 1; e.st = "chase"; e.targetId = "a";
  z.room.state.enemies.set("boss", e);
  z.P("a").hp = z.P("a").maxHp = z.P("b").hp = z.P("b").maxHp = 100000;
  const servos = () => [...z.room.state.enemies.values()].filter((v: any) => v.dono === "boss");
  return { ...z, e, servos };
}
{
  const c = chefe("bone_king");
  c.room.mecanicaDoChefe("boss", c.e);
  ok("Rei: com a vida cheia não há servos", c.servos().length === 0);
  c.e.hp = 600; c.room.mecanicaDoChefe("boss", c.e);
  ok("Rei: abaixo de 66% invoca três esqueletos", c.servos().length === 3);
  const antes = c.e.hp; c.room.damageEnemy("a", "boss", c.e, 100);
  ok("Rei: protegido enquanto houver servo", antes - c.e.hp <= 80);
  c.room.limparChefe("boss", c.e);
  ok("Rei: fim da luta remove os servos e zera a fase", c.servos().length === 0 && c.e.fase === 0);
}
{
  const c = chefe("frost_alpha");
  c.room.mecanicaDoChefe("boss", c.e); c.room.t += 7; c.room.mecanicaDoChefe("boss", c.e);
  ok("Lobo Alfa: a caçada agenda três saltos", c.room.pending.length === 3);
}
{
  const c = chefe("crypt_lord");
  c.room.mecanicaDoChefe("boss", c.e); c.room.t += 6; c.room.mecanicaDoChefe("boss", c.e);
  ok("Soberano: cria sombra no chão", c.room.sombras.length === 1);
  const a = c.P("a"), b = c.P("b"); a.x = b.x = c.room.sombras[0].x; a.y = b.y = c.room.sombras[0].y; a.shield = b.shield = false;
  const hp = a.hp; c.room.t += 1.1; c.room.tickSombras();
  ok("Soberano: a sombra fere quem fica em cima", a.hp < hp);
  c.room.t += 20; c.room.tickSombras();
  ok("Soberano: a sombra acaba", c.room.sombras.length === 0);
}
console.log(`${n} verificações passaram`);
process.exit(0);
