// Skills do Mago (Fase 2B), ponta a ponta: E da Varinha (Raio em Cadeia), D/R/F pela escolha da peça, Piscar validado no servidor,
// Nova Arcana empurra, custo de mana e a recusa da skill mandada direto.
// Servidor de teste: MAGO_TEST=1 SLOTS_LEGADO_TEST=0 ECON_TEST=1 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 DANO_FIXO_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2998 node test/mago-skills.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2998";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Mg" + Math.random().toString(10).slice(2, 8), class: "mage" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);

const room = await new Client(WS).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const S = { inv: null, swing: [], denied: [], notice: [] };
room.onMessage("inv", (m) => (S.inv = m));
room.onMessage("swing", (m) => S.swing.push(m));
room.onMessage("act_denied", (m) => S.denied.push(m.a));
room.onMessage("notice", (m) => S.notice.push(String(m.text)));
room.onMessage("*", () => {});
room.send("inv_sync", {});
await until(() => S.inv, 5000);
const me = () => room.state.players.get(room.sessionId);
const act = (a, ax, ay) => room.send("act", { a, ax: ax ?? me().x + 5, ay: ay ?? me().y });
const vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); room.send("inv_equip", { slot: i }); return until(() => Object.values(S.inv.equip).includes(id), 4000); };
const usos = (k) => S.swing.filter((s) => s.id === room.sessionId && s.a === k).length;
const escolher = async (slot, i) => { room.send("slot_escolha", { slot, i }); return until(() => (JSON.parse(me().slotEsc || "{}")[slot] ?? 0) === i, 2000); };
const arrive = (x, y, ms = 6000) => { room.send("move_to", { x, y }); return until(() => Math.hypot(me().x - x, me().y - y) < 0.35, ms); };

check("equipa a Varinha e o conjunto Arcano", (await vestir("varinha_common")) && (await vestir("mage_helmet_epic")) && (await vestir("mage_armor_epic")) && (await vestir("mage_boots_epic")));

console.log("\n== Anti-trapaça: a skill nova não vale mandada direto");
act("mg_blink"); act("mg_nova"); await sleep(300);
check("mandar mg_blink / mg_nova direto é ignorado", usos("mg_blink") === 0 && usos("mg_nova") === 0);

console.log("\n== E da Varinha: Raio em Cadeia atinge o inimigo");
const e = room.state.enemies.get("e1");
check("chega perto do esqueleto", await arrive(e.x - 4, e.y + 0.1));
const hp0 = e.hp, mana0 = me().mana;
act("e", e.x, e.y); await sleep(700);
check("E dispara mg_chain, gasta mana e fere o inimigo", usos("mg_chain") === 1 && me().mana < mana0 && e.hp < hp0, `${hp0}->${e.hp} mana ${mana0}->${me().mana}`);

console.log("\n== D, R, F: 1ª opção de cada peça");
await sleep(500);
act("d"); await sleep(300);
check("D = Concentração (sem custo)", usos("mg_focus") === 1);
act("r"); await sleep(300);
check("R = Nova Arcana (empurra o inimigo)", usos("mg_nova") === 1);
await sleep(600);
check("a Nova empurrou/feriu o inimigo", Math.hypot(e.x - me().x, e.y - me().y) > 3.5 || e.hp < hp0, `${Math.hypot(e.x - me().x, e.y - me().y).toFixed(1)}`);

console.log("\n== F: Piscar (teleporte validado, mira para a frente)");
const x0 = me().x, y0 = me().y;
act("f", x0 - 20, y0); await sleep(400);
const salto = Math.hypot(me().x - x0, me().y - y0);
check("Piscar anda no máximo ~5,5 tiles na direção da mira", usos("mg_blink") === 1 && salto > 3 && salto <= 5.8, salto.toFixed(2));
act("f", x0 - 20, y0); await sleep(300);
check("a recarga do Piscar vale (segundo uso recusado)", usos("mg_blink") === 1 && S.denied.includes("f"));

console.log("\n== Escolhas das peças (fora de combate)");
await sleep(9000); // sai do combate
check("escolhe Barreira Arcana (D 2ª), Escudo de Gelo (R 2ª) e Impulso Arcano (F 3ª)", (await escolher("d", 1)) && (await escolher("r", 1)) && (await escolher("f", 2)), me().slotEsc);
await sleep(1500);
act("d"); act("r"); act("f"); await sleep(400);
check("D, R e F disparam as skills escolhidas", usos("mg_barrier") === 1 && usos("mg_ice") === 1 && usos("mg_haste") === 1, JSON.stringify(S.swing.map((s) => s.a)));
await sleep(500);
check("Duplo Arcano (R 3ª) e Rastro Gélido (F 2ª) existem e disparam", (await escolher("r", 2)) && (await escolher("f", 1)) && (act("r"), act("f"), await sleep(400), usos("mg_double") === 1 && usos("mg_trail") === 1));

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
room.leave();
process.exit(results.every(Boolean) ? 0 : 1);
