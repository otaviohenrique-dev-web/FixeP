// Integração: Brasalume -> mapa-mundo -> Orla de Cinzas (240x240, colisão do .tmj, sem inimigos) -> volta.
import fs from "node:fs";
import { Client } from "colyseus.js";

const http = process.env.SERVER ?? "http://localhost:2999";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (test, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (test()) return true; await sleep(50); } return false; };
const assert = (ok, label) => { if (!ok) throw new Error(label); console.log(`PASS  ${label}`); };

const guest = await (await fetch(`${http}/auth/guest`, { method: "POST" })).json();
const created = await fetch(`${http}/api/character`, {
  method: "POST", headers: { Authorization: `Bearer ${guest.token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ name: `Orl${Math.random().toString(10).slice(2, 9)}`, class: "warrior" }),
});
assert(created.ok, "personagem de teste criado");
const client = new Client(http.replace(/^http/, "ws"));
const join = async (name) => {
  const room = await client.joinOrCreate(name, { token: guest.token });
  const ev = { gate: 0, travel: null };
  room.onMessage("*", (type, m) => { if (m && typeof m.zone === "number") ev.travel = m.zone; if (/gate/i.test(String(type))) ev.gate++; });
  await until(() => !!room.state?.players?.get(room.sessionId));
  return { room, ev, me: () => room.state.players.get(room.sessionId) };
};
const town = await join("zone4");
town.room.send("move_to", { x: 24, y: 0 });
assert(await until(() => town.me().y < 0.2, 14000), "chega ao portão de Brasalume");
await sleep(500);
town.room.send("travel", { to: 6 });
assert(await until(() => town.ev.travel === 6, 5000), "o mapa-mundo leva à Orla de Cinzas");
await town.room.leave(true);
await sleep(400);
let orla = await join("zone6");
try {
  assert(orla.room.state.zoneId === 6 && Math.hypot(orla.me().x - 120, orla.me().y - 235) < 0.6, "chega na entrada sul");
  assert(orla.room.state.enemies.size === 0, "sem inimigos");
  orla.room.send("move_to", { x: 120, y: 216 });
  assert(await until(() => orla.me().y < 216.6, 12000), "anda pela estrada principal");
  orla.room.send("move_to", { x: 120, y: 235 });
  assert(await until(() => orla.me().y > 234.4, 12000), "volta à entrada");
  // coleta: sem ferramenta é recusada; o nó fora de alcance também
  const mapa = JSON.parse(fs.readFileSync(new URL("../data/mapas/orla_de_cinzas.tmj", import.meta.url)));
  const nos = mapa.layers.find((l) => l.name === "pontos").objects.filter((o) => o.type === "coleta").map((o) => ({ id: o.id, x: Math.floor(o.x / 46), y: Math.floor(o.y / 46), r: o.properties[0].value }));
  const conta = (r) => nos.filter((n) => n.r === r).length;
  assert(nos.length === 120 && conta("ferro_bruto") === 10 && conta("prata_palida") === 4 && conta("minerio_alma") === 1 && conta("couro_rasgado") === 10, "120 nós; graus altos mais escassos");
  const avisos = [], inicios = [], loot = [], estados = [], profs = [];
  orla.room.onMessage("profissoes", (m) => profs.push(m));
  orla.room.onMessage("loot", (m) => loot.push(m));
  orla.room.onMessage("notice", (m) => avisos.push(String(m.text)));
  orla.room.onMessage("coleta", (m) => { if (m.s === "inicio") inicios.push(m.id); else if (m.s === "estado") { estados.push(...m.esgotados); for (const [id, x, y] of m.nos) Object.assign(nos.find((n) => n.id === id), { x, y }); } });
  orla.room.send("coleta_sync", {});
  await sleep(500);
  orla.room.send("prof_sync", {});
  assert(await until(() => profs.length > 0, 3000) && profs[0].xp.mineracao === 290 && profs[0].xp.esfolamento === 290, "o servidor informa o XP das profissões");
  // nível 1: os graus 2 e 3 são recusados em qualquer profissão
  for (const r of ["prata_palida", "minerio_alma", "flor_cadaver", "escama_quimera", "cerne_petrificado"]) {
    avisos.length = 0;
    orla.room.send("coletar", { id: nos.find((n) => n.r === r).id });
    assert(await until(() => avisos.some((t) => /exige .+ nível [23]/i.test(t)), 3000) && !inicios.length, `nível 1 não coleta ${r}`);
  }
  avisos.length = 0;
  const grau1 = ["ferro_bruto", "pedra_negra", "musgo_cinzento", "erva_cicuta", "couro_rasgado", "osso_fendido", "madeira_podre", "tronco_cinzento"];
  orla.room.send("coletar", { id: nos.find((n) => n.r === grau1[0]).id });
  assert(await until(() => avisos.some((t) => /perto/i.test(t)), 3000) && !inicios.length, "longe do nó: recusa");
  const col = mapa.layers.find((l) => l.name === "colisao").data;
  const livre = (x, y) => [-0.4, 0.4].every((dx) => [-0.4, 0.4].every((dy) => !col[Math.floor(y + dy + 0.5) * 240 + Math.floor(x + dx + 0.5)]));
  const reta = (n) => Array.from({ length: 400 }, (_, i) => i / 399).every((t) => livre(120 + (n.x - 120) * t, 235 + (n.y - 235) * t)); // o teste anda em linha reta
  const alvo = nos.filter((n) => grau1.includes(n.r) && reta(n)).sort((a, b) => Math.hypot(a.x - 120, a.y - 229) - Math.hypot(b.x - 120, b.y - 229))[0];
  assert(!!alvo, "há um nó em linha reta da entrada");
  const chega = async () => { orla.room.send("move_to", { x: alvo.x, y: alvo.y }); await until(() => Math.hypot(orla.me().x - alvo.x, orla.me().y - alvo.y) < 0.1, 40000); };
  await chega();
  orla.room.send("coletar", { id: alvo.id });
  assert(await until(() => inicios.includes(alvo.id), 3000), "começa a canalizar");
  orla.room.send("move_to", { x: alvo.x, y: alvo.y + 1 });
  await sleep(3500);
  assert(loot.length === 0 && profs.length === 1, "andar interrompe a coleta (sem material nem XP)");
  await chega();
  orla.room.send("coletar", { id: alvo.id });
  assert(await until(() => estados.some(([id]) => id === alvo.id), 14000) && loot.length >= 2, `coleta até esgotar o nó (${alvo.r}, ${loot.length} entregas)`);
  const profDo = { ferro_bruto: "mineracao", pedra_negra: "mineracao", musgo_cinzento: "herborismo", erva_cicuta: "herborismo", couro_rasgado: "esfolamento", osso_fendido: "esfolamento", madeira_podre: "lenhador", tronco_cinzento: "lenhador" }[alvo.r];
  const ultimo = profs.at(-1), subidas = profs.filter((m) => m.subiu);
  assert(ultimo.xp[profDo] === 290 + 10 * loot.length, `cada carga dá 10 XP (${profDo}: ${ultimo.xp[profDo]})`);
  assert(subidas.length === 1 && subidas[0].subiu.id === profDo && subidas[0].subiu.nivel === 2 && avisos.some((t) => /nível 2/.test(t)), "sobe para o nível 2 e avisa uma vez");
  assert(loot.every((m) => m.id === `mat_${alvo.r}`), "entrega o material do nó");
  avisos.length = 0;
  const g2 = { mineracao: "prata_palida", herborismo: "flor_cadaver", esfolamento: "escama_quimera", lenhador: "madeira_sangue" }[profDo];
  orla.room.send("coletar", { id: nos.find((n) => n.r === g2).id });
  assert(await until(() => avisos.some((t) => /perto/i.test(t)), 3000), "no nível 2 o grau Amaldiçoado é liberado (falta só chegar perto)");
  avisos.length = 0;
  orla.room.send("coletar", { id: alvo.id });
  assert(await until(() => avisos.some((t) => /esgotado/i.test(t)), 3000), "nó esgotado recusa");
  // persistência: sai e volta; o XP vem do banco
  const xpAntes = ultimo.xp[profDo];
  await orla.room.leave(true);
  await sleep(800);
  orla = await join("zone6");
  const depois = [];
  orla.room.onMessage("profissoes", (m) => depois.push(m));
  orla.room.onMessage("notice", (m) => avisos.push(String(m.text)));
  orla.room.send("prof_sync", {});
  assert(await until(() => depois.length > 0, 3000) && depois[0].xp[profDo] === xpAntes, "o XP persiste ao sair e voltar");
  orla.room.send("move_to", { x: 120, y: 235 });
  await until(() => Math.hypot(orla.me().x - 120, orla.me().y - 235) < 0.2, 40000);
  // esquiva: segue a mira também longe da origem do mapa (y > 140)
  await sleep(1000);
  const antes = { x: orla.me().x, y: orla.me().y };
  orla.room.send("act", { a: "dodge", ax: antes.x, ay: antes.y - 5 }); // para o norte: ao sul fica o portal, e cair nele encerra a sessão
  await sleep(900);
  const dy = antes.y - orla.me().y;
  assert(dy > 0.8 && dy < 5 && Math.abs(orla.me().x - antes.x) < 0.4, `esquiva segue a mira longe da origem (${(orla.me().x - antes.x).toFixed(2)}, ${(-dy).toFixed(2)})`);
  orla.room.send("move_to", { x: 120, y: 235 });
  await until(() => Math.hypot(orla.me().x - 120, orla.me().y - 235) < 0.2, 8000);
  orla.room.send("move_to", { x: 120, y: 238 });
  assert(await until(() => orla.ev.travel === 4, 8000), "o portal sul volta a Brasalume");
} finally {
  await orla.room.leave(true).catch(() => {});
}
process.exit(0);
