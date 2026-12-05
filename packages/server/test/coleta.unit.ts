// Regras de coleta: ferramenta na mochila, cargas por personagem, retorno do nó e loja.
import { ITEMS, PROFISSOES_LISTA, RECURSOS_COLETA, TOOL_IDS, buyPrice, isTileBloqueado, shopStock } from "@frixep/shared";
import { openDb } from "../src/db/index.js";
import { Repo } from "../src/db/repo.js";
import { carregarMapaServidor } from "../src/mapas/carregador-tmj.js";
import { cargasDe, esgotados, gastarCarga, posicoesDosNos, temFerramenta } from "../src/game/coleta.js";
import { addItem, emptyInventory } from "../src/game/inventory.js";

let ok = 0, falhas = 0;
const check = (nome: string, v: boolean) => { if (v) ok++; else { falhas++; console.log(`FALHOU  ${nome}`); } };
const cobre = RECURSOS_COLETA.ferro_bruto;

for (const [id, r] of Object.entries(RECURSOS_COLETA)) {
  check(`${id}: o material existe e empilha`, ITEMS[r.itemDropId]?.kind === "material" && ITEMS[r.itemDropId].stack === 99);
  check(`${id}: há ferramenta à venda`, TOOL_IDS.some((t) => ITEMS[t].tool?.tipo === r.ferramentaNecessaria && shopStock("archer").includes(t) && buyPrice(t) > 0));
}
const inv = emptyInventory();
check("sem ferramenta não coleta", !temFerramenta(inv, cobre));
addItem(inv, "ferr_machado_t1", 1);
check("ferramenta errada não serve", !temFerramenta(inv, cobre));
addItem(inv, "ferr_picareta_t1", 1);
check("picareta na mochila serve", temFerramenta(inv, cobre));
check("a picareta serve aos três graus (quem libera o grau é o nível)", temFerramenta(inv, RECURSOS_COLETA.minerio_alma));
check("ferramenta de tier menor que o exigido não serve", !temFerramenta(inv, { ...cobre, tierMinimoFerramenta: 2 }));
check("faca de esfola serve para carcaças", !temFerramenta(inv, RECURSOS_COLETA.couro_rasgado) && addItem(inv, "ferr_faca_esfola_t1", 1) === 0 && temFerramenta(inv, RECURSOS_COLETA.couro_rasgado));

const t0 = 1_000_000;
for (let i = cobre.cargasMaximas - 1; i >= 0; i--) check(`sobram ${i} cargas`, gastarCarga("a", "6:3", cobre, t0) === i);
check("esgotado para quem coletou", cargasDe("a", "6:3", cobre, t0) === 0 && esgotados("a", 6, t0)[0]?.[0] === 3);
check("outro personagem tem o nó cheio", cargasDe("b", "6:3", cobre, t0) === cobre.cargasMaximas);
const volta = t0 + cobre.respawnSegundos * 1000;
check("volta cheio depois do tempo", cargasDe("a", "6:3", cobre, volta) === cobre.cargasMaximas && esgotados("a", 6, volta).length === 0);
// rodízio de lugares
const mapa = await carregarMapaServidor("orla_de_cinzas.tmj"), entrada = { x: 120, y: 235 };
const a = posicoesDosNos(mapa, entrada, t0, 600), mesmo = posicoesDosNos(mapa, entrada, t0 + 1000, 600), depois = posicoesDosNos(mapa, entrada, t0 + 600_000, 600);
const unicos = (l: [number, number, number][]) => new Set(l.map((n) => `${n[1]},${n[2]}`)).size === l.length;
const quantos = (g: number, prof: string) => mapa.nosColeta.filter((n) => RECURSOS_COLETA[n.recursoId].tier === g && RECURSOS_COLETA[n.recursoId].profissao === prof).length;
check("zona azul: cada profissão tem 24 nós Profanos e nenhum de outro grau", PROFISSOES_LISTA.every((p) => quantos(1, p.id) === 24 && quantos(2, p.id) === 0 && quantos(3, p.id) === 0));
for (const [arq, grau, total] of [["bosque_retorcido.tmj", 2, 48], ["fenda_do_eclipse.tmj", 3, 16]] as const) {
  const m = await carregarMapaServidor(arq), pos = posicoesDosNos(m, entrada, t0, 600);
  check(`${arq}: ${total} nós, só de grau ${grau}, os 8 materiais do grau, em lugares livres e distintos`, m.largura === 240 && m.altura === 240 && pos.length === total && m.nosColeta.every((n) => RECURSOS_COLETA[n.recursoId].tier === grau) && new Set(m.nosColeta.map((n) => n.recursoId)).size === 8 && new Set(pos.map((n) => `${n[1]},${n[2]}`)).size === total && pos.every((n) => !isTileBloqueado(m, n[1], n[2])));
}
check("os 8 materiais Profanos têm nó na zona azul", new Set(mapa.nosColeta.map((n) => n.recursoId)).size === 8);
check("96 nós, cada um num lugar livre e só seu", a.length === 96 && unicos(a) && unicos(depois) && a.every((n) => !isTileBloqueado(mapa, n[1], n[2])));
check("o lugar não muda a cada instante", a.filter((n, i) => n[1] === mesmo[i][1] && n[2] === mesmo[i][2]).length >= 64);
check("depois de um rodízio quase todos mudaram", a.filter((n, i) => n[1] !== depois[i][1] || n[2] !== depois[i][2]).length > 86);
// XP das profissões no banco (PGlite com as mesmas migrações do Postgres)
process.env.PGLITE_DIR = "memory"; delete process.env.DATABASE_URL;
const db = await openDb(), repo = new Repo(db);
const conta = await repo.upsertAccount("guest", "coleta-unit", "teste");
const criado = await repo.createCharacter(conta.id, "Coletor", "warrior");
if (!criado.ok) throw new Error("não criou o personagem");
const cid = criado.character.id;
check("personagem novo não tem XP", Object.keys(await repo.loadProfissoes(cid)).length === 0);
await repo.saveProfissoes(cid, { mineracao: 310, lenhador: 20 });
await repo.saveProfissoes(cid, { mineracao: 100, herborismo: 5 }); // salvamento atrasado não desfaz o mais novo
const lido = await repo.loadProfissoes(cid);
check("XP persistido por profissão e nunca diminui", lido.mineracao === 310 && lido.lenhador === 20 && lido.herborismo === 5);
await repo.deleteCharacter(conta.id, cid, "Coletor");
check("excluir o personagem leva o XP junto", (await db.query("select 1 from profissao_xp")).rows.length === 0);
await db.close();
console.log(`${ok}/${ok + falhas} verificações passaram`);
process.exit(falhas ? 1 : 0);
