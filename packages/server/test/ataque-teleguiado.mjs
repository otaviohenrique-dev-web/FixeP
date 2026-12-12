// Auto-ataque que NUNCA ERRA (anti-trapaça + comportamento): projétil teleguiado (Arqueiro) acerta alvo em movimento mesmo com a mira do cliente errada;
// golpe corpo a corpo (Guerreiro) acerta sempre o alvo selecionado no alcance (sem cone); intenção sem alvo continua ignorada; alvo morto/inválido não causa dano.
// Servidor de teste: ATAQUE_SEM_ALVO_TEST=0 TEST_START_ZONE=6 ESQUELETOS_PERTO_TEST=1 DANO_FIXO_TEST=1 API_RATE_MULT=100
// Uso: SERVER=http://localhost:2999 node test/ataque-teleguiado.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms = 5000, step = 30) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

async function entrar(classe) {
  const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
  const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Tg" + Math.random().toString(10).slice(2, 8), class: classe }) });
  if (!cr.ok) throw new Error(`criar personagem: ${cr.status}`);
  const room = await new Client(WS).joinOrCreate("zone6", { token });
  await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
  const ev = { proj: [], end: [], hit: [], swing: [] };
  room.onMessage("proj", (m) => ev.proj.push(m));
  room.onMessage("projend", (m) => ev.end.push(m));
  room.onMessage("hit", (m) => { if (m.by === room.sessionId) ev.hit.push(m); });
  room.onMessage("swing", (m) => { if (m.id === room.sessionId) ev.swing.push(m); });
  room.onMessage("*", () => {});
  const me = () => room.state.players.get(room.sessionId);
  const maisPerto = () => { let a = null, id = ""; room.state.enemies.forEach((e, i) => { if (e.st !== "dead" && (!a || dist(e, me()) < dist(a, me()))) { a = e; id = i; } }); return [a, id]; };
  return { room, ev, me, maisPerto };
}

// ---------------------------------------------------------------- Arqueiro: flecha teleguiada
console.log("== Arqueiro: a flecha persegue e acerta o alvo em movimento");
{
  const { room, ev, me, maisPerto } = await entrar("archer");
  const [alvo, id] = maisPerto();
  if (!alvo) throw new Error("sem inimigos na zona de teste");
  const ini = { x: alvo.x, y: alvo.y };
  const hp0 = alvo.hp;
  // mira do cliente PROPOSITALMENTE errada (para o lado oposto): o servidor ignora e usa o alvo
  room.send("act", { a: "attack", ax: me().x - 40, ay: me().y - 40, t: "e:" + id });
  check("o projétil sai e vem marcado como teleguiado (t = alvo)", await until(() => ev.proj.length === 1), JSON.stringify(ev.proj[0] ?? {}));
  check("o evento do projétil carrega o alvo selecionado", ev.proj[0]?.t === "e:" + id);
  check("velocidade do projétil teleguiado não é lenta (>= 16)", (ev.proj[0]?.speed ?? 0) >= 16);
  check("o projétil termina com ACERTO (hit)", await until(() => ev.end.length === 1, 6000) && ev.end[0].hit === true);
  check("o servidor aplicou dano ao alvo selecionado", await until(() => ev.hit.some((h) => h.id === id && h.dmg > 0), 3000) || alvo.hp < hp0 || alvo.st === "dead", `hp ${hp0} -> ${alvo.hp}`);
  const moveu = dist(alvo, ini);
  console.log(`   (o alvo se moveu ${moveu.toFixed(1)} tiles durante o voo)`);
  // alvo inválido: não gera projétil nem dano
  const n0 = ev.proj.length;
  room.send("act", { a: "attack", ax: alvo.x, ay: alvo.y });
  room.send("act", { a: "attack", ax: alvo.x, ay: alvo.y, t: "e:naoexiste" });
  await sleep(600);
  check("sem alvo / alvo inexistente: nenhum projétil novo", ev.proj.length === n0);
  check("o jogador seguiu vivo", !me().dead, `hp ${me().hp}`);
  room.leave();
}

// ---------------------------------------------------------------- Guerreiro: golpe sempre acerta
console.log("\n== Guerreiro: o golpe sempre acerta o alvo selecionado no alcance (sem cone)");
{
  const { room, ev, me, maisPerto } = await entrar("warrior");
  let [alvo, id] = maisPerto();
  if (!alvo) throw new Error("sem inimigos na zona de teste");
  room.send("move_to", { x: alvo.x - 1.2, y: alvo.y });
  await until(() => dist(me(), alvo) < 2.6, 20000);
  let acertos = 0, tent = 0;
  for (let i = 0; i < 4 && alvo.st !== "dead"; i++) {
    const h0 = ev.hit.length, s0 = ev.swing.length;
    // mira errada de propósito (para trás): sem checagem de ângulo, o golpe ainda acerta
    room.send("act", { a: "attack", ax: me().x - 30, ay: me().y - 30, t: "e:" + id });
    await until(() => ev.swing.length > s0, 1500);
    tent++;
    await sleep(250);
    if (ev.hit.slice(h0).some((h) => h.id === id && h.dmg > 0)) acertos++;
    await sleep(500);
  }
  check("todos os golpes no alcance acertaram o alvo", tent > 0 && acertos === tent, `${acertos}/${tent}`);
  room.leave();
}

const falhas = results.filter((r) => !r).length;
console.log(`\n${results.length - falhas}/${results.length} passaram`);
process.exit(falhas ? 1 : 0);
