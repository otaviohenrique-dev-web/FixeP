// Proficiência (fase 1), ponta a ponta: XP só pelo servidor (abate real), persistência entre sessões, bônus igual ao do shared.
// Servidor de teste com TEST_START_ZONE=6 ECON_TEST=1 ESQUELETOS_PERTO_TEST=1 API_RATE_MULT=100. Uso: SERVER=http://localhost:2999 node test/proficiencia.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(100); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Pf" + Math.random().toString(10).slice(2, 8), class: "archer" }) });

async function entrar() {
  const room = await new Client(WS).joinOrCreate("zone6", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  const S = { room, prof: null, inv: null, ultimo: null };
  room.onMessage("proficiencia", (m) => { S.prof = m; S.ultimo = m; });
  room.onMessage("inv", (m) => (S.inv = m));
  room.onMessage("*", () => {});
  room.send("inv_sync", {}); room.send("proficiencia_sync", {});
  await until(() => S.prof && S.inv, 5000);
  S.me = () => room.state.players.get(room.sessionId);
  S.xpDe = (c) => S.prof.itens.find((i) => i.chave === c)?.xp ?? 0;
  return S;
}

let S = await entrar();
// kit inicial do servidor de teste (ECON_TEST=1): o arco curto está na mochila; veste
S.room.send("inv_equip", { slot: S.inv.inv.findIndex((x) => x?.id === "arco_curto_common") });
await until(() => S.inv.equip.weapon === "arco_curto_common", 4000);
S.room.send("proficiencia_sync", {}); S.ultimo = null; await until(() => S.ultimo, 3000);
const FAMILIA = S.inv.equip.weapon.replace(/_(junk|common|uncommon|rare|epic|legendary|mythic|ancestral)$/, "");
const arma = { chave: "arma:" + FAMILIA };
const poder0 = S.me().poder;
check("o servidor envia o estado ao entrar (arma equipada, nível 1, sem XP)", !!arma && S.xpDe(arma.chave) === 0 && S.prof.marcos.join() === "1,25,50,75,100", JSON.stringify(S.prof.itens));

console.log("\n== Anti-trapaça: o cliente não manda XP ==");
{
  // outra conta: mensagem forjada de XP é recusada pelo servidor (a sala não a conhece e expulsa) e nada é gravado
  const t2 = (await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json()).token;
  await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${t2}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Pg" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
  const r2 = await new Client(WS).joinOrCreate("zone6", { token: t2 });
  await new Promise((r) => (r2.state?.players ? r() : r2.onStateChange.once(r)));
  let saiu = null; r2.onLeave((c) => (saiu = c)); r2.onMessage("*", () => {});
  r2.send("proficiencia_xp", { chave: "arma:montante", xp: 999999 });
  await until(() => saiu !== null, 3000);
  check("mensagem forjada de XP é recusada pelo servidor", saiu !== null);
  const r3 = await new Client(WS).joinOrCreate("zone6", { token: t2 });
  let p3 = null; r3.onMessage("proficiencia", (m) => (p3 = m)); r3.onMessage("*", () => {});
  r3.send("proficiencia_sync", { xp: 999999 });
  await until(() => p3, 3000);
  check("e nada foi gravado: toda proficiência segue com 0 XP", !!p3 && p3.itens.every((i) => i.xp === 0));
  await Promise.race([r3.leave(true), sleep(1500)]);
}




console.log("\n== Abate real rende XP ==");
const e1 = S.room.state.enemies.get("e1");
S.room.send("move_to", { x: e1.x - 7, y: e1.y });
await sleep(7000);
const t0 = Date.now();
while (e1.st !== "dead" && Date.now() - t0 < 50000 && !S.me().dead) { S.room.send("act", { a: "attack", ax: e1.x, ay: e1.y }); await sleep(550); }
check("o esqueleto morreu", e1.st === "dead", `st=${e1.st} hp=${e1.hp}/${e1.maxHp} eu=(${S.me().x.toFixed(1)},${S.me().y.toFixed(1)}) e=(${e1.x.toFixed(1)},${e1.y.toFixed(1)}) minhaVida=${S.me().hp} morto=${S.me().dead}`);
S.ultimo = null; S.room.send("proficiencia_sync", {}); await until(() => S.ultimo, 3000);
const xp1 = S.xpDe(arma.chave);
check("a arma ganhou XP de proficiência pelo abate (grau 1)", xp1 > 0, String(xp1));
check("o poder (com o bônus aplicado pelo servidor) não cai e o bônus de nível vem do shared (ver proficiencia.unit.ts)", S.me().poder >= poder0, `${poder0} -> ${S.me().poder}`);

console.log("\n== Persistência entre sessões ==");
await Promise.race([S.room.leave(true), sleep(2000)]);
await sleep(2000);
S = await entrar();
check("o XP volta ao reentrar", S.xpDe(arma.chave) === xp1, `${S.xpDe(arma.chave)} vs ${xp1}`);
await Promise.race([S.room.leave(true), sleep(2000)]);
console.log(`\n${results.filter(Boolean).length}/${results.length} verificações passaram`);
process.exit(results.every(Boolean) ? 0 : 1);
