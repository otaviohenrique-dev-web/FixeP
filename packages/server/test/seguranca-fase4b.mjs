// Fase 4B: tentativas de QUEBRAR os sistemas novos (slots, escolha de skill por peça, proficiência) contra o servidor autoritativo.
//  - trocar de arma não devolve a recarga do E (trava por slot, não só por skill)
//  - slot_escolha com lixo (NaN, negativo, string, objeto, slot inventado) é ignorado e não derruba a conexão; spam não corrompe nem some com a escolha
//  - arma de outra classe não equipa; trocar de arma várias vezes não duplica nem perde item
//  - sem a arma equipada o abate NÃO rende XP de proficiência; com ela rende
// Servidor de teste: GUERREIRO_2B_TEST=1 SLOTS_LEGADO_TEST=0 ECON_TEST=1 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2999 node test/seguranca-fase4b.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Sg" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);

async function entrar() {
  const room = await new Client(WS).joinOrCreate("zone6", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  const S = { room, inv: null, swing: [], denied: [], prof: null, saiu: null };
  room.onMessage("inv", (m) => (S.inv = m));
  room.onMessage("swing", (m) => S.swing.push(m));
  room.onMessage("act_denied", (m) => S.denied.push(m.a));
  room.onMessage("proficiencia", (m) => (S.prof = m));
  room.onMessage("*", () => {});
  room.onLeave((c) => (S.saiu = c));
  room.send("inv_sync", {});
  await until(() => S.inv, 5000);
  S.me = () => room.state.players.get(room.sessionId);
  S.vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); if (i < 0) return false; room.send("inv_equip", { slot: i }); return until(() => S.inv.equip.weapon === id || Object.values(S.inv.equip).includes(id), 4000); };
  S.tirar = async (slot) => { room.send("inv_unequip", { slot }); return until(() => !S.inv.equip[slot], 4000); };
  S.usos = (k) => S.swing.filter((s) => s.id === room.sessionId && s.a === k).length;
  S.esc = () => JSON.parse(S.me().slotEsc || "{}");
  S.profXp = async () => { S.prof = null; room.send("proficiencia_sync", {}); await until(() => S.prof, 3000); return (S.prof?.itens ?? []).filter((i) => /^(arma|sec):/.test(i.chave)).reduce((a, i) => a + i.xp, 0); };
  S.total = () => [...S.inv.inv.filter(Boolean).map((x) => `${x.id}`), ...Object.values(S.inv.equip).filter(Boolean)].sort().join();
  return S;
}
const matar = async (S, id) => {
  const e = S.room.state.enemies.get(id);
  S.room.send("move_to", { x: e.x - 0.9, y: e.y + 0.1 });
  await until(() => Math.hypot(S.me().x - e.x, S.me().y - e.y) < 1.6, 9000);
  const t0 = Date.now();
  while (e.st !== "dead" && Date.now() - t0 < 60000 && !S.me().dead) { S.room.send("act", { a: "attack", ax: e.x, ay: e.y }); await sleep(500); }
  return e.st === "dead";
};

let S = await entrar();

console.log("== E: trocar de arma não devolve a recarga (recarga por slot, não só por skill)");
check("equipa a Espada Larga (E = Redemoinho de Lâminas)", await S.vestir("espada_larga_common"));
await until(() => S.me().mana >= Math.min(S.me().maxMana, 60), 30000, 100);
S.denied.length = 0; S.room.send("act", { a: "e", ax: 125, ay: 235 }); await sleep(400);
check("o E da Espada Larga dispara", S.usos("w_redemoinho") === 1 && !S.denied.includes("e"), JSON.stringify([S.swing.map((s) => [s.a, s.s]), S.denied]));
check("equipa a Lâmina Rúnica (E = Sentença Rúnica)", await S.vestir("lamina_runica_common"));
await until(() => S.me().mana >= Math.min(S.me().maxMana, 60), 30000, 100);
S.denied.length = 0; S.room.send("act", { a: "e", ax: 125, ay: 235 }); await sleep(400);
check("logo após a troca o E é RECUSADO (a ultimate não volta pronta)", S.usos("w_sentenca") === 0 && S.denied.includes("e"), JSON.stringify([S.usos("w_sentenca"), S.denied]));
check("equipa a Espada de Uma Mão e tenta de novo: continua recusado", (await S.vestir("espada_1m_common")) && (S.denied.length = 0, S.room.send("act", { a: "e", ax: 125, ay: 235 }), await sleep(400), S.usos("w_cruzado") === 0 && S.denied.includes("e")));
check("a trava é só do slot E: W continua livre", (S.room.send("act", { a: "w", ax: 125, ay: 235 }), await sleep(400), S.usos("skill2") === 1));
let liberou = false; // a trava expira com a recarga da skill usada (o E não fica preso para sempre)
for (let t = 0; t < 25 && !liberou; t++) { await sleep(2000); await until(() => S.me().mana >= Math.min(S.me().maxMana, 60), 20000, 100); S.room.send("act", { a: "e", ax: 125, ay: 235 }); await sleep(300); liberou = S.usos("w_cruzado") === 1; }
check("depois da recarga o E volta a funcionar com a arma atual", liberou);

console.log("\n== Troca de arma não duplica nem perde itens");
const antes = S.total();
for (let i = 0; i < 4; i++) for (const w of ["espada_larga_common", "lamina_runica_common", "espada_1m_common"]) await S.vestir(w);
await sleep(300); S.inv = null; S.room.send("inv_sync", {}); await until(() => S.inv, 3000);
check("a lista de itens (mochila + equipados) é idêntica depois de 12 trocas", S.total() === antes, `${antes}\n${S.total()}`);
const arma0 = S.inv.equip.weapon;
S.room.send("inv_equip", { slot: S.inv.inv.findIndex((x) => x?.id === "varinha_common") }); await sleep(400);
check("arma de OUTRA classe (varinha do mago) não equipa", S.inv.equip.weapon === arma0, `${S.inv.equip.weapon}`);
S.room.send("inv_equip", { slot: S.inv.inv.findIndex((x) => x?.id === "cetro_common") }); await sleep(400);
check("o cetro do clérigo também não", S.inv.equip.weapon === arma0);

console.log("\n== slot_escolha com lixo");
check("equipa o elmo e o peitoral", (await S.vestir("warrior_helmet_epic")) && (await S.vestir("warrior_armor_rare")));
const hostis = [
  { slot: "d", i: NaN }, { slot: "d", i: -1 }, { slot: "d", i: 3 }, { slot: "d", i: 1.5 }, { slot: "d", i: "1" }, { slot: "d", i: null }, { slot: "d", i: [1] }, { slot: "d", i: { v: 1 } }, { slot: "d", i: 1e300 }, { slot: "d", i: Infinity },
  { slot: "D", i: 1 }, { slot: "e", i: 1 }, { slot: "q", i: 1 }, { slot: "attack", i: 1 }, { slot: "__proto__", i: 1 }, { slot: ["d"], i: 1 }, { slot: { toString: "d" }, i: 1 }, { slot: "d" }, { i: 1 }, {}, null, "d", 7, [], { slot: "d ", i: 1 },
  { slot: "f", i: 1 }, // sem botas equipadas
];
for (const h of hostis) S.room.send("slot_escolha", h);
await sleep(800);
check("nenhum payload hostil muda a escolha (continua sem nada gravado)", Object.keys(S.esc()).length === 0, JSON.stringify(S.esc()));
check("e o servidor não derrubou a conexão por causa disso", S.saiu === null, String(S.saiu));
S.room.send("act", { a: "d", ax: 125, ay: 235 }); await sleep(400);
check("o jogo segue normal: D dispara a 1ª opção do Elmo (Brado de Guerra)", S.usos("w_brado") === 1 || S.denied.includes("d"), JSON.stringify(S.swing.slice(-1)));

console.log("\n== slot_escolha em rajada (spam)");
for (let i = 0; i < 80; i++) S.room.send("slot_escolha", { slot: i % 3 === 0 ? "d" : "r", i: (i % 2) + 1 });
await sleep(1500);
const eSpam = S.saiu === null ? S.esc() : null;
check("em rajada o servidor ou limita (expulsa) ou mantém só valores válidos 0–2 nos slots d/r", S.saiu !== null || Object.entries(eSpam).every(([k, v]) => ["d", "r", "f"].includes(k) && [1, 2].includes(v)), JSON.stringify(eSpam ?? S.saiu));
console.log(`   (conexão ${S.saiu === null ? "mantida" : "encerrada pelo servidor (rate limit), code " + S.saiu}; escolha atual ${JSON.stringify(eSpam)})`);
if (S.saiu === null) { await sleep(600); await Promise.race([S.room.leave(true), sleep(2000)]); await sleep(1500); const ultimo = eSpam; S = await entrar(); check("o que o servidor tinha na memória é exatamente o que foi gravado (sem corrida de gravação)", JSON.stringify(S.esc()) === JSON.stringify(ultimo), `${JSON.stringify(S.esc())} vs ${JSON.stringify(ultimo)}`); }
else { await sleep(1500); S = await entrar(); check("depois da expulsão o personagem volta com escolha válida", Object.values(S.esc()).every((v) => [1, 2].includes(v)), JSON.stringify(S.esc())); }

console.log("\n== XP de proficiência: só com a arma equipada");
await S.vestir("espada_1m_common");
check("tira a arma (e não há mão secundária)", await S.tirar("weapon") && !S.inv.equip.offhand);
const x0 = await S.profXp();
check("sem arma, o abate acontece", await matar(S, "e1"));
await sleep(600);
const x1 = await S.profXp();
check("sem a arma equipada o abate NÃO rende XP de proficiência", x1 === x0, `${x0} -> ${x1}`);
check("equipa a arma de novo", await S.vestir("espada_1m_common"));
check("com a arma, o abate acontece", await matar(S, "e2"));
await sleep(600);
const x2 = await S.profXp();
check("com a arma equipada o abate rende XP", x2 > x1, `${x1} -> ${x2}`);

console.log(`\n${results.filter(Boolean).length}/${results.length} verificações passaram`);
await Promise.race([S.room.leave(true), sleep(1500)]);
process.exit(results.every(Boolean) ? 0 : 1);
