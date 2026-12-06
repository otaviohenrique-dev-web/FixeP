// Morte e renascer: o corpo fica no lugar onde caiu (NADA de aparecer no ponto de nascimento da zona), o servidor manda direto para
// a cidade (checkpoint), o personagem chega inteiro no ponto de chegada da cidade; e o chefe reseta a vida quando ninguém sobra lutando.
// Uso: SERVER=http://localhost:2999 node test/morte.mjs   (servidor de teste sem carregar o .env)
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// sair da sala logo depois da travessia: o servidor pode já ter fechado a conexão e o leave() nunca resolveria
const sairDaSala = (r, ...a) => Promise.race([r.leave(...a), new Promise((ok) => setTimeout(ok, 2000))]);
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const until = async (fn, ms) => { for (let t = 0; t < ms; t += 100) { if (fn()) return true; await sleep(100); } return false; };
// Orla (zona 6): ponto a 2 tiles do esqueleto mais próximo do spawn (120, 235), do lado do spawn; a caminhada é em pernas (sem desvio de obstáculo)
const alvoOrla = (r) => {
  const sp = { x: 120, y: 235 };
  const e = [...r.state.enemies.values()].filter((q) => q.kind === "skeleton").sort((a, b) => Math.hypot(a.x - sp.x, a.y - sp.y) - Math.hypot(b.x - sp.x, b.y - sp.y))[0];
  const d = Math.hypot(e.x - sp.x, e.y - sp.y);
  return [e.x + ((sp.x - e.x) * 2) / d, e.y + ((sp.y - e.y) * 2) / d];
};
const andarOrla = async (P, pontos) => { for (const [x, y] of pontos) { P.r.send("move_to", { x, y }); await until(() => Math.hypot(P.me().x - x, P.me().y - y) < 1.2, 12000); } };

async function account(tag, cls = "warrior") {
  const { token } = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
  const name = tag + Math.random().toString(10).slice(2, 7);
  const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name, class: cls }) });
  if (!cr.ok) throw new Error("criar personagem " + cr.status);
  return { token, name };
}
async function enter(acc, room) {
  const r = await new Client(WS).joinOrCreate(room, { token: acc.token });
  await new Promise((ok) => (r.state?.players ? ok() : r.onStateChange.once(ok)));
  const ev = { travel: [], died: 0 };
  r.onMessage("travel", (m) => ev.travel.push(m));
  r.onMessage("died", (m) => { if (m.k === "p") ev.died++; });
  r.onMessage("*", () => {});
  return { r, ev, me: () => r.state.players.get(r.sessionId), boss: () => r.state.enemies.get("boss") };
}

// ---- 1) cair para um inimigo numa zona de combate: o corpo fica no lugar e o personagem se levanta ali mesmo (sem ir à cidade)
const acc = await account("Mt");
let Z = await enter(acc, "zone4");
Z.r.send("move_to", { x: 24, y: 0 });
await until(() => Math.hypot(Z.me().x - 24, Z.me().y - 0) < 0.5, 20000);
// o portal norte leva à Orla ao ser pisado
await until(() => Z.ev.travel.length > 0, 5000);
await sairDaSala(Z.r, true);
await sleep(400);
Z = await enter(acc, "zone6");
const spawn = { x: 120, y: 235 }; // ponto de nascimento da Orla (zona 6)
const [ax, ay] = alvoOrla(Z.r); await andarOrla(Z, [[120, 215], [ax, ay]]); // junto do grupo de esqueletos da Orla
check("morre numa zona de combate", await until(() => Z.me()?.dead, 90_000), `hp ${Z.me()?.hp}`);
const body = { x: Z.me().x, y: Z.me().y };
const t0 = Date.now(); let viuBarra = false;
while (Date.now() - t0 < 20_000 && Z.me()?.dead) { if (Z.me().rise >= 0) viuBarra = true; await sleep(100); }
check("queda no PvE: não há viagem à cidade, o personagem se levanta no lugar", !Z.ev.travel.length && !Z.me().dead && Math.hypot(Z.me().x - body.x, Z.me().y - body.y) < 1.5, `travel ${Z.ev.travel.length}`);
check("a barra de recuperação (rise) foi sincronizada enquanto caído", viuBarra);
check("levanta com parte da vida", Z.me().hp > 0 && Z.me().hp < Z.me().maxHp, `hp ${Z.me().hp}/${Z.me().maxHp}`);
await sairDaSala(Z.r, true);

// ---- 2) o chefe reseta a vida quando ninguém sobra vivo lutando (depois de uma carência de poucos segundos)
console.log("\n== Chefe: reset sem ninguém lutando ==");
{
  const toOrla = async (a) => {
    const H = await enter(a, "zone4");
    H.r.send("move_to", { x: 24, y: 0 });
    await until(() => Math.hypot(H.me().x - 24, H.me().y - 0) < 0.5, 20000);
    // o portal norte leva à Orla ao ser pisado
    await until(() => H.ev.travel.length > 0, 5000);
    await sairDaSala(H.r, true);
    await sleep(400);
    return enter(a, "zone6");
  };
  const go = async (P, via) => { for (const [x, y] of via) { P.r.send("move_to", { x, y }); await until(() => Math.hypot(P.me().x - x, P.me().y - y) < 0.8 || P.me().dead, 12_000); } };
  const obs = await toOrla(await account("Ob")); // observador: fica longe do chefe e dos esqueletos
  await go(obs, [[120, 215]]);
  const fighter = await toOrla(await account("Ft", "archer")); // de longe: o chefe mata um guerreiro nível 1 de uma pancada antes de ser ferido
  await go(fighter, [[120, 215], [170, 170], [185, 64]]); // para a ~8,5 tiles do chefe da Orla (188, 56), dentro do alcance da flecha (9) // contorna esqueletos e o portal de volta; para a ~8,5 tiles do chefe (33, 7), dentro do alcance da flecha (9)
  let wounded = false;
  for (let t = 0; t < 25_000 && !wounded; t += 300) {
    const bs = fighter.boss();
    if (bs) fighter.r.send("act", { a: "attack", ax: bs.x, ay: bs.y });
    await sleep(300);
    const ob = obs.boss();
    wounded = !!ob && ob.hp < ob.maxHp;
  }
  check("o chefe da Orla foi ferido", wounded, `${obs.boss()?.hp}/${obs.boss()?.maxHp}`);
  const tLeft = Date.now();
  await fighter.r.leave(true); // o único que lutava sai do jogo: ninguém sobra
  const reset = await until(() => obs.boss().hp === obs.boss().maxHp, 7000);
  const dt = (Date.now() - tLeft) / 1000;
  // sem o reset a regeneração só começaria 8 s depois do último golpe e levaria ~30 s para encher
  check("sem ninguém lutando, o chefe volta à vida cheia logo (carência de 3 s, bem antes da regeneração)", reset && dt < 7, `${dt.toFixed(1)} s`);
  await obs.r.leave(true);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} verificações passaram`);
process.exit(failed ? 1 : 0);
