// Combate atual dos inimigos, de ponta a ponta: ataque básico (inevitável) e golpe com área do esqueleto.
// Uso: SERVER=http://localhost:2999 node test/combate_novo.mjs   (ver test/run-all.sh)
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(50); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Cn" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
const room = await new Client(HTTP.replace(/^http/, "ws")).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const ev = { basico: [], tele: [] };
room.onMessage("basico", (m) => ev.basico.push(m));
room.onMessage("telegraph", (m) => ev.tele.push(m));
room.onMessage("*", () => {});
const me = () => room.state.players.get(room.sessionId);

const e1 = room.state.enemies.get("e1");
room.send("move_to", { x: e1.x - 1.2, y: e1.y });
check("o esqueleto prepara um golpe com forma própria (cone ou investida em linha)", await until(() => ev.tele.some((t) => t.forma === "cone" || t.forma === "linha"), 30000), JSON.stringify(ev.tele[0]));
check("o ataque básico acontece e é anunciado ao cliente", await until(() => ev.basico.length > 0, 15000));
const hp = me().hp;
room.send("act", { a: "dodge", ax: me().x, ay: me().y - 1 });
check("o jogador perde vida lutando", await until(() => me().hp < hp || me().dead, 10000), `${hp} -> ${me().hp}`);

await Promise.race([room.leave(true), sleep(2000)]);
console.log(`\n${results.filter(Boolean).length}/${results.length} verificações passaram`);
process.exit(results.every(Boolean) ? 0 : 1);
