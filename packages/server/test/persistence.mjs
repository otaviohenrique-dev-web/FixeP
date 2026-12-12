// Testes de contas, criação de personagem e persistência (usa o servidor de teste, PGlite em memória).
// Uso: SERVER=http://localhost:2999 node test/persistence.mjs
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const WS = HTTP.replace(/^http/, "ws");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { for (let t = 0; t < ms; t += 100) { if (fn()) return true; await sleep(100); } return false; };
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`);
};
const rnd = () => Math.random().toString(10).slice(2, 8);
const guest = async () => (await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json()).token;
const api = (token, path, body) =>
  fetch(`${HTTP}/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const joinOk = async (token) => {
  try {
    const room = await new Client(WS).joinOrCreate("zone6", { token });
    await new Promise((r) => (room.state?.players ? r() : room.onStateChange.once(r)));
    return room;
  } catch { return null; }
};

console.log("\n== 1. Sem personagem ==");
const tk = await guest();
let r = await api(tk, "/me");
let body = await r.json();
check("conta nova não tem personagem", r.ok && body.characters.length === 0);
check("entrar na sala sem personagem é recusado", (await joinOk(tk)) === null);
check("/me sem token → 401", (await api(null, "/me")).status === 401);
check("/me com token falso → 401", (await api("lixo", "/me")).status === 401);
check("criar personagem sem token → 401", (await api(null, "/character", { name: "Abc" + rnd(), class: "warrior" })).status === 401);

console.log("\n== Excluir personagem ==");
{
  const dono = await guest(), outro = await guest();
  const nome = "Del" + rnd();
  const c = (await (await api(dono, "/character", { name: nome, class: "warrior" })).json()).character;
  check("outra conta não exclui", (await api(outro, "/character/excluir", { id: c.id, nome })).status === 404);
  check("nome errado não exclui", (await api(dono, "/character/excluir", { id: c.id, nome: "x" })).status === 404);
  const sala = await joinOk(dono);
  check("com a conta no jogo não exclui", (await api(dono, "/character/excluir", { id: c.id, nome })).status === 409);
  await sala?.leave();
  await sleep(1500);
  check("dono exclui", (await api(dono, "/character/excluir", { id: c.id, nome })).ok);
  check("a lista fica vazia", (await (await api(dono, "/me")).json()).characters.length === 0);
}

console.log("\n== 2. Validação do nome e da classe ==");
const bad = [
  ["curto demais", { name: "ab", class: "warrior" }],
  ["longo demais", { name: "A".repeat(17), class: "warrior" }],
  ["símbolos (<script>)", { name: "<script>1</script>", class: "warrior" }],
  ["SQL injection", { name: "x'; drop table characters;--", class: "warrior" }],
  ["emoji", { name: "Heroi🔥🔥", class: "warrior" }],
  ["nome reservado", { name: "Admin", class: "warrior" }],
  ["nome reservado disfarçado", { name: "ÁdMin Real", class: "warrior" }],
  ["nome não é texto", { name: 12345, class: "warrior" }],
  ["nome é objeto", { name: { $ne: "" }, class: "warrior" }],
  ["sem nome", { class: "warrior" }],
  ["classe inexistente", { name: "Valido" + rnd(), class: "deus" }],
  ["classe __proto__", { name: "Valido" + rnd(), class: "__proto__" }],
  ["sem classe", { name: "Valido" + rnd() }],
];
for (const [label, payload] of bad) {
  const res = await api(tk, "/character", payload);
  check(`recusa: ${label}`, res.status === 400, `status ${res.status}`);
}
const meAfterBad = await (await api(tk, "/me")).json();
check("nenhuma tentativa inválida criou personagem", meAfterBad.characters.length === 0);

console.log("\n== 3. Criação e unicidade ==");
const base = rnd();
const name = `Zé${base}`;
r = await api(tk, "/character", { name, class: "warrior" });
body = await r.json();
check("criação válida → 201", r.status === 201 && body.character?.name === name && body.character.level === 1 && body.character.xp === 0, JSON.stringify(body.character));
r = await api(tk, "/character", { name: `Outro${rnd()}`, class: "warrior" });
check("segundo personagem na mesma conta → 201 (até 4 por conta)", r.status === 201);
for (let i = 0; i < 2; i++) await api(tk, "/character", { name: `Mais${i}${rnd()}`, class: "archer" });
r = await api(tk, "/character", { name: `Quinto${rnd()}`, class: "warrior" });
check("quinto personagem da conta → 409 (máximo de 4)", r.status === 409);
const tk2 = await guest();
r = await api(tk2, "/character", { name: `ze${base}`, class: "warrior" }); // sem acento e minúsculo
check("nome repetido (ignora maiúsculas e acentos) → 409", r.status === 409);
r = await api(tk2, "/character", { name: `  ${name.toUpperCase()}  `, class: "warrior" });
check("nome repetido com espaços/caixa alta → 409", r.status === 409);
body = await (await api(tk, "/me")).json();
check("/me devolve os 4 personagens da conta", body.characters.length === 4 && body.characters.some((c) => c.name === name));

console.log("\n== 3a. As três classes são jogáveis ==");
for (const cls of ["warrior", "archer", "cleric"]) {
  const t = await guest();
  const res = await api(t, "/character", { name: `Cls${cls.slice(0, 3)}${rnd()}`, class: cls });
  const me2 = await (await api(t, "/me")).json();
  check(`criar personagem da classe ${cls} → 201 e a classe fica salva`, res.status === 201 && me2.characters?.[0]?.class === cls, `status ${res.status}, classe ${me2.characters?.[0]?.class}`);
}

console.log("\n== 3b. Corrida: pedidos simultâneos ==");
{
  const tkR = await guest();
  const outs = await Promise.all(Array.from({ length: 12 }, (_, i) => api(tkR, "/character", { name: `Race${i}${rnd()}`, class: "warrior" })));
  const created = outs.filter((o) => o.status === 201).length;
  check("12 criações simultâneas na mesma conta geram exatamente 4 personagens (o máximo)", created === 4, `${created} criados`);
}

/** o nome não vai no estado da sala: o servidor manda por mensagem o que cada um pode ver */
async function nomeDe(r) {
  let nome;
  r.onMessage("nomes", (m) => { nome = m.nomes.find((n) => n.id === r.sessionId)?.nome ?? nome; });
  r.send("nomes_sync", {});
  for (let i = 0; i < 60 && !nome; i++) await sleep(50);
  return nome;
}

console.log("\n== 4. Entrar no jogo e ganhar XP ==");
let room = await joinOk(tk);
check("conta com personagem entra na sala", room !== null);
if (room) {
  const me = () => room.state.players.get(room.sessionId);
  const meuNome = await nomeDe(room);
  check("o jogador entra com o nome do personagem", meuNome === name, meuNome);
  check("o nível e o XP vêm do banco", me()?.level === 1 && me()?.xp === 0);
  const e1 = room.state.enemies.get("e1");
  room.send("move_to", { x: e1.x - 1.2, y: e1.y });
  await until(() => Math.hypot(me().x - e1.x, me().y - e1.y) < 2.6, 30000); // atacar antes de chegar interrompe a caminhada (o CI é mais lento)
  const t0 = Date.now();
  while (e1.st !== "dead" && Date.now() - t0 < 40000 && !me().dead) {
    room.send("act", { a: Math.random() < 0.5 ? "attack" : "skill1", ax: e1.x, ay: e1.y });
    await sleep(700);
  }
  await sleep(300);
  // o dev mudou a regra (XP): esqueleto nível 1 dá enemyXp(1) = 1 XP (XP_MOB_MULT 0.03 x 20 = 0.6, arredondado); antes 20.
check("matar um esqueleto dá XP no servidor (≥ 1: enemyXp do nível 1)", e1.st === "dead" && me().xp + (me().level - 1) * 70 >= 1, `nível ${me()?.level} xp ${me()?.xp}`);
  const xpNow = me().xp, lvNow = me().level;
  room.leave();
  await sleep(800);
  body = await (await api(tk, "/me")).json();
  const salvo = body.characters.find((c) => c.name === name);
  check("o progresso foi salvo no banco ao sair", salvo?.xp === xpNow && salvo?.level === lvNow, `banco: nível ${salvo?.level} xp ${salvo?.xp}`);
  room = await joinOk(tk);
  check("ao voltar, o jogador retoma o XP salvo", room && room.state.players.get(room.sessionId)?.xp === xpNow, `xp ${room?.state.players.get(room.sessionId)?.xp}`);
  room?.leave();
}

console.log("\n== 5. Escolher o personagem ao entrar ==");
{
  const tkE = await guest();
  await api(tkE, "/character", { name: `Esc${rnd()}`, class: "warrior" });
  const b = await (await api(tkE, "/character", { name: `Esd${rnd()}`, class: "archer" })).json();
  const rb = await new Client(WS).joinOrCreate("zone6", { token: tkE, charId: b.character.id });
  await new Promise((r) => (rb.state?.players ? r() : rb.onStateChange.once(r)));
  const pb = rb.state.players.get(rb.sessionId);
  const nb = await nomeDe(rb);
  check("entra com o personagem escolhido (charId)", pb?.cls === "archer" && nb === b.character.name, `nome ${nb} classe ${pb?.cls}`);
  rb.leave();
  await sleep(800);
  const alheio = await new Client(WS).joinOrCreate("zone6", { token: tkE, charId: "00000000-0000-0000-0000-000000000000" }).then(() => true, () => false);
  check("personagem que não é da conta → recusado", alheio === false);
  const semEscolha = await joinOk(tkE);
  check("sem escolha entra no mais antigo (guerreiro)", semEscolha?.state.players.get(semEscolha.sessionId)?.cls === "warrior");
  semEscolha?.leave();
}

const failed = results.filter((x) => !x.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram`);
process.exit(failed.length ? 1 : 0);
