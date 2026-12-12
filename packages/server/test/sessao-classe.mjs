// Fase 4B: sessão completa de UMA classe (teste de fumaça): cria o personagem, equipa arma + conjunto, usa Q/W/E/D/R/F,
// mata um inimigo e confere XP (personagem e proficiência), troca a escolha de skill fora de combate e reentra.
// Uma classe por execução (a mochila de teste tem só 20 espaços): CLASSE=warrior|archer|cleric|mage.
// Servidor de teste (por classe, ver run-all.sh): ECON_TEST=1 SLOTS_LEGADO_TEST=0 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 API_RATE_MULT=100
//   + GUERREIRO_2B_TEST=1 | ARQUEIRO_TEST=1 | CLERIGO_TEST=1 | MAGO_TEST=1
// Uso: SERVER=http://localhost:2999 CLASSE=mage node test/sessao-classe.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const CLASSE = process.env.CLASSE ?? "warrior";
const KIT = {
  warrior: ["espada_1m_common", "warrior_helmet_epic", "warrior_armor_rare", "warrior_boots_common"],
  archer: ["arco_longo_common", "archer_helmet_common", "archer_armor_common", "archer_boots_common"],
  cleric: ["maca_common", "cleric_helmet_common", "cleric_armor_common", "cleric_boots_common"],
  mage: ["varinha_common", "mage_helmet_epic", "mage_armor_epic", "mage_boots_epic"],
}[CLASSE];
if (!KIT) throw new Error("CLASSE inválida: " + CLASSE);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  [${CLASSE}] ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Sc" + Math.random().toString(10).slice(2, 8), class: CLASSE }) });
check("cria o personagem", cr.ok, String(cr.status));

async function entrar() {
  const room = await new Client(WS).joinOrCreate("zone6", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  const S = { room, inv: null, swing: [], denied: [], prof: null, xpMsgs: [], notice: [] };
  room.onMessage("inv", (m) => (S.inv = m));
  room.onMessage("swing", (m) => S.swing.push(m));
  room.onMessage("act_denied", (m) => S.denied.push(m.a));
  room.onMessage("proficiencia", (m) => (S.prof = m));
  room.onMessage("notice", (m) => S.notice.push(String(m.text)));
  room.onMessage("xp", (m) => S.xpMsgs.push(m.amount));
  room.onMessage("*", () => {});
  room.send("inv_sync", {});
  await until(() => S.inv, 5000);
  S.me = () => room.state.players.get(room.sessionId);
  S.vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); if (i < 0) return false; room.send("inv_equip", { slot: i }); return until(() => Object.values(S.inv.equip).includes(id), 4000); };
  S.esc = () => JSON.parse(S.me().slotEsc || "{}");
  S.profXp = async () => { S.prof = null; room.send("proficiencia_sync", {}); await until(() => S.prof, 3000); return (S.prof?.itens ?? []).reduce((a, i) => a + i.xp, 0); };
  return S;
}

let S = await entrar();
for (const id of KIT) check(`equipa ${id}`, await S.vestir(id));

console.log(`\n== ${CLASSE}: Q, W, E, D, R e F`);
for (const slot of ["q", "w", "e", "d", "r", "f"]) {
  let ok = false;
  for (let t = 0; t < 3 && !ok; t++) { // sem o recurso a ação é recusada: espera e tenta de novo
    await until(() => S.me().mana >= Math.min(S.me().maxMana, 50), 20000, 100);
    const antes = S.swing.filter((s) => s.id === S.room.sessionId && s.s === slot).length;
    S.room.send("act", { a: slot, ax: 125, ay: 235 });
    await sleep(500);
    ok = S.swing.filter((s) => s.id === S.room.sessionId && s.s === slot).length > antes;
    if (!ok) await sleep(4000);
  }
  check(`o slot ${slot.toUpperCase()} dispara a skill`, ok, JSON.stringify(S.swing.filter((s) => s.s === slot).slice(-1)));
}

console.log(`\n== ${CLASSE}: abate rende XP`);
const xp0 = await S.profXp(), nivelXp0 = S.me().xp + S.me().level * 1e6;
const matar = async (id) => {
  const e = S.room.state.enemies.get(id);
  if (!e || e.st === "dead") return true;
  S.room.send("move_to", { x: e.x - 0.9, y: e.y + 0.1 });
  await until(() => Math.hypot(S.me().x - e.x, S.me().y - e.y) < 1.6, 9000);
  const t0 = Date.now();
  while (e.st !== "dead" && Date.now() - t0 < 50000 && !S.me().dead) { S.room.send("act", { a: "attack", ax: e.x, ay: e.y }); await sleep(500); }
  return e.st === "dead";
};
check("o inimigo morreu", await matar("e1"));
for (const id of ["e2", "e3", "e4", "e5"]) await matar(id); // os outros esqueletos também atacam: sem eles o personagem sai de combate
await sleep(500);
const xp1 = await S.profXp();
check("a proficiência da arma ganhou XP", xp1 > xp0, `${xp0} -> ${xp1}`);
check("o personagem recebeu XP do abate", S.xpMsgs.length > 0 || S.me().xp + S.me().level * 1e6 > nivelXp0, JSON.stringify(S.xpMsgs));

console.log(`\n== ${CLASSE}: troca de escolha fora de combate e relogin`);
await sleep(9000); // SLOT_TROCA_FORA_COMBATE_S = 8
const escolher = async (slot, i) => { for (let t = 0; t < 25; t++) { S.room.send("slot_escolha", { slot, i }); if (await until(() => S.esc()[slot] === i, 2000)) return true; } return false; }; // recusada enquanto em combate: tenta até o servidor liberar (8 s)
check("a escolha do Elmo muda fora de combate", await escolher("d", 1), JSON.stringify(S.esc()) + " " + S.notice.slice(-2));
check("a escolha das Botas muda fora de combate", await escolher("f", 2), JSON.stringify(S.esc()));
await sleep(800);
await Promise.race([S.room.leave(true), sleep(2000)]);
await sleep(1500);
S = await entrar();
check("a escolha volta no relogin", JSON.stringify(S.esc()) === '{"d":1,"f":2}', JSON.stringify(S.esc()));
check("o XP de proficiência volta no relogin", (await S.profXp()) === xp1, String(xp1));
check("o equipamento volta no relogin", KIT.every((id) => Object.values(S.inv.equip).includes(id)), JSON.stringify(S.inv.equip));

console.log(`\n${results.filter(Boolean).length}/${results.length} verificações passaram`);
await Promise.race([S.room.leave(true), sleep(1500)]);
process.exit(results.every(Boolean) ? 0 : 1);
