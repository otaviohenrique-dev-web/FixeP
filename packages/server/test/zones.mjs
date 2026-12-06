// Teste de ponta a ponta das zonas e da travessia (zonas atuais: cidade 4, Orla 6, Bosque 7, Fenda 8).
// Portal por proximidade, recusa fora do alcance, zona salva e restaurada, sala errada recusada, inimigos da Orla
// fora do raio de chegada, e a zona 6 persistida ao reconectar.
// Uso: SERVER=http://localhost:2999 node test/zones.mjs   (servidor de teste sem carregar o .env)
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`);
};

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const name = "Zn" + Math.random().toString(10).slice(2, 8);
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name, class: "warrior" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);
const zoneApi = async () => (await (await fetch(`${HTTP}/api/me`, { headers: { Authorization: `Bearer ${token}` } })).json()).characters[0].zone;

async function join(room, tk = token) {
  const r = await new Client(WS).joinOrCreate(room, { token: tk });
  await new Promise((ok) => (r.state?.players ? ok() : r.onStateChange.once(ok)));
  const ev = { travel: [], notice: [], left: null };
  r.onMessage("travel", (m) => ev.travel.push(m));
  r.onMessage("notice", (m) => ev.notice.push(String(m.text)));
  r.onLeave((c) => (ev.left = c));
  return { r, ev, me: () => r.state.players.get(r.sessionId) };
}
const waitFor = async (fn, ms) => { for (let t = 0; t < ms; t += 100) { if (fn()) return true; await sleep(100); } return false; };
const near = (p, x, y, d = 2) => Math.hypot(p.x - x, p.y - y) <= d;

console.log("\n== Cidade segura (zona 4) ==");
check("personagem novo começa na cidade (API)", (await zoneApi()) === 4);
let H = await join("zone4");
check("nasce na cidade, no ponto de nascimento", H.r.state.zoneId === 4 && near(H.me(), 24, 30, 0.5), `(${H.me().x}, ${H.me().y})`);
check("a cidade não tem inimigos nem chefe", [...H.r.state.enemies.keys()].filter((k) => !k.startsWith("training_")).length === 0);
H.r.send("travel", { to: 7 });
await sleep(400);
check("pedir o Bosque de longe é recusado (sem travessia)", H.ev.travel.length === 0 && H.ev.notice.some((t) => t.includes("portal")));
H.r.send("travel", { to: 99 });
H.r.send("travel", { to: "6" });
await sleep(200);
check("pedidos inválidos de travessia são ignorados", H.ev.travel.length === 0 && H.ev.left === null);
H.r.send("move_to", { x: 24, y: 0 }); // portão norte: leva direto à Orla (sem menu)
check("pisar no portão norte atravessa para a Orla de Cinzas (zona 6)", await waitFor(() => H.ev.travel.length > 0, 16000) && H.ev.travel[0].zone === 6, JSON.stringify(H.ev.travel));
check("o servidor já gravou a zona 6 (API)", (await zoneApi()) === 6);
await H.r.leave(true);
await sleep(300);

console.log("\n== Orla de Cinzas (zona 6) ==");
let O = await join("zone6");
check("chega à Orla junto do portal sul (fora do raio dele)", O.r.state.zoneId === 6 && near(O.me(), 120, 235, 0.5), `zona ${O.r.state.zoneId} em (${O.me().x}, ${O.me().y})`);
check("a Orla tem inimigos (grupos de esqueletos) e chefe", O.r.state.enemies.size > 0 && O.r.state.enemies.has("boss"));
{
  const far = []; O.r.state.enemies.forEach((e, id) => { if (Math.hypot(e.x - 120, e.y - 235) < 14) far.push(id); });
  check("nenhum inimigo a menos de 14 tiles do ponto de chegada", far.length === 0, far.join(","));
}
check("API informa a zona do personagem (6)", (await zoneApi()) === 6);
O.r.send("travel", { to: 4 });
await sleep(300);
check("pedir o portal sul de longe é recusado", O.ev.travel.length === 0 && O.ev.notice.some((t) => t.includes("portal")));
await O.r.leave(true);
await sleep(300);

console.log("\n== Reconexão ==");
const B = await join("zone6");
check("zona salva e restaurada ao reconectar (volta à zona 6)", B.r.state.zoneId === 6 && (await zoneApi()) === 6);
let rejected = false;
try { const bad = await join("zone7"); await bad.r.leave(true); } catch { rejected = true; }
check("personagem da zona 6 é recusado na sala do Bosque (zona 7)", rejected);
await B.r.leave(true);

const ok = results.every(Boolean);
console.log(`\n${results.filter(Boolean).length}/${results.length} verificações passaram`);
process.exit(ok ? 0 : 1);
