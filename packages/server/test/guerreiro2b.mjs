// Skills do GUERREIRO (Fase 2B) ponta a ponta: cada slot dispara a skill nova, o servidor aplica os efeitos
// (lentidão, golpe duplo com crítico, buffs, custo de vida, velocidade de movimento) e valida tudo.
// Servidor de teste: SLOTS_LEGADO_TEST=0 ECON_TEST=1 VARIACAO_TEST_LEVEL=40 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:3187 node test/guerreiro2b.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:3187";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "G2" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);

const room = await new Client(WS).joinOrCreate("zone6", { token });
await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
const S = { inv: null, swing: [], denied: [], notice: [], hits: [], buffs: [] };
room.onMessage("inv", (m) => (S.inv = m));
room.onMessage("swing", (m) => S.swing.push(m));
room.onMessage("act_denied", (m) => S.denied.push(m.a));
room.onMessage("notice", (m) => S.notice.push(String(m.text)));
room.onMessage("hit", (m) => S.hits.push(m));
room.onMessage("buffs", (m) => (S.buffs = m.list ?? []));
room.onMessage("*", () => {});
room.send("inv_sync", {});
await until(() => S.inv, 5000);
const me = () => room.state.players.get(room.sessionId);
const act = (a, ax = 125, ay = 235) => room.send("act", { a, ax, ay });
// O E tem recarga por SLOT (Fase 4B): trocar de arma não devolve a ultimate. Insiste até a recarga do E (de qualquer arma) acabar, sem depender do valor da recarga (balanceamento muda).
const eQuandoPronto = async (skill, x, y) => { for (let t = 0; t < 45 && usos(skill) < 1; t++) { act("e", x, y); await sleep(1500); } };
const vestir = async (id) => { const i = S.inv.inv.findIndex((x) => x?.id === id); room.send("inv_equip", { slot: i }); return until(() => Object.values(S.inv.equip).includes(id), 4000); };
const usos = (k) => S.swing.filter((s) => s.id === room.sessionId && s.a === k).length;
const temBuff = (id) => S.buffs.some((b) => b.id === id);
const esperaFuria = (n) => until(() => me().mana >= n, 30000, 100);
const arrive = (x, y, ms = 6000) => { room.send("move_to", { x, y }); return until(() => Math.hypot(me().x - x, me().y - y) < 0.35, ms); };
const colar = (x) => until(() => { room.send("move_to", { x: x.x, y: x.y }); return Math.hypot(x.x - me().x, x.y - me().y) < 1.5; }, 5000, 100); // chega colado ao inimigo (ele anda)
const escolhe = async (slot, i) => { for (let t = 0; t < 14; t++) { room.send("slot_escolha", { slot, i }); if (await until(() => (JSON.parse(me().slotEsc || "{}")[slot] ?? 0) === i, 2500)) return true; } return false; }; // tenta de novo: a troca só vale fora de combate

console.log("== Equipa tudo");
check("equipa elmo, peitoral, botas e a Espada de Uma Mão", (await vestir("warrior_helmet_epic")) && (await vestir("warrior_armor_rare")) && (await vestir("warrior_boots_common")) && (await vestir("espada_1m_common")));
console.log("\n== F: Pisão Repulsor, Passada Veloz (+40% de movimento) e Salto Sísmico");
await esperaFuria(30);
{
  const x0 = me().x, y0 = me().y;
  act("f", x0 + 4, y0); await sleep(900);
  const d = Math.hypot(me().x - x0, me().y - y0);
  check("F (1ª opção) = Salto Sísmico: o personagem salta ~4 tiles na direção da mira", usos("w_salto") === 1 && d > 2.5, `${d.toFixed(2)} tiles; negados=${JSON.stringify(S.denied)}`);
}
await sleep(8500);
await escolhe("f", 1);
await esperaFuria(20);
// velocidade: distância percorrida em 0,8 s sem e com a Passada (andando em linha reta, longe do inimigo)
let dir = -1;
const medir = async () => { const x0 = me().x, y0 = me().y; room.send("move_to", { x: x0 + dir * 9, y: y0 }); await sleep(800); const d = Math.hypot(me().x - x0, me().y - y0); room.send("move_to", { x: me().x, y: me().y }); await sleep(200); return d; };
await arrive(125, 235, 6000);
let base = await medir();
if (base < 0.5) { dir = 1; base = await medir(); } // parede desse lado: mede para o outro
dir = -dir; await sleep(300); // a medida com a Passada vai para o lado oposto (sem andar de volta)
act("f"); await sleep(150);
const rapido = await medir();
check("F = Passada Veloz: buff ativo e anda ~40% mais rápido", usos("w_passada") === 1 && rapido > base * 1.25, `sem ${base.toFixed(2)} / com ${rapido.toFixed(2)} tiles em 0,8 s`);
await sleep(4500);
check("o buff da Passada termina (a velocidade volta ao normal)", !temBuff("speed"), JSON.stringify(S.buffs));
await escolhe("f", 2);

const e = room.state.enemies.get("e1");
check("chega perto do esqueleto", await arrive(e.x - 0.9, e.y + 0.1));

console.log("\n== E: Golpe Cruzado (Espada de Uma Mão): dois golpes, o 2º crítico garantido");
await esperaFuria(65);
await colar(e);
S.hits.length = 0;
act("e", e.x, e.y); await sleep(900);
const meus = S.hits.filter((h) => h.k === "e" && h.id === "e1" && h.by === room.sessionId);
check("o swing leva a skill nova no slot E", usos("w_cruzado") === 1, JSON.stringify(S.swing.map((s) => [s.a, s.s])) + " avisos=" + JSON.stringify(S.notice.slice(-3)) + " mana=" + me().mana);
check("o Golpe Cruzado acerta; se o inimigo sobrevive ao 1º golpe, o 2º vem e é crítico (esqueleto de 96 de vida costuma morrer no 1º)", meus.length >= 1 && (meus.length === 1 ? e.st === "dead" : meus[1].crit === true), `e.st=${e.st} hp=${e.hp} dist=${Math.hypot(e.x - me().x, e.y - me().y).toFixed(1)} todos=${JSON.stringify(S.hits.map((h) => [h.k, h.id, h.dmg, h.crit]))} `+ JSON.stringify(meus.map((h) => [h.dmg, h.crit])));

console.log("\n== E: Redemoinho de Lâminas (Espada Larga) e Sentença Rúnica (Lâmina Rúnica)");
await vestir("espada_larga_common");
await arrive(e.x - 0.9, e.y + 0.1, 3000);
await esperaFuria(70);
await eQuandoPronto("w_redemoinho", e.x, e.y); await sleep(400);
check("E com a Espada Larga dispara o Redemoinho e deixa o inimigo lento", usos("w_redemoinho") === 1 && (e.slowed || e.st === "dead"), `slowed=${e.slowed}`);
await vestir("lamina_runica_common");
await esperaFuria(75);
const e2 = room.state.enemies.get("e1");
await eQuandoPronto("w_sentenca", e2.x, e2.y); await sleep(1700);
check("E com a Lâmina Rúnica dispara a Sentença e quebra a armadura (shredded)", usos("w_sentenca") === 1 && (e2.shredded || e2.st === "dead"), `shredded=${e2.shredded}`);

console.log("\n== D: Brado de Guerra / Olhar Aterrador / Foco de Batalha");
await esperaFuria(25);
act("d", e.x, e.y); await sleep(400);
check("D (1ª opção) = Brado de Guerra: buff de dano (ember) ativo", usos("w_brado") === 1 && temBuff("ember"), JSON.stringify(S.buffs));
await sleep(8500); // sai de combate para poder trocar
check("escolhe Olhar Aterrador", await escolhe("d", 2));
await esperaFuria(30);
act("d", e.x, e.y); await sleep(400);
check("D = Olhar Aterrador", usos("w_olhar") === 1);
check("escolhe Foco de Batalha", await escolhe("d", 1));
await esperaFuria(25);
act("d", e.x, e.y); await sleep(400);
check("D = Foco de Batalha: buff de velocidade de ataque (haste)", usos("w_foco") === 1 && temBuff("haste"), JSON.stringify(S.buffs));

console.log("\n== R: Escudo de Aço e Fúria Sanguinária (custa vida)");
await escolhe("r", 2);
await esperaFuria(35);
act("r"); await sleep(400);
check("R = Escudo de Aço (2ª opção): provoca", usos("skill3") === 1 && temBuff("provoke"), JSON.stringify(S.buffs));
await escolhe("r", 1);
await esperaFuria(20);
const hp0 = me().hp, max = me().maxHp;
act("r"); await sleep(400);
check("R = Fúria Sanguinária: buff de dano ativo e gastou ~15% da vida máxima (sem matar)", usos("w_furia") === 1 && temBuff("fury") && hp0 - me().hp >= Math.floor(max * 0.10) && me().hp > 0, `hp ${hp0}->${me().hp} de ${max}`);

await esperaFuria(20);
await colar(e);
act("f", e.x, e.y); await sleep(400);
check("F = Pisão Repulsor: dispara e empurra (ou mata) o inimigo", usos("w_pisao") === 1 && (Math.hypot(e.x - me().x, e.y - me().y) > 2 || e.st === "dead"), `usos=${usos("w_pisao")} esc=${me().slotEsc} swings=${JSON.stringify(S.swing.slice(-3).map((q) => q.a))} slowed=${e.slowed} st=${e.st} dist=${Math.hypot(e.x - me().x, e.y - me().y).toFixed(1)} negados=${JSON.stringify(S.denied)}`);


console.log("\n== Recusas");
const falhasAntes = S.denied.length;
act("w_brado"); act("w_furia"); await sleep(300);
check("mandar a skill nova direto (sem passar pelo slot) é ignorado", S.swing.filter((s) => s.a === "w_brado").length === 1 && S.swing.filter((s) => s.a === "w_furia").length === 1);
check("o servidor nunca deixou a vida a zero com a Fúria", me().hp > 0);

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
room.leave();
process.exit(results.every(Boolean) ? 0 : 1);
