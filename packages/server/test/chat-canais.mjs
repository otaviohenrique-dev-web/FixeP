// Roteamento dos canais de chat (servidor): global, local, grupo e sussurro (entrega, eco, offline, spoof, mute/taxa herdados).
// Uso: SERVER=http://localhost:2999 node test/chat-canais.mjs   (servidor de teste sem carregar o .env)
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = "") => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };

async function spawn(prefix) {
  const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
  const name = prefix + Math.random().toString(10).slice(2, 7);
  const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name, class: "warrior" }) });
  if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);
  const room = await new Client(WS).joinOrCreate("zone6", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  const ev = { chat: [], party: [], notice: [] };
  room.onMessage("chat", (m) => ev.chat.push(m));
  room.onMessage("party_chat", (m) => ev.party.push(m));
  room.onMessage("notice", (m) => ev.notice.push(String(m.text)));
  return { room, ev, name };
}

const A = await spawn("Ka");
const B = await spawn("Kb");
const C = await spawn("Kc");
await sleep(300);
const last = (u) => u.ev.chat.at(-1);

console.log("\n== global (padrão e explícito) ==");
A.room.send("chat", { text: "sem canal" });
await sleep(250);
check("sem canal = global, todos recebem", [A, B, C].every((u) => last(u)?.text === "sem canal" && last(u)?.canal === "global"));
A.room.send("chat", { text: "explicito", canal: "global" });
await sleep(250);
check("canal global explícito", last(C)?.text === "explicito" && last(C)?.name === A.name);

console.log("\n== local (mesma zona, perto) ==");
A.room.send("chat", { text: "so perto", canal: "local" });
await sleep(250);
check("quem está perto recebe com canal local", last(B)?.text === "so perto" && last(B)?.canal === "local" && last(C)?.text === "so perto");
check("o remetente recebe o eco", last(A)?.text === "so perto" && last(A)?.canal === "local");

console.log("\n== sussurro ==");
const nB = B.ev.chat.length, nC = C.ev.chat.length;
A.room.send("chat", { text: "segredo", canal: "sussurro", para: B.name.toUpperCase() });
await sleep(250);
check("destinatário recebe (nome sem diferença de caixa)", last(B)?.text === "segredo" && last(B)?.canal === "sussurro" && last(B)?.name === A.name);
check("terceiros NÃO recebem", C.ev.chat.length === nC && B.ev.chat.length === nB + 1);
check("remetente recebe o eco com o destinatário", last(A)?.text === "segredo" && last(A)?.para === B.name, JSON.stringify(last(A)));
A.room.send("chat", { text: "x", canal: "sussurro", para: "NinguemExiste" });
await sleep(250);
check("destinatário inexistente/offline: erro claro", A.ev.notice.some((t) => /não encontrado|offline/i.test(t)));
A.room.send("chat", { text: "x", canal: "sussurro", para: A.name });
await sleep(250);
check("sussurro para si mesmo é recusado", A.ev.notice.some((t) => /si mesmo/i.test(t)));
A.room.send("chat", { text: "x", canal: "sussurro" });
await sleep(250);
check("sussurro sem destinatário não vaza", C.ev.chat.length === nC && B.ev.chat.length === nB + 1);

console.log("\n== grupo ==");
const nP = B.ev.party.length;
A.room.send("chat", { text: "grupo?", canal: "grupo" });
await sleep(250);
check("sem grupo: aviso e ninguém recebe", A.ev.notice.some((t) => /grupo/i.test(t)) && B.ev.party.length === nP);

console.log("\n== validação e spoof ==");
A.room.send("chat", { text: "canal ruim", canal: "admin" });
await sleep(250);
check("canal inválido é recusado", last(B)?.text !== "canal ruim" && A.ev.notice.some((t) => /canal/i.test(t)));
A.room.send("chat", { text: "forjado", canal: "local", name: "Admin", id: B.room.sessionId });
await sleep(250);
check("nome/id do cliente são ignorados em qualquer canal", last(B)?.name === A.name && last(B)?.id === A.room.sessionId);
const n0 = B.ev.chat.length;
for (let i = 0; i < 8; i++) A.room.send("chat", { text: "f" + i, canal: i % 2 ? "local" : "global" });
await sleep(400);
check("a taxa limita todos os canais juntos", B.ev.chat.length - n0 <= 5 && A.ev.notice.some((t) => /rápido/i.test(t)), String(B.ev.chat.length - n0));

for (const u of [A, B, C]) u.room.leave();
console.log(fails ? `\n${fails} FALHA(S)` : "\nTudo certo");
process.exit(fails ? 1 : 0);
