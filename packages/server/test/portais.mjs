// Integração: travessia SEM menu. O portão norte de Brasalume leva direto à Orla de Cinzas (zona 6); o portal provisório da Arena (zona 5)
// fica no NO da cidade; as zonas 1 a 3 não são mais alcançáveis pelo jogo normal; descer para amarela/preta continua pedindo confirmação.
// Roda SEM TRAVEL_LIVRE_TEST (a regra real). Servidor: TEST_START_ZONE=4.
import { Client } from "colyseus.js";

const http = process.env.SERVER ?? "http://localhost:2999";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (test, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (test()) return true; await sleep(50); } return false; };
let falhas = 0;
const check = (ok, label) => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };

const guest = await (await fetch(`${http}/auth/guest`, { method: "POST" })).json();
const created = await fetch(`${http}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${guest.token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: `Prt${Math.random().toString(10).slice(2, 9)}`, class: "warrior" }) });
check(created.ok, "personagem de teste criado");
const client = new Client(http.replace(/^http/, "ws"));
const join = async (name) => {
  const room = await client.joinOrCreate(name, { token: guest.token });
  const ev = { menu: 0, travel: null, denied: 0, risco: null };
  room.onMessage("world_map", () => ev.menu++);
  room.onMessage("travel", (m) => (ev.travel = m.zone));
  room.onMessage("travel_denied", () => ev.denied++);
  room.onMessage("risco", (m) => (ev.risco = m.zone));
  room.onMessage("*", () => {});
  await until(() => !!room.state?.players?.get(room.sessionId));
  return { room, ev, me: () => room.state.players.get(room.sessionId) };
};
const andar = async (P, x, y, ms = 30000) => { P.room.send("move_to", { x, y }); return until(() => Math.hypot(P.me().x - x, P.me().y - y) < 0.8 || P.ev.travel !== null, ms); };

// 1) pedido de viagem às zonas 1 a 3 (antigo menu do portão) é recusado, mesmo no portão
let town = await join("zone4");
await sleep(500);
town.room.send("travel", { to: 1 });
check(await until(() => town.ev.denied > 0, 3000) && town.ev.travel === null, "pedir a zona 1 pela cidade é recusado (sem menu, sem atalho)");

// 2) portal da Arena: no NO da cidade (x pequeno, meio da muralha oeste), longe do portão e dos NPCs
// posições de zones.ts (as suítes .mjs não importam o pacote shared)
const arena = { x: 6, y: 58 }, norte = { x: 24, y: 0 }, cidade = { spawn: { x: 24, y: 30 } };
check(arena.x < 12 && arena.y > 40 && Math.hypot(arena.x - norte.x, arena.y - norte.y) > 30, "o portal da Arena fica no NO, longe do portão");
await andar(town, arena.x, arena.y);
check(await until(() => town.ev.travel === 5, 8000), "pisar no portal da Arena leva à Arena (zona 5)");
check(town.ev.menu === 0, "sem menu do portão");
await town.room.leave(true);
await sleep(400);

// 3) Arena: o portal sul volta à cidade, perto do portal da Arena
const ar = await join("zone5");
await sleep(5200); // espera da chegada
await andar(ar, 18, 33);
check(await until(() => ar.ev.travel === 4, 8000), "o portal sul da Arena volta a Brasalume");
await ar.room.leave(true);
await sleep(400);
town = await join("zone4");
await sleep(300);
check(Math.hypot(town.me().x - 9, town.me().y - 58) < 1.5 || Math.hypot(town.me().x - cidade.spawn.x, town.me().y - cidade.spawn.y) < 1.5, "volta para perto do portal da Arena (ou ao spawn)");

// 4) portão norte: leva direto à Orla, sem world_map
await andar(town, norte.x, norte.y);
check(await until(() => town.ev.travel === 6, 8000), "o portão norte leva DIRETO à Orla de Cinzas");
check(town.ev.menu === 0, "e não abre o menu (world_map)");
await town.room.leave(true);
await sleep(400);

// 5) Orla -> Bosque (amarela): continua pedindo confirmação de perigo
const orla = await join("zone6");
await sleep(5200);
const estrada = (y) => Math.round(120 + 9 * Math.sin((y - 120) / 38) * Math.min(1, Math.max(0, Math.min(y - 14, 232 - y) / 28))); // eixo da estrada da Orla (tools/gerar_mapa_orla.py)
for (let y = 215; y >= 13 && orla.ev.risco === null; y -= 10) await andar(orla, estrada(Math.max(14, y)), Math.max(14, y), 20000); // segue a estrada em trechos curtos (o chão fora dela tem árvores)
if (orla.ev.risco === null) await andar(orla, 120, 13, 8000);
check(await until(() => orla.ev.risco === 7, 8000) && orla.ev.travel === null, "descer para a zona amarela pede confirmação (aviso de perigo)");
orla.room.send("travel", { to: 7, risco: true });
check(await until(() => orla.ev.travel === 7, 5000), "confirmando, atravessa");
await orla.room.leave(true);

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
