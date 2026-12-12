// Zonas de risco: regras do PvP por zona e queda da mochila (nada se duplica nem some).
import assert from "node:assert/strict";
import { ZoneRoom } from "../src/rooms/ZoneRoom.js";
import { Player, ZoneState } from "../src/rooms/entities.js";
import { emptyInventory, addItem } from "../src/game/inventory.js";
import { openDb } from "../src/db/index.js";
import { Repo } from "../src/db/repo.js";
import { GROUND_MAX, HUB_ZONE, ZONES, entradaPerigosa } from "@frixep/shared";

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

// ---- quem pode ferir quem
{
  const azul = sala(6); pvp(azul, "a", "b");
  ok("azul: ninguém fere ninguém", !azul.room.canPvpHit("a", azul.P("b"), "b"));
  const am = sala(7);
  ok("amarela: sem PvP não há dano", !am.room.canPvpHit("a", am.P("b"), "b"));
  pvp(am, "a");
  ok("amarela: quem não ligou nunca é atingido, nem atinge", !am.room.canPvpHit("a", am.P("b"), "b") && !am.room.canPvpHit("b", am.P("a"), "a"));
  pvp(am, "b");
  ok("amarela: os dois ligados se ferem", am.room.canPvpHit("a", am.P("b"), "b"));
  am.P("a").party = am.P("b").party = "g";
  ok("amarela: grupo não se fere", !am.room.canPvpHit("a", am.P("b"), "b"));
  const pr = sala(8); pvp(pr, "a", "b");
  ok("preta: inimigos", pr.room.canPvpHit("a", pr.P("b"), "b"));
  pr.P("a").party = pr.P("b").party = "g";
  ok("preta: grupo não se fere", !pr.room.canPvpHit("a", pr.P("b"), "b"));
  pr.room.requestPvp("a", pr.P("a"), false);
  ok("preta: não há como desligar", pr.P("a").pvp && pr.P("a").pvpChan === 0);
  ok("aviso só ao descer para risco maior", entradaPerigosa(6, 7) && entradaPerigosa(7, 8) && !entradaPerigosa(8, 7) && !entradaPerigosa(7, 6) && !entradaPerigosa(4, 6));
}
// ---- queda: o que cai, o que fica, e só depois de gravado
{
  const s = sala(7); pvp(s, "a", "b");
  const antes = JSON.stringify(s.bolsa("b"));
  let soltar!: () => void;
  const gravar = s.room.repo.saveQueda;
  s.room.repo.saveQueda = async (...x: any[]) => { await new Promise<void>((r) => (soltar = r)); await gravar(...x); };
  s.matar("b", "a");
  await new Promise((r) => setTimeout(r, 10));
  ok("antes de gravar nada está no chão (nem na mochila)", s.chao().length === 0 && s.bolsa("b").length === 0);
  ok("a sala não pode fechar no meio da queda", s.room.autoDispose === false);
  soltar(); await s.P("b").saveChain;
  const caidos = s.chao().map((g) => ({ id: g.itemId, qty: g.qty, ...(g.af ? { af: g.af.split(",") } : {}), ...(g.rf ? { rf: g.rf } : {}) }));
  ok("os itens caem uma vez só, com afixos e refino", JSON.stringify(caidos) === antes);
  ok("equipamento e moedas ficam", s.P("b").inv.equip.weapon === "espada_1m_common" && s.P("b").inv.iron === 500 && s.P("b").inv.obols === 3);
  ok("grava mochila vazia e volta a Brasalume juntas", s.gravadas.length === 1 && s.gravadas[0].bolsa === 0 && s.gravadas[0].zona === HUB_ZONE);
  s.matar("b", "a"); s.room.updateGround(); await s.P("b").saveChain;
  ok("o morto não pega de volta nem derruba de novo", s.chao().length === 3 && s.bolsa("b").length === 0);
  // dois jogadores no mesmo item: só um leva; mercado gravando não pega (a operação reescreveria a mochila)
  const [gid, g] = [...s.room.state.items.entries()][0] as [string, any];
  s.P("a").inv = emptyInventory(); s.P("a").marketBusy = true;
  s.room.tryPickup("a", s.P("a"), gid, g);
  ok("com mercado em andamento o item fica no chão", s.room.state.items.has(gid) && s.bolsa("a").length === 0);
  s.P("a").marketBusy = false;
  s.room.tryPickup("a", s.P("a"), gid, g);
  ok("quem pega leva com afixos e refino, e o item sai do chão", !s.room.state.items.has(gid) && s.bolsa("a")[0].rf === 3 && s.bolsa("a")[0].af[0] === "vigor");
  // limite do chão: itens soltos depois não empurram a mochila caída
  for (let i = 0; i < GROUND_MAX + 80; i++) { s.room.t += 0.001; s.room.spawnGround([{ id: "pocao_de_vida", qty: 1 }], 50, 50, "", 0); }
  ok("GROUND_MAX apara os outros, nunca a mochila caída", s.chao().filter((x) => x.bolsa).length === 2 && s.chao().filter((x) => !x.bolsa).length === GROUND_MAX);
  s.room.t += 10_000; s.room.updateGround(); s.room.updateGround();
  ok("sem mochila no chão a sala volta a poder fechar", s.chao().length === 0 && s.room.autoDispose === true);
}
// ---- gravação falhou: tudo volta ao dono; operação em fila antes da morte entra na queda uma vez só
{
  const s = sala(8); pvp(s, "a", "b");
  s.room.repo.saveQueda = async () => { throw new Error("banco fora"); };
  const antes = JSON.stringify(s.bolsa("b"));
  s.matar("b", "a"); await s.P("b").saveChain;
  ok("falha na gravação: a mochila fica com o dono e nada vai ao chão", s.chao().length === 0 && JSON.stringify(s.bolsa("b")) === antes && s.P("b").invDirty);
  const m = sala(8); pvp(m, "a", "b");
  m.P("b").saveChain = new Promise<void>((r) => setTimeout(r, 20)).then(() => { addItem(m.P("b").inv, "pocao_de_vida", 20); addItem(m.P("b").inv, "ferr_machado_t1", 1); });
  m.matar("b", "a"); await m.P("b").saveChain;
  const total = (id: string) => m.chao().filter((g) => g.itemId === id).reduce((t, g) => t + g.qty, 0);
  ok("operação em andamento termina antes: o que ela entregou cai junto, sem duplicar", total("pocao_de_vida") === 25 && total("ferr_machado_t1") === 1 && m.bolsa("b").length === 0);
}
// ---- quando NÃO cai
{
  const am = sala(7); pvp(am, "a");
  am.matar("b", "a"); await am.P("b").saveChain;
  ok("amarela: vítima sem PvP não perde nada", am.chao().length === 0 && am.bolsa("b").length === 3);
  const semAutor = sala(8); semAutor.matar("b"); await semAutor.P("b").saveChain;
  ok("preta: morte que não é de jogador não derruba", semAutor.chao().length === 0);
  const arena = sala(5); pvp(arena, "a", "b"); arena.matar("b", "a"); await arena.P("b").saveChain;
  ok("arena: sem perda", arena.chao().length === 0 && arena.bolsa("b").length === 3);
  const ref = sala(8); pvp(ref, "a", "b");
  ref.P("b").reflectUntil = 1e9; ref.P("b").reflectPct = 1; ref.P("a").hp = 1; ref.P("b").hp = ref.P("b").maxHp = 100000;
  ref.room.damagePlayer("b", ref.P("b"), 500, "a"); await ref.P("a").saveChain;
  ok("preta: morrer pelo dano refletido de outro jogador também derruba", ref.P("a").dead && ref.chao().length === 3 && ref.bolsa("a").length === 0);
}
// ---- a transação de verdade
{
  const conta = await repo.upsertAccount("guest", "queda-unit", "teste");
  const criado = await repo.createCharacter(conta.id, "Caido", "warrior");
  if (!criado.ok) throw new Error("não criou o personagem");
  const cid = criado.character.id, inv = emptyInventory();
  addItem(inv, "pocao_de_vida", 3); inv.iron = 77;
  await repo.saveInventory(cid, inv);
  inv.slots[0] = null;
  await repo.saveQueda(cid, repo.inventoryRows(inv), HUB_ZONE);
  const lido = await repo.loadInventory(cid, "warrior");
  ok("saveQueda grava mochila, moedas e zona", !lido.slots.some(Boolean) && lido.iron === 77 && (await repo.getCharacter(conta.id, cid))!.zone === HUB_ZONE);
}
await db.close();
console.log(`${n} verificações passaram`);
process.exit(0);
