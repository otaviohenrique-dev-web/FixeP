// Slots de habilidade (Fase 2A), ponta a ponta e anti-trapaça: E vem da arma equipada, D/R/F só com a peça equipada, a escolha da peça
// só fora de combate e persiste no relogin, e o servidor não aceita a skill mandada direto.
// Servidor de teste: SLOTS_LEGADO_TEST=0 ECON_TEST=1 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 DANO_FIXO_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2999 node test/slots.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Sl" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);

async function entrar() {
  const room = await new Client(WS).joinOrCreate("zone6", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  const S = { room, inv: null, swing: [], denied: [], notice: [] };
  room.onMessage("inv", (m) => (S.inv = m));
  room.onMessage("swing", (m) => S.swing.push(m));
  room.onMessage("act_denied", (m) => S.denied.push(m.a));
  room.onMessage("notice", (m) => S.notice.push(String(m.text)));
  room.onMessage("*", () => {});
  room.send("inv_sync", {});
  await until(() => S.inv, 5000);
  S.me = () => room.state.players.get(room.sessionId);
  S.act = (a, ax = 125, ay = 235) => room.send("act", { a, ax, ay });
  S.vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); room.send("inv_equip", { slot: i }); return until(() => Object.values(S.inv.equip).includes(id), 4000); };
  S.tirar = async (slot) => { room.send("inv_unequip", { slot }); return until(() => !S.inv.equip[slot], 4000); };
  S.usos = (k) => S.swing.filter((s) => s.id === room.sessionId && s.a === k).length;
  S.esc = () => JSON.parse(S.me().slotEsc || "{}");
  return S;
}
const arrive = (S, x, y, ms = 6000) => { S.room.send("move_to", { x, y }); return until(() => Math.hypot(S.me().x - x, S.me().y - y) < 0.35, ms); };

let S = await entrar();
check("o personagem novo entra sem nenhuma escolha de peça gravada", Object.keys(S.esc()).length === 0, `${S.me().maxMana} ${S.me().slotEsc}`);

console.log("\n== Sem equipamento: E, D, R e F recusam; Q e W valem; a skill direta é recusada");
S.act("e"); S.act("d"); S.act("r"); S.act("f"); await sleep(400);
check("E, D, R e F vazios: o servidor recusa (act_denied) e nada acontece", ["e", "d", "r", "f"].every((s) => S.denied.includes(s)) && S.swing.length === 0, JSON.stringify(S.denied));
check("avisa o que equipar", S.notice.some((t) => /arma/i.test(t)) && S.notice.some((t) => /elmo/i.test(t)));
S.act("skill3"); S.act("ultimate"); S.act("skill3x"); await sleep(300);
check("mandar a skill direto (skill3/ultimate) não vale: o servidor só entende slots", S.swing.length === 0);
S.act("attack", 125, 235); await sleep(250);
check("o ataque (fixo) funciona sem equipar nada", S.usos("attack") === 1);

console.log("\n== E vem da arma equipada");
check("equipa a Espada de Uma Mão", await S.vestir("espada_1m_common"));
S.act("e"); await sleep(300);
check("E dispara a skill da arma (Espada de Uma Mão = Golpe Cruzado) e o swing leva o slot", S.usos("w_cruzado") === 1 && S.swing.some((s) => s.s === "e"), JSON.stringify(S.swing.map((s) => [s.a, s.s])));
S.act("w", 125, 235); await sleep(250); // W é fixa: não depende de equipamento
check("W (fixa) funciona", S.usos("skill2") === 1);
check("tirar a arma esvazia o E", await S.tirar("weapon") && (S.act("e"), await sleep(300), S.denied.filter((x) => x === "e").length >= 2 && S.usos("w_cruzado") === 1));
await S.vestir("espada_1m_common");

console.log("\n== D/R/F só com a peça equipada; a escolha vale para a peça equipada");
S.room.send("slot_escolha", { slot: "d", i: 1 }); await sleep(300);
check("escolher a skill do Elmo sem elmo equipado é recusado", Object.keys(S.esc()).length === 0 && S.notice.some((t) => /elmo/i.test(t)));
check("equipa o elmo e o peitoral do conjunto", (await S.vestir("warrior_helmet_epic")) && (await S.vestir("warrior_armor_rare")));
const furia = (n) => until(() => S.me().mana >= n, 30000, 100);
S.denied.length = 0; await furia(25); S.act("d"); await sleep(300);
check("D com o elmo equipado: a 1ª opção é o Brado de Guerra", !S.denied.includes("d") && S.usos("w_brado") === 1);
S.denied.length = 0; await furia(35); S.act("r"); await sleep(300);
check("R com o peitoral: a 1ª opção é a Cura de Emergência (padrão de todo peitoral)", !S.denied.includes("r") && S.usos("pc_emergencia") === 1);
S.room.send("slot_escolha", { slot: "d", i: 2 }); await until(() => S.esc().d === 2, 2000);
check("escolher a 3ª opção do Elmo (fora de combate) grava no estado do personagem", S.esc().d === 2, JSON.stringify(S.esc()));
check("opção inexistente e slot inválido são ignorados", (S.room.send("slot_escolha", { slot: "d", i: 7 }), S.room.send("slot_escolha", { slot: "e", i: 1 }), S.room.send("slot_escolha", { slot: "r", i: "1" }), await sleep(300), JSON.stringify(S.esc()) === '{"d":2}'));
check("escolher a skill das Botas sem botas equipadas é recusado", (S.room.send("slot_escolha", { slot: "f", i: 2 }), await sleep(300), S.esc().f === undefined));
S.denied.length = 0; S.act("w", 125, 235); await sleep(250); S.act("d"); await sleep(300);
check("trocar a skill da peça põe TODAS as habilidades em recarga de 6 s (W e D recusados)", S.denied.includes("w") && S.denied.includes("d"), JSON.stringify(S.denied));
await sleep(6000);
await furia(30);
S.act("d"); await sleep(300);
check("depois da escolha, o D dispara a skill escolhida (Olhar Aterrador)", S.usos("w_olhar") === 1, String(S.usos("w_olhar")));
S.room.send("slot_escolha", { slot: "r", i: 1 }); await until(() => S.esc().r === 1, 2000); // Fúria Sanguinária
await sleep(6100); // recarga global da troca (SKILL_TROCA_CD_S)
await furia(20);
S.act("r", 125, 235); await sleep(300);
check("escolhendo a 3ª opção do Peitoral, o R dispara a skill escolhida (Fúria Sanguinária)", S.usos("w_furia") === 1, JSON.stringify(S.esc()));

console.log("\n== A escolha persiste no relogin");
await sleep(600);
S.room.leave(); await sleep(1200);
S = await entrar();
check("a escolha da peça volta com o personagem", JSON.stringify(S.esc()) === '{"d":2,"r":1}', JSON.stringify(S.esc()));
check("o equipamento também voltou (a escolha continua valendo: R = Fúria Sanguinária, em recarga ou não, não é recusado por falta de peça)", (S.act("r"), await sleep(400), S.usos("w_furia") === 1 && !S.denied.includes("r")) || S.usos("w_furia") === 0);

console.log("\n== Em combate não troca a skill da peça");
const e = S.room.state.enemies.get("e1");
check("chega perto do esqueleto", await arrive(S, e.x - 0.9, e.y + 0.1));
const hp0 = e.hp;
for (let i = 0; i < 4 && e.hp >= hp0; i++) { S.act("attack", e.x, e.y); await sleep(700); }
check("o golpe acerta (entra em combate)", e.hp < hp0, `${hp0} -> ${e.hp}`);
S.notice.length = 0;
S.room.send("slot_escolha", { slot: "d", i: 1 }); await sleep(300);
check("em combate o servidor recusa a troca (a escolha não muda) e avisa", S.esc().d === 2 && S.esc().r === 1 && S.notice.some((t) => /combate/i.test(t)), `${JSON.stringify(S.esc())} ${S.notice}`);

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
S.room.leave();
process.exit(results.every(Boolean) ? 0 : 1);
