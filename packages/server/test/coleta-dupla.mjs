// Pontos de coleta compartilhados: dois clientes veem o mesmo nó no mesmo lugar e disputam as cargas.
// Uso: servidor com TEST_START_ZONE=6 COLETA_ROTACAO_S=100000.
import fs from "node:fs";
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (fn()) return true; await sleep(50); } return false; };
const check = (nome, v, det = "") => { if (!v) { console.log(`FAIL  ${nome} ${det}`); process.exit(1); } console.log(`PASS  ${nome}`); };

const mapa = JSON.parse(fs.readFileSync(new URL("../data/mapas/orla_de_cinzas.tmj", import.meta.url)));
const recurso = new Map(mapa.layers.find((l) => l.name === "pontos").objects.filter((o) => o.type === "coleta").map((o) => [o.id, o.properties[0].value]));
const aMao = ["pedra_solta", "fibra_silvestre", "resto_carcaca", "galho_caido"];
const col = mapa.layers.find((l) => l.name === "colisao").data;
const livre = (x, y) => [-0.4, 0.4].every((dx) => [-0.4, 0.4].every((dy) => !col[Math.floor(y + dy + 0.5) * 240 + Math.floor(x + dx + 0.5)]));
const reta = (x, y) => Array.from({ length: 400 }, (_, i) => i / 399).every((t) => livre(120 + (x - 120) * t, 235 + (y - 235) * t)); // o teste anda em linha reta

async function novo() {
  const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
  const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Cd" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
  if (!cr.ok) throw new Error(`criar: ${cr.status}`);
  return { token };
}
async function join(c) {
  const r = await new Client(HTTP.replace(/^http/, "ws")).joinOrCreate("zone6", { token: c.token });
  const ev = { estado: null, brutos: [], inicios: 0, loot: [], avisos: [] };
  r.onMessage("*", () => {});
  r.onMessage("loot", (m) => ev.loot.push(m));
  r.onMessage("notice", (m) => ev.avisos.push(String(m.text)));
  r.onMessage("coleta", (m) => { ev.brutos.push(m); if (m.s === "estado") ev.estado = m; else if (m.s === "inicio") ev.inicios++; });
  await until(() => !!r.state?.players?.get(r.sessionId));
  r.send("coleta_sync", {});
  await until(() => !!ev.estado);
  return { ...c, r, ev, me: () => r.state.players.get(r.sessionId) };
}
const lugar = (p, id) => p.ev.estado.nos.find((n) => n[0] === id).slice(1).join();

const contaA = await novo(), contaB = await novo();
const A = await join(contaA), B = await join(contaB);
check("os dois na mesma sala da Orla", A.r.roomId === B.r.roomId);
check("veem todos os nós nos mesmos lugares", A.ev.estado.nos.length === 144 && JSON.stringify(A.ev.estado.nos) === JSON.stringify(B.ev.estado.nos));
const alvo = A.ev.estado.nos.filter(([id, x, y]) => aMao.includes(recurso.get(id)) && reta(x, y)).sort((a, b) => Math.hypot(a[1] - 120, a[2] - 235) - Math.hypot(b[1] - 120, b[2] - 235))[0];
check("há um nó de mãos vazias alcançável", !!alvo);
const [id, x, y] = alvo;
for (const p of [A, B]) p.r.send("move_to", { x, y });
check("os dois chegam ao mesmo ponto", await until(() => [A, B].every((p) => Math.hypot(p.me().x - x, p.me().y - y) < 1.5), 90000));
for (const p of [A, B]) p.r.send("move_to", { x: p.me().x, y: p.me().y });
await sleep(500);
for (const p of [A, B]) p.r.send("coletar", { id });
check("os dois canalizam o mesmo ponto", await until(() => A.ev.inicios && B.ev.inicios, 3000));
check("o ponto esgota para os dois", await until(() => [A, B].every((p) => p.ev.estado.esgotados.includes(id)), 20000));
await sleep(3500); // tempo de uma canalização a mais: nada pode sair depois da última carga
const total = A.ev.loot.length + B.ev.loot.length;
check("3 cargas, 3 entregas no total (nem a mais, nem a menos)", total === 3, `entregas=${total} (${A.ev.loot.length}+${B.ev.loot.length})`);
check("os dois receberam material", A.ev.loot.length > 0 && B.ev.loot.length > 0);
for (const p of [A, B]) { p.ev.avisos.length = 0; p.r.send("coletar", { id }); }
check("depois disso, os dois ouvem que esgotou", await until(() => [A, B].every((p) => p.ev.avisos.some((t) => /esgotado/i.test(t))), 3000));
check("o ponto esgotado continua no mesmo lugar", lugar(A, id) === `${x},${y}` && lugar(B, id) === `${x},${y}`);
check("nenhum tempo de volta vai ao cliente", [...A.ev.brutos, ...B.ev.brutos].filter((m) => m.s === "estado").every((m) => Object.keys(m).sort().join() === "esgotados,nos,s"));

const sala = A.r.roomId;
await A.r.leave(true);
await B.r.leave(true);
await sleep(1500);
const C = await join(await novo());
check("a sala vazia foi descartada", C.r.roomId !== sala);
check("sala nova: o ponto segue esgotado e no mesmo lugar", C.ev.estado.esgotados.includes(id) && lugar(C, id) === `${x},${y}`);
await C.r.leave(true);
console.log("coleta compartilhada: tudo passou");
process.exit(0);
