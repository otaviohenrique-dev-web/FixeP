// Bonecos de treino (dano e cura) NÃO rendem XP de proficiência, para nenhuma classe.
// Servidor de teste com ECON_TEST=1 TEST_START_ZONE=4 API_RATE_MULT=100. Uso: SERVER=http://localhost:2999 node test/proficiencia-boneco.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(100); } return fn(); };

for (const [cls, boneco, arma] of [["warrior", "training_2", "espada_1m_common"], ["archer", "training_2", "arco_curto_common"], ["mage", "training_2", "varinha_common"], ["cleric", "training_3", "cetro_common"]]) {
  const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
  await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Bn" + Math.random().toString(10).slice(2, 8), class: cls }) });
  const room = await new Client(WS).joinOrCreate("zone4", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  let prof = null, hits = 0, heals = 0;
  room.onMessage("proficiencia", (m) => (prof = m));
  let inv = null; room.onMessage("inv", (m) => (inv = m));
  room.onMessage("hit", () => hits++);
  room.onMessage("heal", () => heals++);
  room.onMessage("*", () => {});
  room.send("inv_sync", {}); await until(() => inv);
  room.send("inv_equip", { slot: inv.inv.findIndex((x) => x?.id === arma) }); // kit inicial (ECON_TEST=1): veste a arma, para haver proficiência a ganhar
  await until(() => inv.equip.weapon === arma);
  room.send("proficiencia_sync", {});
  await until(() => prof);
  const total = () => prof.itens.reduce((a, i) => a + i.xp, 0);
  const e = room.state.enemies.get(boneco);
  room.send("move_to", { x: e.x - 1.2, y: e.y });
  const eu = room.state.players.get(room.sessionId);
  await until(() => Math.hypot(eu.x - e.x, eu.y - e.y) < 1.8, 60000);
  for (let i = 0; i < 60 && (hits + heals) < 8; i++) { room.send("act", { a: "attack", ax: e.x, ay: e.y }); room.send("act", { a: "skill1", ax: e.x, ay: e.y }); await sleep(450); }
  prof = null; room.send("proficiencia_sync", {}); await until(() => prof);
  check(`${cls}: bater/curar no boneco (${boneco}) não rende XP`, (hits + heals) > 0 && total() === 0, `acertos/curas=${hits + heals} xp=${total()}`);
  await Promise.race([room.leave(true), sleep(1500)]);
}
console.log(`\n${results.filter(Boolean).length}/${results.length} verificações passaram`);
process.exit(results.every(Boolean) ? 0 : 1);
