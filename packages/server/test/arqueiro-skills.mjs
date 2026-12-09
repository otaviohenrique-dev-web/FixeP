// Skills novas do Arqueiro (Fase 2B) no servidor: cada uma dispara, gasta Foco, tem recarga própria e produz o efeito (buff, projétil, armadilha, avanço).
// Servidor de teste: PORT=2998 SLOTS_LEGADO_TEST=1 TEST_START_ZONE=6 API_RATE_MULT=100 (a skill vai direto só neste modo; em produção só vale o slot)
// Uso: SERVER=http://localhost:2998 node test/arqueiro-skills.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2998";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 4000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Ar" + Math.random().toString(10).slice(2, 8), class: "archer" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);
const room = await new Client(WS).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const S = { swing: [], denied: [], proj: [], trap: [], buffs: [] };
room.onMessage("swing", (m) => S.swing.push(m));
room.onMessage("act_denied", (m) => S.denied.push(m.a));
room.onMessage("proj", (m) => S.proj.push(m));
room.onMessage("trap", (m) => S.trap.push(m));
room.onMessage("buffs", (m) => (S.buffs = m.list));
room.onMessage("*", () => {});
const me = () => room.state.players.get(room.sessionId);
const act = (a, ax = me().x + 5, ay = me().y) => room.send("act", { a, ax, ay });
const usos = (k) => S.swing.filter((s) => s.id === room.sessionId && s.a === k).length;
const dist = (x, y) => Math.hypot(me().x - x, me().y - y);
const foco = () => me().mana;
await until(() => me().maxMana > 0);

const esperaFoco = (n) => until(() => foco() >= n, 20000, 100);
async function usa(k, esperaMs = 350, custo = 40) { await esperaFoco(custo); const f0 = foco(); const n0 = usos(k); act(k); await sleep(esperaMs); return { ok: usos(k) === n0 + 1, gasto: f0 - foco() }; }

console.log("== Buffs pessoais");
let r = await usa("x_olhar_aguia");
check("Olhar de Águia dispara, gasta 25 de Foco e aparece como buff 'mira'", r.ok && r.gasto >= 20 && S.buffs.some((b) => b.id === "mira"), `${JSON.stringify(r)} ${JSON.stringify(S.buffs)}`);
act("x_olhar_aguia"); await sleep(250);
check("usar de novo em recarga é recusado (recarga própria da skill)", S.denied.includes("x_olhar_aguia") || usos("x_olhar_aguia") === 1, JSON.stringify(S.denied));
await sleep(2500); // regenera Foco
r = await usa("x_rajada");
check("Rajada Rápida dispara e acelera o ataque (buff 'haste')", r.ok && S.buffs.some((b) => b.id === "haste"), JSON.stringify(S.buffs));
r = await usa("x_camuflagem");
check("Camuflagem dispara sem provocar (sem erro)", r.ok);

console.log("\n== Projéteis");
await sleep(4000);
const p0 = S.proj.length;
r = await usa("x_tiro_certeiro");
check("Tiro Certeiro cria 1 projétil", r.ok && S.proj.length === p0 + 1 && !S.proj.at(-1).blast, JSON.stringify(S.proj.at(-1)));
await sleep(3000);
r = await usa("x_marca");
check("Marca do Caçador cria um projétil", r.ok && S.proj.length === p0 + 2);
await sleep(3000);
r = await usa("x_virote", 350, 75);
check("Virote Explosivo cria um projétil com explosão (blast)", r.ok && (S.proj.at(-1).blast ?? 0) > 2, JSON.stringify(S.proj.at(-1)));

console.log("\n== Botas e Aviso");
await sleep(4500);
const x0 = me().x, y0 = me().y;
await esperaFoco(30); act("x_rolamento", x0 + 20, y0); await sleep(600);
const d1 = dist(x0, y0);
check("Rolamento Longo avança bem mais que 5 tiles (a Esquiva base)", d1 > 5.5, d1.toFixed(2));
await sleep(1500);
const x1 = me().x, y1 = me().y;
await esperaFoco(30); act("x_passo", x1 - 20, y1); await sleep(600);
check("Passo Fantasma avança ~5 tiles", dist(x1, y1) > 3.5 && usos("x_passo") === 1, dist(x1, y1).toFixed(2));
const t0 = S.trap.length;
await sleep(2000);
r = await usa("x_armadilha");
const tr = S.trap.at(-1);
check("Armadilha Veloz planta a cilada sob os pés", r.ok && S.trap.length === t0 + 1 && tr.s === "set" && Math.hypot(tr.x - me().x, tr.y - me().y) < 1.2, JSON.stringify(tr));
await sleep(2500);
r = await usa("x_aviso");
check("Disparo de Aviso dispara", r.ok);
check("uma skill x_ que não existe na classe é ignorada", (act("x_inexistente"), await sleep(300), usos("x_inexistente") === 0));

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
room.leave();
process.exit(results.every(Boolean) ? 0 : 1);
