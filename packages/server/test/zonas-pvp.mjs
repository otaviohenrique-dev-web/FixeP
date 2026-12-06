// Integração com dois clientes nas zonas de risco: PvP por zona, queda da mochila (sem duplicar), volta a Brasalume, portais e avisos.
// Uso: servidor com TEST_START_ZONE=7 (ou 8) ECON_TEST=1 COLETA_TEST=1 DANO_FIXO_TEST=1; suíte com ZONA=7 (ou 8).
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const ZONA = Number(process.env.ZONA ?? 7);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (fn()) return true; await sleep(50); } return false; };
let n = 0;
const check = (nome, v, det = "") => { if (!v) { console.log(`FAIL  ${nome} ${det}`); process.exit(1); } n++; console.log(`PASS  ${nome}`); };

async function novo() {
  const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
  const name = "Zp" + Math.random().toString(10).slice(2, 8);
  const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name, class: "warrior" }) });
  if (!cr.ok) throw new Error(`criar: ${cr.status}`);
  return { token, name };
}
async function join(c, zona, opts = {}) {
  const r = await new Client(HTTP.replace(/^http/, "ws")).joinOrCreate(`zone${zona}`, { token: c.token, ...opts });
  const ev = { inv: null, travel: null, risco: [], notice: [], denied: 0, gate: 0, left: null };
  r.onMessage("*", () => {});
  r.onMessage("inv", (m) => (ev.inv = m));
  r.onMessage("travel", (m) => (ev.travel = m.zone));
  r.onMessage("risco", (m) => ev.risco.push(m.zone));
  r.onMessage("notice", (m) => ev.notice.push(String(m.text)));
  r.onMessage("travel_denied", () => ev.denied++);
  r.onMessage("world_map", () => ev.gate++);
  r.onLeave((code) => (ev.left = code));
  await until(() => !!r.state?.players?.get(r.sessionId));
  r.send("inv_sync", {});
  await until(() => !!ev.inv);
  return { ...c, r, ev, me: () => r.state.players.get(r.sessionId) };
}
const soma = (...listas) => { const t = {}; for (const l of listas) for (const s of l) if (s) t[s.id] = (t[s.id] ?? 0) + s.qty; return JSON.stringify(Object.entries(t).sort()); };
const chao = (r) => [...r.state.items.entries()].map(([gid, g]) => ({ gid, id: g.itemId, qty: g.qty }));
const bater = (a, b) => a.r.send("act", { a: "attack", ax: b.me().x, ay: b.me().y });
async function golpeia(a, b, vezes = 2) { const antes = b.me().hp; for (let i = 0; i < vezes; i++) { bater(a, b); await sleep(800); } return antes - b.me().hp; }
const vai = async (p, x, y, ms = 12000) => { p.r.send("move_to", { x, y }); return until(() => Math.hypot(p.me().x - x, p.me().y - y) < 0.2, ms); };

const A = await join(await novo(), ZONA), B = await join(await novo(), ZONA);
check(`os dois na zona ${ZONA}, sem monstros`, A.r.state.zoneId === ZONA && A.r.state.enemies.size === 0 && !!B.me());

if (ZONA === 7) {
  check("amarela: entra com o PvP desligado", !A.me().pvp && !B.me().pvp);
  check("amarela: sem PvP não há dano", (await golpeia(A, B)) === 0);
  A.r.send("pvp", { on: true });
  await sleep(1000);
  check("amarela: ligar exige canalizar", !A.me().pvp && A.me().pvpChan === 1);
  check("amarela: PvP ligado depois da canalização", await until(() => A.me().pvp, 7000));
  check("amarela: quem não ligou nunca é atingido", (await golpeia(A, B)) === 0);
  check("amarela: quem não ligou também não fere", (await golpeia(B, A)) === 0);
  await sleep(5200);
  B.r.send("pvp", { on: true });
  check("amarela: o segundo liga", await until(() => B.me().pvp, 7000));
} else {
  check("preta: PvP ligado desde a entrada", A.me().pvp && B.me().pvp);
  A.r.send("pvp", { on: false });
  check("preta: não há como desligar", await until(() => A.ev.notice.some((t) => /o tempo todo/i.test(t)), 3000) && A.me().pvp && A.me().pvpChan === 0);
  A.r.send("party_invite", { name: B.name });
  await sleep(300);
  B.r.send("party_accept", {});
  check("grupo formado", await until(() => A.me().party && A.me().party === B.me().party, 4000));
  check("preta: membros do grupo não se ferem", (await golpeia(A, B)) === 0);
  B.r.send("party_leave", {});
  await until(() => !B.me().party, 4000);
}
// trava de nível: conta nova não coleta o grau da zona (mesmo com as ferramentas do kit de teste)
const grau = ZONA === 7 ? { no: 4, nivel: 2 } : { no: 4, nivel: 3 };
A.ev.notice.length = 0;
A.r.send("coletar", { id: grau.no });
check(`conta nova não coleta grau ${grau.nivel} nesta zona`, await until(() => A.ev.notice.some((t) => t.includes(`nível ${grau.nivel}`)), 3000), A.ev.notice.join(" | "));
check("PvP: há dano entre os dois", (await golpeia(A, B, 1)) > 0);
if (ZONA === 7) {
  B.r.send("pvp", { on: false });
  check("amarela: não se sai do PvP no meio da luta", await until(() => B.ev.notice.some((t) => /combate/i.test(t)), 3000) && B.me().pvp && B.me().pvpChan === 0);
}

const bolsaA = A.ev.inv.inv, bolsaB = B.ev.inv.inv, equipB = JSON.stringify(B.ev.inv.equip), ferroB = B.ev.inv.iron;
const itensB = bolsaB.filter(Boolean).length, antes = soma(bolsaA, bolsaB);
check("a vítima tem itens na mochila", itensB > 5 && chao(A.r).length === 0);
for (let i = 0; i < 60 && !B.me()?.dead; i++) { bater(A, B); await sleep(500); }
check("B é abatido", B.me().dead);
check("a mochila de B cai no chão", await until(() => chao(A.r).length > 0 && B.ev.inv.inv.every((s) => !s), 4000));
check("equipamento vestido e moedas ficam", JSON.stringify(B.ev.inv.equip) === equipB && B.ev.inv.iron === ferroB);
await sleep(500);
check("nada duplicado nem perdido logo após a queda", soma(A.ev.inv.inv, B.ev.inv.inv, chao(A.r)) === antes, soma(A.ev.inv.inv, chao(A.r)) + " x " + antes);
check("quem morre volta a Brasalume", await until(() => B.ev.travel === 4, 12000));
await B.r.leave(true);
for (const g of chao(A.r)) { A.r.send("pickup", { id: g.gid }); A.r.send("pickup", { id: g.gid }); await sleep(120); }
await sleep(600);
check("A saqueia (pedido repetido não duplica; o que não couber fica no chão)", soma(A.ev.inv.inv, chao(A.r)) === antes && soma(A.ev.inv.inv) !== soma(bolsaA));
const depoisA = soma(A.ev.inv.inv);
let recusou = false;
try { const x = await join(B, ZONA); await x.r.leave(true); } catch { recusou = true; }
check("B não volta direto à zona onde morreu", recusou);
const C = await join(B, 4);
check("B está em Brasalume com a mochila vazia gravada, equipamento e moedas", C.ev.inv.inv.every((s) => !s) && JSON.stringify(C.ev.inv.equip) === equipB && C.ev.inv.iron === ferroB);
await C.r.leave(true);
await A.r.leave(true);
await sleep(600);
const A2 = await join(A, ZONA);
check("o saque de A foi gravado", soma(A2.ev.inv.inv) === depoisA);
await A2.r.leave(true);

if (ZONA === 7) {
  // portais: sul sem aviso (fuga), norte com aviso e confirmação; a azul recusa PvP; a cidade não leva direto às zonas fundas
  let D = await join(await novo(), 7);
  D.r.send("move_to", { x: 120, y: 238 });
  check("portal sul da amarela leva à azul sem pedir confirmação", await until(() => D.ev.travel === 6, 12000));
  await D.r.leave(true); await sleep(300);
  D = await join(D, 6, { load: true });
  check("chega junto do portal norte da azul, com a bolha", Math.hypot(D.me().x - 120, D.me().y - 16) < 0.5 && D.me().shield);
  D.r.send("ready", {});
  D.r.send("pvp", { on: true });
  check("azul: sem PvP", await until(() => D.ev.notice.some((t) => /pac/i.test(t)), 3000) && !D.me().pvp);
  await sleep(8500);
  D.r.send("move_to", { x: 120, y: 13 });
  check("pisar no portal para a amarela mostra o aviso e não atravessa", (await until(() => D.ev.risco.includes(7), 8000)) && (await sleep(800), D.ev.travel !== 7));
  D.ev.risco.length = 0;
  D.r.send("travel", { to: 7 });
  check("pedido sem confirmar só repete o aviso", await until(() => D.ev.risco.includes(7), 3000) && D.ev.travel !== 7);
  D.r.send("travel", { to: 7, risco: true });
  check("confirmando, atravessa para a amarela", await until(() => D.ev.travel === 7, 5000));
  await D.r.leave(true); await sleep(300);
  D = await join(D, 7, { load: true });
  check("chega junto do portal sul da amarela, com PvP desligado", Math.hypot(D.me().x - 120, D.me().y - 235) < 0.5 && !D.me().pvp); // sem bolha aqui: ela tem intervalo de 60 s e acabou de ser dada na azul
  await D.r.leave(true);
  const E = await join(B, 4);
  await vai(E, 24, 0, 20000);
  await until(() => E.ev.gate > 0, 5000);
  E.r.send("travel", { to: 7 });
  check("o portão da cidade não leva direto à amarela", await until(() => E.ev.denied > 0, 3000) && E.ev.travel === null);
  await E.r.leave(true);
} else {
  let D = await join(await novo(), 8);
  D.r.send("move_to", { x: 120, y: 238 });
  check("portal sul da preta leva à amarela sem confirmação", await until(() => D.ev.travel === 7, 12000));
  await D.r.leave(true); await sleep(300);
  D = await join(D, 7);
  await sleep(8500);
  D.r.send("move_to", { x: 120, y: 13 });
  check("o portal para a preta avisa antes", await until(() => D.ev.risco.includes(8), 8000) && D.ev.travel !== 8);
  D.r.send("travel", { to: 8, risco: true });
  check("confirmando, entra na preta", await until(() => D.ev.travel === 8, 5000));
  await D.r.leave(true); await sleep(300);
  D = await join(D, 8, { load: true });
  check("chega junto do portal sul da preta, protegido pela bolha", Math.hypot(D.me().x - 120, D.me().y - 235) < 0.5 && D.me().shield && D.me().pvp);
  await D.r.leave(true);
}
console.log(`\n${n} verificações passaram`);
process.exit(0);
