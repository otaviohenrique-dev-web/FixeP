// Etapa 2 (integração): as zonas novas têm inimigos e chefe; ninguém nasce dentro de parede; inimigos que perseguem não atravessam o terreno bloqueado.
// Uso: servidor com TEST_START_ZONE=6 (ou 7, 8) API_RATE_MULT=100; suíte com ZONA=6 (ou 7, 8).
import fs from "node:fs";
import { Client } from "colyseus.js";

const HTTP = process.env.SERVER ?? "http://localhost:2999";
const ZONA = Number(process.env.ZONA ?? 6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (fn()) return true; await sleep(50); } return false; };
const check = (nome, v) => { if (!v) { console.log(`FAIL  ${nome}`); process.exit(1); } console.log(`PASS  ${nome}`); };
const ARQ = { 6: "orla_de_cinzas.tmj", 7: "bosque_retorcido.tmj", 8: "fenda_do_eclipse.tmj" }[ZONA];
const CHEFE = { 6: "bone_king", 7: "frost_alpha", 8: "crypt_lord" }[ZONA];

const guest = await (await fetch(`${HTTP}/auth/guest`, { method: "POST" })).json();
const cr = await fetch(`${HTTP}/api/character`, { method: "POST", headers: { Authorization: `Bearer ${guest.token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Mi" + Math.random().toString(10).slice(2, 8), class: "warrior" }) });
const charId = (await cr.json()).character.id;
const room = await new Client(HTTP.replace(/^http/, "ws")).joinOrCreate(`zone${ZONA}`, { token: guest.token, charId });
await until(() => !!room.state?.players?.get(room.sessionId) && room.state.enemies.size > 0);

const mapa = JSON.parse(fs.readFileSync(new URL(`../data/mapas/${ARQ}`, import.meta.url)));
const col = mapa.layers.find((l) => l.name === "colisao").data;
const bloq = (x, y) => !!col[Math.floor(y + 0.5) * 240 + Math.floor(x + 0.5)];
const lista = [...room.state.enemies.values()];
check(`zona ${ZONA}: ${lista.length} inimigos (comuns + chefe)`, lista.length >= 25);
check(`zona ${ZONA}: o chefe ${CHEFE} está lá`, room.state.enemies.get("boss")?.kind === CHEFE);
check(`zona ${ZONA}: ninguém nasce em tile bloqueado`, lista.every((e) => !bloq(e.x, e.y)));

// perseguição: depois de acordar os inimigos perto de mim, nenhum fica num tile bloqueado
const eu = room.state.players.get(room.sessionId);
const alvo = lista.filter((e) => e.kind !== CHEFE).sort((a, b) => Math.hypot(a.x - eu.x, a.y - eu.y) - Math.hypot(b.x - eu.x, b.y - eu.y))[0];
room.send("move_to", { x: alvo.x - 4, y: alvo.y });
await sleep(9000);
check(`zona ${ZONA}: inimigos em movimento nunca ficam em tile bloqueado`, [...room.state.enemies.values()].every((e) => !bloq(e.x, e.y)));
await room.leave(true).catch(() => {});
process.exit(0);
