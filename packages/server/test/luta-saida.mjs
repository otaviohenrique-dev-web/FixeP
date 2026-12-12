// Dois ou três clientes nas zonas de risco: nome oculto, cura só para quem não é hostil e "não se sai no meio da luta".
// Uso: servidor com TEST_START_ZONE=7 (ou 8) ECON_TEST=1 DANO_FIXO_TEST=1 SAIDA_COMBATE_TEST_S=5; suíte com ZONA=7 (ou 8).
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const ZONA = Number(process.env.ZONA ?? 8);
const SUSPEITO = "Player Suspeito";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (fn()) return true; await sleep(50); } return false; };
let n = 0;
const check = (nome, v, det = "") => { if (!v) { console.log(`FAIL  ${nome} ${det}`); process.exit(1); } n++; console.log(`PASS  ${nome}`); };

async function criar(token, cls) {
  const name = "Ls" + Math.random().toString(10).slice(2, 8);
  const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name, class: cls }) });
  if (!cr.ok) throw new Error(`criar: ${cr.status}`);
  return { token, name, charId: (await cr.json()).character.id };
}
const novo = async (cls = "warrior") => criar((await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json()).token, cls);
async function join(c, zona = ZONA) {
  const r = await new Client(HTTP.replace(/^http/, "ws")).joinOrCreate(`zone${zona}`, { token: c.token, charId: c.charId });
  const ev = { inv: null, travel: null, nomes: new Map(), chat: [], inspect: null, notice: [], heal: [] };
  r.onMessage("*", () => {});
  r.onMessage("inv", (m) => (ev.inv = m));
  r.onMessage("travel", (m) => (ev.travel = m.zone));
  r.onMessage("nomes", (m) => m.nomes.forEach((x) => ev.nomes.set(x.id, x)));
  r.onMessage("chat", (m) => ev.chat.push(m));
  r.onMessage("inspect_res", (m) => (ev.inspect = m));
  r.onMessage("notice", (m) => ev.notice.push(String(m.text)));
  r.onMessage("heal", (m) => ev.heal.push(m));
  await until(() => !!r.state?.players?.get(r.sessionId));
  r.send("inv_sync", {});
  r.send("nomes_sync", {});
  await until(() => !!ev.inv && ev.nomes.has(r.sessionId));
  return { ...c, r, ev, id: r.sessionId, me: () => r.state.players.get(r.sessionId) };
}
const ve = (quem, alvo) => quem.ev.nomes.get(alvo.id)?.nome;
const soma = (...listas) => { const t = {}; for (const l of listas) for (const s of l) if (s) t[s.id] = (t[s.id] ?? 0) + s.qty; return JSON.stringify(Object.entries(t).sort()); };
const chao = (r) => [...r.state.items.values()].map((g) => ({ id: g.itemId, qty: g.qty }));
const bater = (a, alvo) => { const p = a.r.state.players.get(alvo); if (p) a.r.send("act", { a: "attack", ax: p.x, ay: p.y }); };
async function grupo(a, b) { a.r.send("party_invite", { name: b.name }); await sleep(1700); b.r.send("party_accept", {}); return until(() => !!a.me().party && a.me().party === b.me().party, 4000); }
async function desfaz(a) { a.r.send("party_leave", {}); await until(() => !a.me().party, 4000); }
const curas = (de, em) => em.ev.heal.filter((h) => h.id === em.id && (h.by ?? h.from) === de.id).length;
async function lancaCura(c, alvo, acao = "skill1") { c.r.send("act", { a: acao, ax: alvo.me().x, ay: alvo.me().y }); await sleep(600); }

const A = await join(await novo()), B = await join(await novo()), C = await join(await novo("cleric"));
check(`três jogadores na zona ${ZONA}`, A.r.state.zoneId === ZONA && A.r.state.players.size === 3);
// o Clérigo escolhe a Cura Focada só fora de combate
check("o estado da sala não leva o nome de ninguém", !A.r.state.players.get(B.id).name);

if (ZONA === 7) {
  check("amarela: sem PvP todos veem o nome", await until(() => ve(A, B) === B.name));
  await lancaCura(C, B);
  check("amarela: sem PvP a cura chega", curas(C, B) > 0);
  B.r.send("pvp", { on: true });
  A.r.send("pvp", { on: true });
  check("amarela: os dois ligam o PvP", await until(() => A.me().pvp && B.me().pvp, 8000));
}

console.log("== nome oculto");
check("hostil aparece como Player Suspeito", await until(() => ve(A, B) === SUSPEITO && A.ev.nomes.get(B.id).oculto), String(ve(A, B)));
check("cada um vê o próprio nome", ve(B, B) === B.name);
B.r.send("chat", { text: "quem sou eu" });
await until(() => A.ev.chat.some((m) => m.id === B.id) && B.ev.chat.some((m) => m.id === B.id));
check("o chat local não vaza o nome", A.ev.chat.find((m) => m.id === B.id).name === SUSPEITO && B.ev.chat.find((m) => m.id === B.id).name === B.name);
A.r.send("inspect", { name: B.name });
await sleep(500);
check("inspecionar por nome não confirma quem é o suspeito", A.ev.inspect === null);
A.r.send("inspect", { id: B.id });
check("inspecionar o suspeito revela o nome real", await until(() => A.ev.inspect?.name === B.name));
check("grupo formado", await grupo(A, B));
check("membro do grupo vê o nome", await until(() => ve(A, B) === B.name && ve(B, A) === A.name));
check("quem está fora do grupo continua sem ver", ve(C, B) === SUSPEITO);
await desfaz(A);
check("saiu do grupo: o nome volta a ficar oculto", await until(() => ve(A, B) === SUSPEITO));

console.log("== cura");
bater(A, B.id);
check("B apanha", await until(() => B.me().hp < B.me().maxHp, 4000));
if (ZONA === 7) check("amarela: o Clérigo está sem PvP", !C.me().pvp);
await sleep(5200);
let antes = curas(C, B);
await lancaCura(C, B);
check("cura em área não alcança quem é hostil (ou está em PvP fora do grupo)", curas(C, B) === antes);
C.r.send("q_mode", { mode: 1 });
await until(() => C.me().qMode === 1, 12000);
check("Clérigo na Cura Focada", C.me().qMode === 1);
await sleep(4200);
await lancaCura(C, B);
check("cura focada também não", curas(C, B) === antes && B.me().healStacks === 0);
check("Clérigo com mana para a ultimate", await until(() => C.me().mana >= 90, 20000));
await lancaCura(C, B, "ultimate");
check("a ultimate saiu (gastou mana)", C.me().mana < 60, String(C.me().mana));
check("a ultimate (cura, escudo e purificação) também não", curas(C, B) === antes && !B.me().buff);
check("grupo do Clérigo com B", await grupo(C, B));
await until(() => C.me().mana >= 40, 15000);
await sleep(1000);
await lancaCura(C, B);
check("no mesmo grupo a cura chega", await until(() => curas(C, B) > antes, 2000));
await desfaz(C);

console.log("== sair no meio da luta");
// o Clérigo sai de perto: os golpes em área não podem atingir um terceiro
C.r.send("move_to", { x: C.me().x - 8, y: C.me().y - 8 });
await until(() => Math.hypot(C.me().x - B.me().x, C.me().y - B.me().y) > 6, 8000);
const inteiro = () => B.me();
bater(A, B.id);
await sleep(900);
const hp = B.me().hp, pos = [B.me().x, B.me().y], bolsa = soma(B.ev.inv.inv), idB = B.id;
check("B está ferido e com itens", hp < inteiro().maxHp && B.ev.inv.inv.some(Boolean));
await B.r.leave(true);
await sleep(700);
check("quem fecha a página lutando continua no mapa", !!A.r.state.players.get(idB) && A.r.state.players.size === 3);
let recusou = false;
try { const outro = await criar(B.token, "archer"); const x = await join(outro, ZONA); await x.r.leave(true); } catch { recusou = true; }
check("outro personagem da conta não serve para escapar", recusou && !!A.r.state.players.get(idB));
const B2 = await join(B);
check("reconectar reassume o mesmo corpo, sem duplicar", B2.r.state.players.size === 3 && !A.r.state.players.get(idB) && Math.hypot(B2.me().x - pos[0], B2.me().y - pos[1]) < 0.3);
check("vida e mochila são as de antes (nada de cura ou item de graça)", B2.me().hp <= hp + 2 && !B2.me().shield && soma(B2.ev.inv.inv) === bolsa, `${B2.me().hp} x ${hp}`);
if (ZONA === 7) check("amarela: o PvP continua ligado depois de reconectar", B2.me().pvp);
// segunda conexão com a primeira ainda aberta (outra aba) no meio da luta: mesma coisa
bater(A, B2.id);
await sleep(900);
const hp2 = B2.me().hp, id2 = B2.id;
const B3 = await join(B);
check("abrir outra aba no meio da luta não cura nem protege", B3.me().hp <= hp2 + 2 && B3.r.state.players.size === 3 && !A.r.state.players.get(id2));

console.log("== fora da luta o corpo sai sozinho");
const id3 = B3.id;
bater(A, id3);
await sleep(900);
await B3.r.leave(false); // queda sem despedida
await sleep(800);
check("queda de conexão em combate também deixa o corpo", !!A.r.state.players.get(id3));
check("passado o tempo sem dano, o corpo some", await until(() => !A.r.state.players.get(id3), 12000));
const B4 = await join(B);
check("volta normalmente, com a mochila intacta e sem nada no chão", soma(B4.ev.inv.inv) === bolsa && chao(A.r).length === 0);
await sleep(6000);
const idA = A.id;

console.log("== morrer desconectado");
const total = soma(B4.ev.inv.inv);
if (ZONA === 7) { // quem saiu de vez volta com o PvP desligado: liga de novo
  B4.r.send("pvp", { on: true });
  check("amarela: B religa o PvP", await until(() => B4.me().pvp && A.me().pvp, 9000));
}
bater(A, B4.id);
await sleep(900);
const id4 = B4.id;
await B4.r.leave(true);
for (let i = 0; i < 80 && A.r.state.players.get(id4) && !A.r.state.players.get(id4).dead; i++) { bater(A, id4); await sleep(500); }
check("o corpo de quem saiu pode ser abatido", A.r.state.players.get(id4)?.dead === true);
check("a mochila cai no chão, sem duplicar", (await until(() => chao(A.r).length > 0, 4000)) && soma(chao(A.r)) === total, soma(chao(A.r)) + " x " + total);
check("o corpo some depois", await until(() => !A.r.state.players.get(id4), 8000));
await sleep(500);
let naZona = false;
try { const x = await join(B, ZONA); await x.r.leave(true); naZona = true; } catch { /* esperado */ }
check("quem morreu desconectado não volta à zona", !naZona);
const B5 = await join(B, 4);
check("está em Brasalume com a mochila vazia", B5.ev.inv.inv.every((s) => !s), soma(B5.ev.inv.inv));
check("quem ficou continua conectado", !!A.r.state.players.get(idA));
console.log(`\n${n} verificações passaram`);
process.exit(0);
