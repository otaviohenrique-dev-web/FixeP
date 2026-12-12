// Ataque básico COM ALVO, anti-trapaça: sem alvo (ou alvo inválido/longe) o servidor ignora a intenção (nada de golpe, projétil, recarga);
// com alvo válido o golpe sai e a mira é a posição do alvo (o cliente não escolhe a direção).
// Servidor de teste: ATAQUE_SEM_ALVO_TEST=0 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 DANO_FIXO_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2999 node test/ataque-alvo.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "At" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);

const room = await new Client(WS).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const swings = [];
room.onMessage("swing", (m) => { if (m.id === room.sessionId) swings.push(m); });
room.onMessage("*", () => {});
const me = () => room.state.players.get(room.sessionId);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nSw = () => swings.length;
const intencao = async (payload, esperaMs = 700) => { const n = nSw(); room.send("act", payload); await sleep(esperaMs); return nSw() - n; };

// o inimigo mais próximo
let alvo = null, alvoId = "";
room.state.enemies.forEach((e, id) => { if (e.st !== "dead" && (!alvo || dist(e, me()) < dist(alvo, me()))) { alvo = e; alvoId = id; } });
if (!alvo) throw new Error("sem inimigos na zona de teste");
room.send("move_to", { x: alvo.x - 1.5, y: alvo.y });
await until(() => dist(me(), alvo) < 3.2, 20000);
console.log(`alvo ${alvoId} a ${dist(me(), alvo).toFixed(1)} tiles`);

console.log("\n== Alvo válido: o golpe sai e a mira vai para o alvo");
const nOk = await intencao({ a: "attack", ax: me().x - 50, ay: me().y - 50, t: "e:" + alvoId }, 600);
check("alvo válido: o golpe sai", nOk === 1);
const esperado = Math.atan2(alvo.y - me().y, alvo.x - me().x);
const dir = swings[swings.length - 1]?.dir ?? 99;
check("a direção é a do alvo, não a mira mandada pelo cliente", Math.abs(Math.atan2(Math.sin(dir - esperado), Math.cos(dir - esperado))) < 0.6, `${dir.toFixed(2)} vs ${esperado.toFixed(2)}`);

console.log("\n== Habilidades continuam como antes (sem alvo)");
await sleep(600);
const nQ = await intencao({ a: "q", ax: me().x + 3, ay: me().y }, 500);
check("Q sem alvo ainda sai (habilidades não mudam)", nQ === 1);

console.log("\n== Sem alvo: nada acontece");
check("ataque básico sem alvo, mirando o inimigo: ignorado", (await intencao({ a: "attack", ax: alvo.x, ay: alvo.y })) === 0);
check("ataque básico sem alvo e sem mira útil: ignorado", (await intencao({ a: "attack", ax: me().x + 1, ay: me().y })) === 0);
console.log("\n== Alvo inválido: ignorado");
for (const t of ["", "x", "e:", "e:naoexiste", "p:naoexiste", `p:${room.sessionId}`, "z:" + alvoId, alvoId, 5, null, {}, [alvoId], "e:" + "a".repeat(5000)]) {
  const n = await intencao({ a: "attack", ax: alvo.x, ay: alvo.y, t }, 250);
  check(`alvo inválido ${JSON.stringify(t)?.slice(0, 30)}: ignorado`, n === 0);
}
console.log("\n== Alvo longe demais: ignorado");
let longe = null, longeId = "";
room.state.enemies.forEach((e, id) => { if (e.st !== "dead" && dist(e, me()) > 20 && !longe) { longe = e; longeId = id; } });
if (longe) check("inimigo a mais de 20 tiles: ignorado", (await intencao({ a: "attack", ax: longe.x, ay: longe.y, t: "e:" + longeId }, 400)) === 0, `${dist(longe, me()).toFixed(1)} tiles`);
else console.log("(sem inimigo distante nesta zona: caso coberto só pelo cálculo)");

check("o jogador seguiu vivo (senão os testes de rejeição não provam nada)", !me().dead, `hp ${me().hp}`);

const falhas = results.filter((r) => !r).length;
console.log(`\n${results.length - falhas}/${results.length} passaram`);
room.leave();
process.exit(falhas ? 1 : 0);
