// Cura de Emergência (padrão de TODO peitoral), ponta a ponta no servidor: canalizada, cura em pulsos, anda bem devagar,
// e a cura acaba quando a canalização acaba (outra ação interrompe). Mandar a skill direto (sem o slot) é ignorado.
// Servidor de teste: MAGO_TEST=1 SLOTS_LEGADO_TEST=0 ECON_TEST=1 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 SEM_INIMIGOS_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2998 node test/cura-emergencia.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2998";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Ce" + Math.random().toString(10).slice(2, 8), class: "mage" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);
const room = await new Client(WS).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const S = { inv: null, swing: [], heal: [], buffs: [], denied: [] };
room.onMessage("inv", (m) => (S.inv = m));
room.onMessage("swing", (m) => S.swing.push(m));
room.onMessage("heal", (m) => S.heal.push(m));
room.onMessage("buffs", (m) => (S.buffs = m.list ?? []));
room.onMessage("act_denied", (m) => S.denied.push(m.a));
room.onMessage("*", () => {});
room.send("inv_sync", {});
await until(() => S.inv, 5000);
const me = () => room.state.players.get(room.sessionId);
const act = (a, ax, ay) => room.send("act", { a, ax: ax ?? me().x + 5, ay: ay ?? me().y });
const usos = (k) => S.swing.filter((s) => s.id === room.sessionId && s.a === k).length;
const curas = () => S.heal.filter((h) => h.id === room.sessionId).length;
const temBuff = (id) => S.buffs.some((b) => b.id === id);
const vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); room.send("inv_equip", { slot: i }); return until(() => Object.values(S.inv.equip).includes(id), 4000); };
let dir = 1;
const medir = async () => { const x0 = me().x, y0 = me().y; room.send("move_to", { x: x0 + dir * 9, y: y0 }); await sleep(800); const d = Math.hypot(me().x - x0, me().y - y0); room.send("move_to", { x: me().x, y: me().y }); await sleep(200); dir = -dir; return d; };

console.log("== Slot R vazio sem peitoral");
act("r"); await sleep(300);
check("sem peitoral o R é recusado (slot vazio)", S.denied.includes("r") && usos("pc_emergencia") === 0);

console.log("\n== Peitoral equipado: R = Cura de Emergência (1ª opção, padrão)");
check("veste o peitoral do conjunto", await vestir("mage_armor_epic"));
act("pc_emergencia"); await sleep(300);
check("mandar pc_emergencia direto (sem o slot) é ignorado", usos("pc_emergencia") === 0);
let base = await medir();
if (base < 0.5) base = await medir(); // parede de um lado: mede para o outro
const mana0 = me().mana;
act("r"); await sleep(150);
check("R dispara a Cura de Emergência e gasta Mana", usos("pc_emergencia") === 1 && me().mana < mana0, `mana ${mana0}->${me().mana}`);
check("buff de canalização visível para o dono", await until(() => temBuff("canal"), 1500), JSON.stringify(S.buffs));
check("cura em pulsos enquanto canaliza", await until(() => curas() >= 2, 1600), `pulsos=${curas()}`);
const lento = await medir();
check("anda durante a canalização, mas MUITO devagar (< 50% do normal)", lento > 0.05 && lento < base * 0.5, `normal ${base.toFixed(2)} / canalizando ${lento.toFixed(2)} tiles em 0,8 s`);
check("mover-se NÃO interrompe a canalização", temBuff("canal"));

console.log("\n== Interrupção: outra ação encerra a canalização e a cura");
act("attack"); await sleep(200);
const n0 = curas();
await sleep(1300);
check("depois de atacar, nenhum pulso de cura a mais", curas() === n0, `${n0} -> ${curas()}`);
check("o buff de canalização sumiu", !temBuff("canal"), JSON.stringify(S.buffs));
const depois = await medir();
check("a velocidade volta ao normal", depois > base * 0.8, `${depois.toFixed(2)} vs ${base.toFixed(2)}`);
act("r"); await sleep(300);
check("recarga: R logo em seguida é recusado", S.denied.filter((a) => a === "r").length >= 2 && usos("pc_emergencia") === 1);

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
room.leave();
process.exit(results.every(Boolean) ? 0 : 1);
