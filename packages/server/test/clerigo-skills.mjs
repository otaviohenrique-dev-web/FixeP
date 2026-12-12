// Skills novas do Clérigo (Fase 2B), ponta a ponta: E da Maça, D/R/F das peças, buffs, deslocamento e anti-trapaça.
// Servidor de teste: CLERIGO_TEST=1 SLOTS_LEGADO_TEST=0 ECON_TEST=1 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2999 node test/clerigo-skills.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Cl" + Math.random().toString(10).slice(2, 8), class: "cleric" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);

const room = await new Client(WS).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const S = { inv: null, swing: [], denied: [], buffs: [] };
room.onMessage("inv", (m) => (S.inv = m));
room.onMessage("swing", (m) => S.swing.push(m));
room.onMessage("act_denied", (m) => S.denied.push(m.a));
room.onMessage("buffs", (m) => (S.buffs = (m.list ?? []).map((b) => b.id)));
room.onMessage("*", () => {});
room.send("inv_sync", {});
await until(() => S.inv, 5000);
const me = () => room.state.players.get(room.sessionId);
const act = (a, ax = me().x + 5, ay = me().y) => room.send("act", { a, ax, ay });
const vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); room.send("inv_equip", { slot: i }); return until(() => Object.values(S.inv.equip).includes(id), 4000); };
const esc = () => JSON.parse(me().slotEsc || "{}");
const escolher = async (slot, i) => { room.send("slot_escolha", { slot, i }); return until(() => (esc()[slot] ?? 0) === i, 2500); };
const usou = (k) => S.swing.some((s) => s.id === room.sessionId && s.a === k);
const usar = async (slot, key, ax, ay) => { S.denied.length = 0; act(slot, ax, ay); await sleep(350); return usou(key) && !S.denied.includes(slot); };

check("equipa a Maça e as 3 peças do conjunto", (await vestir("maca_common")) && (await vestir("cleric_helmet_common")) && (await vestir("cleric_armor_common")) && (await vestir("cleric_boots_common")));
check("E da Maça dispara o Martelo Sagrado", await usar("e", "cl_martelo"));

console.log("\n== Elmo (D)");
check("D padrão: Bênção; o aliado (o próprio Clérigo) ganha a Guarda", (await usar("d", "cl_bencao")) && (await until(() => S.buffs.includes("guard"), 2500)), S.buffs.join());
check("escolhe Prece de Mana", await escolher("d", 1));
const mana0 = me().mana;
check("Prece de Mana: usou e devolveu mais mana do que custa", (await usar("d", "cl_prece_mana")) && me().mana >= mana0 + 15, `${mana0} -> ${me().mana}`);
check("escolhe Aura de Coragem", await escolher("d", 2));
check("Aura de Coragem: dispara e dá a Brasa (+dano)", (await usar("d", "cl_coragem")) && (await until(() => S.buffs.includes("ember"), 2500)), S.buffs.join());

console.log("\n== Peitoral (R)");
check("R padrão: Cura de Emergência", await usar("r", "pc_emergencia"));
check("escolhe Escudo da Fé e dispara (barreira no alvo)", (await escolher("r", 2)) && (await usar("r", "cl_escudo_fe")));
check("escolhe Purificar e dispara", (await escolher("r", 1)) && (await usar("r", "cl_purificar")));

console.log("\n== Botas (F)");
const x0 = me().x, y0 = me().y;
check("F padrão: Passo Sagrado avança (sem aliado, na direção da mira)", (await usar("f", "cl_passo", x0 + 8, y0)) && (await sleep(500), Math.hypot(me().x - x0, me().y - y0) > 3), `${Math.hypot(me().x - x0, me().y - y0).toFixed(2)} tiles`);
check("escolhe Pés Alados: buff de velocidade", (await escolher("f", 1)) && (await usar("f", "cl_pes_alados")) && (await until(() => S.buffs.includes("speed"), 2500)), S.buffs.join());
check("escolhe Âncora Santa: buff de imunidade", (await escolher("f", 2)) && (await usar("f", "cl_ancora")) && (await until(() => S.buffs.includes("anchor"), 2500)), S.buffs.join());

console.log("\n== Anti-trapaça");
S.swing.length = 0; S.denied.length = 0;
act("cl_martelo"); act("cl_bencao"); await sleep(300);
check("mandar a chave da skill nova direto não vale (só slots)", S.swing.length === 0);

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
room.leave();
process.exit(results.every(Boolean) ? 0 : 1);
