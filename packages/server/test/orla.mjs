// Integração: Brasalume -> mapa-mundo -> Orla de Cinzas (240x240, colisão do .tmj, sem inimigos) -> volta.
import fs from "node:fs";
import { Client } from "colyseus.js";

const http = process.env.SERVER ?? "http://localhost:2999";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (test, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (test()) return true; await sleep(50); } return false; };
const assert = (ok, label) => { if (!ok) throw new Error(label); console.log(`PASS  ${label}`); };

const guest = await (await fetch(`${http}/auth/guest`, { method: "POST" })).json();
const created = await fetch(`${http}/api/character`, {
  method: "POST", headers: { Authorization: `Bearer ${guest.token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ name: `Orl${Math.random().toString(10).slice(2, 9)}`, class: "warrior" }),
});
assert(created.ok, "personagem de teste criado");
const client = new Client(http.replace(/^http/, "ws"));
const join = async (name) => {
  const room = await client.joinOrCreate(name, { token: guest.token });
  const ev = { gate: 0, travel: null };
  room.onMessage("*", (type, m) => { if (m && typeof m.zone === "number") ev.travel = m.zone; if (/gate/i.test(String(type))) ev.gate++; });
  await until(() => !!room.state?.players?.get(room.sessionId));
  return { room, ev, me: () => room.state.players.get(room.sessionId) };
};
const town = await join("zone4");
town.room.send("move_to", { x: 24, y: 0 });
assert(await until(() => town.me().y < 0.2, 14000), "chega ao portão de Brasalume");
await sleep(500);
town.room.send("travel", { to: 6 });
assert(await until(() => town.ev.travel === 6, 5000), "o mapa-mundo leva à Orla de Cinzas");
await town.room.leave(true);
await sleep(400);
const orla = await join("zone6");
try {
  assert(orla.room.state.zoneId === 6 && Math.hypot(orla.me().x - 120, orla.me().y - 235) < 0.6, "chega na entrada sul");
  assert(orla.room.state.enemies.size === 0, "sem inimigos");
  orla.room.send("move_to", { x: 120, y: 216 });
  assert(await until(() => orla.me().y < 216.6, 12000), "anda pela estrada principal");
  orla.room.send("move_to", { x: 120, y: 235 });
  assert(await until(() => orla.me().y > 234.4, 12000), "volta à entrada");
  // coleta: sem ferramenta é recusada; o nó fora de alcance também
  const mapa = JSON.parse(fs.readFileSync(new URL("../data/mapas/orla_de_cinzas.tmj", import.meta.url)));
  const nos = mapa.layers.find((l) => l.name === "pontos").objects.filter((o) => o.type === "coleta").map((o) => ({ id: o.id, x: Math.floor(o.x / 46), y: Math.floor(o.y / 46), r: o.properties[0].value }));
  const conta = (r) => nos.filter((n) => n.r === r).length;
  assert(conta("cobre_bruto") === 35 && conta("madeira_comum") === 35 && conta("erva_simples") === 20, "35 cobre, 35 pinheiro, 20 sangue-folha");
  const avisos = [], inicios = [], loot = [], estados = [];
  orla.room.onMessage("loot", (m) => loot.push(m));
  orla.room.onMessage("notice", (m) => avisos.push(String(m.text)));
  orla.room.onMessage("coleta", (m) => (m.s === "inicio" ? inicios.push(m.id) : m.s === "estado" && estados.push(...m.esgotados)));
  orla.room.send("coletar", { id: nos[0].id });
  assert(await until(() => avisos.some((t) => /perto/i.test(t)), 3000) && !inicios.length, "longe do nó: recusa");
  const alvo = nos.slice().sort((a, b) => Math.hypot(a.x - 120, a.y - 229) - Math.hypot(b.x - 120, b.y - 229))[0];
  const chega = async () => { orla.room.send("move_to", { x: alvo.x, y: alvo.y }); await until(() => Math.hypot(orla.me().x - alvo.x, orla.me().y - alvo.y) < 0.1, 15000); };
  await chega();
  orla.room.send("coletar", { id: alvo.id });
  assert(await until(() => inicios.includes(alvo.id), 3000), "começa a canalizar");
  orla.room.send("move_to", { x: alvo.x, y: alvo.y + 1 });
  await sleep(3500);
  assert(loot.length === 0, "andar interrompe a coleta");
  await chega();
  orla.room.send("coletar", { id: alvo.id });
  assert(await until(() => estados.some(([id]) => id === alvo.id), 14000) && loot.length >= 2, `coleta até esgotar o nó (${alvo.r}, ${loot.length} entregas)`);
  avisos.length = 0;
  orla.room.send("coletar", { id: alvo.id });
  assert(await until(() => avisos.some((t) => /esgotado/i.test(t)), 3000), "nó esgotado recusa");
  orla.room.send("move_to", { x: 120, y: 235 });
  await until(() => Math.hypot(orla.me().x - 120, orla.me().y - 235) < 0.2, 15000);
  orla.room.send("move_to", { x: 120, y: 238 });
  assert(await until(() => orla.ev.travel === 4, 8000), "o portal sul volta a Brasalume");
} finally {
  await orla.room.leave(true).catch(() => {});
}
process.exit(0);
