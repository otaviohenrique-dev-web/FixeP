// Integração: a cidade inteira é transitável e as casas bloqueiam o movimento no servidor.
import { Client } from "colyseus.js";
import fs from "node:fs";

const http = process.env.SERVER ?? "http://localhost:2999";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (test, timeout = 9000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) { if (test()) return true; await sleep(50); }
  return false;
};
const assert = (ok, label) => { if (!ok) throw new Error(label); console.log(`PASS  ${label}`); };
const map = JSON.parse(fs.readFileSync(new URL("../data/mapas/brasalume.tmj", import.meta.url), "utf8"));

const guest = await (await fetch(`${http}/auth/guest`, { method: "POST" })).json();
const name = `Bra${Math.random().toString(10).slice(2, 9)}`;
const created = await fetch(`${http}/api/character`, {
  method: "POST", headers: { Authorization: `Bearer ${guest.token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ name, class: "warrior" }),
});
assert(created.ok, "personagem de teste criado");
const room = await new Client(http.replace(/^http/, "ws")).joinOrCreate("zone4", { token: guest.token });
try {
  await until(() => !!room.state?.players);
  const me = () => room.state.players.get(room.sessionId);
  assert(map.width === 120 && map.height === 120, "Brasalume mede 120×120");
  const walk = async (x, y) => {
    room.send("move_to", { x, y });
    assert(await until(() => me() && Math.hypot(me().x - x, me().y - y) < 0.6, 13000), `alcança (${x}, ${y})`);
  };
  room.send("move_to", { x: 24, y: 20 }); // do outro lado do chafariz, em linha reta
  await sleep(2500);
  assert(me().y > 25.4, "não atravessa o chafariz");
  await walk(28, 27);
  await walk(28, 21);
  await walk(24, 20);
  assert(me().y < 21, "contorna o chafariz");
  await walk(28, 21);
  await walk(28, 27);
  await walk(24, 30);
  await walk(24, 55);
  await walk(44, 60);
  await walk(55, 60);
  assert(me().x > 48, "atravessa o antigo limite da cidade");
  await walk(46, 60);
  await walk(46, 50);
  room.send("move_to", { x: 49, y: 50 }); // interior de central1 (48..51, 49..51)
  await sleep(1800);
  assert(me().x < 47.3 && Math.abs(me().y - 50) < 0.5, "não atravessa a casa");
  assert(map.layers.find((l) => l.name === "colisao").data.filter(Boolean).length >= 350, "casas têm colisão no Tiled");
} finally {
  await room.leave(true);
}
