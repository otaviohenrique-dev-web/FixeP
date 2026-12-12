// Regras de coleta: ferramentas por grau, trava de nível, recarga por carga, rodízio, coleta à mão e craft.
import { ITEMS, PECAS_SET, PROFISSOES_LISTA, RECURSOS_COLETA, TOOL_IDS, ferramentaId, isTileBloqueado, receitaFerramenta, receitaOficio, sellPrice, shopStock } from "@frixep/shared";
import { openDb } from "../src/db/index.js";
import { Repo } from "../src/db/repo.js";
import { carregarMapaServidor } from "../src/mapas/carregador-tmj.js";
import { cargasDe, esgotados, faltaNivel, gastarCarga, posicoesDosNos, proximaVirada, tempoDeColeta } from "../src/game/coleta.js";
import { craftItem } from "../src/game/craft.js";
import { sellSlot } from "../src/game/economy.js";
import { addItem, emptyInventory } from "../src/game/inventory.js";

let ok = 0, falhas = 0;
const check = (nome: string, v: boolean) => { if (v) ok++; else { falhas++; console.log(`FALHOU  ${nome}`); } };
const R = RECURSOS_COLETA, ferro = R.ferro_bruto, prata = R.prata_palida, alma = R.minerio_alma, pedra = R.pedra_solta;
const todos = Object.values(R), aMao = todos.filter((r) => r.maoLivre);

for (const [id, r] of Object.entries(R)) {
  check(`${id}: o material existe e empilha`, ITEMS[r.itemDropId]?.kind === "material" && ITEMS[r.itemDropId].stack === 99);
  check(`${id}: a Ferreira fabrica a ferramenta do grau`, !!receitaFerramenta(ferramentaId(r.ferramentaNecessaria, r.tier)));
}
check("o comerciante não vende ferramenta alguma", (["warrior", "archer", "cleric", "mage"] as const).every((c) => shopStock(c).every((x) => !ITEMS[x].tool)));
check("12 ferramentas: 4 tipos em 3 graus, as antigas (t1) são de grau 1", TOOL_IDS.length === 12 && ["picareta", "machado", "foice", "faca_esfola"].every((t) => ITEMS[`ferr_${t}_t1`].tool?.tier === 1));
check("um recurso de mãos vazias por profissão, de nível 1", aMao.length === 4 && new Set(aMao.map((r) => r.profissao)).size === 4 && aMao.every((r) => r.tier === 1));

console.log("== velocidade por grau");
const com = (...ids: string[]) => { const i = emptyInventory(); for (const id of ids) addItem(i, id, 1); return i; };
check("sem ferramenta não coleta recurso de grau", tempoDeColeta(com(), ferro) === null);
check("à mão coleta sem ferramenta, no tempo normal", aMao.every((r) => tempoDeColeta(com(), r) === r.tempoColetaMs));
check("ferramenta errada não serve", tempoDeColeta(com("ferr_machado_t1"), ferro) === null);
check("grau igual: tempo normal", tempoDeColeta(com("ferr_picareta_t1"), ferro) === ferro.tempoColetaMs);
check("um grau acima: dobro do tempo", tempoDeColeta(com("ferr_picareta_t1"), prata) === prata.tempoColetaMs * 2 && tempoDeColeta(com("ferr_picareta_t2"), alma) === alma.tempoColetaMs * 2);
check("dois graus acima: não coleta", tempoDeColeta(com("ferr_picareta_t1"), alma) === null);
check("ferramenta um grau acima do recurso: 1,5x", tempoDeColeta(com("ferr_picareta_t2"), ferro) === Math.round(ferro.tempoColetaMs / 1.5) && tempoDeColeta(com("ferr_picareta_t3"), prata) === Math.round(prata.tempoColetaMs / 1.5));
check("ferramenta dois graus acima: 2,25x", tempoDeColeta(com("ferr_picareta_t3"), ferro) === Math.round(ferro.tempoColetaMs / 2.25));
check("vale a melhor ferramenta da mochila", tempoDeColeta(com("ferr_picareta_t1", "ferr_picareta_t3"), alma) === alma.tempoColetaMs);

console.log("== trava de nível");
const nivel1 = {}, superior = com(...TOOL_IDS.slice(0, 12));
check("conta nova: grau 2 e 3 travados em todas as profissões, mesmo com ferramenta superior", todos.filter((r) => r.tier > 1).every((r) => faltaNivel(nivel1, r) !== null && tempoDeColeta(superior, r) !== null));
check("conta nova coleta grau 1 e à mão", todos.filter((r) => r.tier === 1).every((r) => faltaNivel(nivel1, r) === null));
check("nível 2 libera o grau 2 e não o 3", faltaNivel({ mineracao: 300 }, prata) === null && faltaNivel({ mineracao: 300 }, alma) !== null && faltaNivel({ mineracao: 1800 }, alma) === null);
check("o nível é por profissão", faltaNivel({ lenhador: 1800 }, prata) !== null);

console.log("== recarga por carga");
const t0 = 1_000_000_000;
for (const [r, total, passo] of [[ferro, 300, 100], [prata, 600, 300], [alma, 900, 900]] as const) {
  const c = `rec:${r.id}`;
  for (let i = r.cargasMaximas - 1; i >= 0; i--) check(`${r.id}: sobram ${i}`, gastarCarga(c, r, 0, t0, 1e9) === i);
  check(`${r.id}: sem carga não há o que gastar`, gastarCarga(c, r, 0, t0, 1e9) === -1);
  check(`${r.id}: de zero ao máximo em ${total} s`, r.recargaTotalSegundos === total && total / r.cargasMaximas === passo);
  for (let k = 1; k <= r.cargasMaximas; k++) {
    check(`${r.id}: ainda ${k - 1} carga(s) 1 s antes de ${k * passo} s`, cargasDe(c, r, t0 + (k * passo - 1) * 1000) === k - 1);
    check(`${r.id}: ${k} carga(s) aos ${k * passo} s`, cargasDe(c, r, t0 + k * passo * 1000) === k);
  }
  check(`${r.id}: não passa do máximo`, cargasDe(c, r, t0 + 1e8) === r.cargasMaximas);
}
check("parcial também recarrega, sem zerar o relógio a cada coleta", gastarCarga("p:1", ferro, 0, t0, 1e9) === 2 && gastarCarga("p:1", ferro, 0, t0 + 50_000, 1e9) === 1 && cargasDe("p:1", ferro, t0 + 100_000) === 2 && cargasDe("p:1", ferro, t0 + 200_000) === 3);
for (let i = 0; i < 3; i++) gastarCarga("q:1", ferro, 0, t0, 1e9);
check("com 1 carga de volta já se coleta, uma vez só", cargasDe("q:1", ferro, t0 + 100_000) === 1 && gastarCarga("q:1", ferro, 0, t0 + 100_000, 1e9) === 0 && gastarCarga("q:1", ferro, 0, t0 + 100_000, 1e9) === -1);

console.log("== rodízio só depois de esgotar");
const mapa = await carregarMapaServidor("orla_de_cinzas.tmj"), entrada = { x: 120, y: 235 }, rot = 600;
const no = mapa.nosColeta[0], rec = R[no.recursoId], chave = `6:${no.id}`;
const onde = (t: number) => posicoesDosNos(mapa, entrada, 6, t)[0].slice(1).join();
const inicio = onde(t0);
const outrosAntes = posicoesDosNos(mapa, entrada, 6, t0).slice(1).join();
gastarCarga(chave, rec, 0, t0, rot);
check("coletado em parte: nunca muda de lugar", onde(t0 + 5 * rot * 1000) === inicio);
const t1 = t0 + 6 * rot * 1000;
let entregues = 0;
for (let i = 0; i < rec.cargasMaximas * 2; i++) if (gastarCarga(chave, rec, 0, t1, rot) >= 0) entregues++;
check("disputando o ponto, saem só as cargas que existem", entregues === rec.cargasMaximas);
check("o estado leva só os ids sem carga, sem tempo", JSON.stringify(esgotados(6, mapa, t1)) === JSON.stringify([no.id]));
check("outra zona não é afetada", esgotados(7, mapa, t1).length === 0);
const virada = proximaVirada(0, t1, rot);
check("a virada marcada é no futuro e em até um intervalo", virada > t1 && virada <= t1 + rot * 1000);
const antesDaVirada = onde(virada - 1);
check("esgotado: espera no lugar até a hora do rodízio", antesDaVirada === inicio);
const depois = onde(virada);
check("esgotado e chegou a hora: reaparece em outro lugar", depois !== inicio);
check("no lugar novo, espera até ser esgotado de novo", onde(virada + 20 * rot * 1000) === depois);
const a = posicoesDosNos(mapa, entrada, 6, virada);
check("os demais nós (não coletados) não se mexeram", a.slice(1).join() === outrosAntes);
const unicos = (l: [number, number, number][]) => new Set(l.map((n) => `${n[1]},${n[2]}`)).size === l.length;
const quantos = (g: number, prof: string, mao: boolean) => mapa.nosColeta.filter((n) => R[n.recursoId].tier === g && R[n.recursoId].profissao === prof && R[n.recursoId].maoLivre === mao).length;
check("zona azul: cada profissão tem 24 nós Profanos, 12 de mãos vazias e nada de outro grau", PROFISSOES_LISTA.every((p) => quantos(1, p.id, false) === 24 && quantos(1, p.id, true) === 12 && quantos(2, p.id, false) === 0 && quantos(3, p.id, false) === 0));
for (const [arq, grau, total] of [["bosque_retorcido.tmj", 2, 48], ["fenda_do_eclipse.tmj", 3, 48]] as const) {
  const m = await carregarMapaServidor(arq), pos = posicoesDosNos(m, entrada, 7, t0);
  check(`${arq}: ${total} nós, só de grau ${grau}, os 8 materiais do grau, em lugares livres e distintos`, m.largura === 240 && m.altura === 240 && pos.length === total && m.nosColeta.every((n) => R[n.recursoId].tier === grau && !R[n.recursoId].maoLivre) && new Set(m.nosColeta.map((n) => n.recursoId)).size === 8 && unicos(pos) && pos.every((n) => !isTileBloqueado(m, n[1], n[2])));
}
const p6 = posicoesDosNos(mapa, entrada, 9, t0); // zona sem nada coletado
check("144 nós, cada um num lugar livre e só seu", p6.length === 144 && unicos(p6) && p6.every((n) => !isTileBloqueado(mapa, n[1], n[2])) && unicos(a));

console.log("== a cadeia fecha para um personagem novo");
const novoInv = emptyInventory();
check("começa sem tostões", novoInv.iron === 0);
const ferramentasT1 = ["picareta", "machado", "foice", "faca_esfola"].map((t) => receitaFerramenta(`ferr_${t}_t1`)!);
check("ferramentas de grau 1 só pedem materiais de mãos vazias e 15 tostões", ferramentasT1.every((r) => r.tostoes === 15 && Object.keys(r.mats).every((m) => aMao.some((x) => x.itemDropId === m))));
for (const r of ferramentasT1) {
  for (const [id, n] of Object.entries(r.mats)) addItem(novoInv, id, n); // recolhidos à mão
  const antes = JSON.stringify(novoInv);
  check(`${r.item}: sem tostões recusa e não consome`, novoInv.iron >= r.tostoes || (!craftItem(novoInv, "warrior", 1, { tipo: "ferramenta", familia: r.item }).ok && JSON.stringify(novoInv) === antes));
  addItem(novoInv, pedra.itemDropId, 8); // sobra para vender ao comerciante
  const slot = novoInv.slots.findIndex((s) => s?.id === pedra.itemDropId);
  check("vender o excedente rende tostões", sellSlot(novoInv, slot, 8).ok);
  const c = craftItem(novoInv, "warrior", 1, { tipo: "ferramenta", familia: r.item });
  check(`${r.item}: fabricada pelo personagem novo`, c.ok);
}
check("termina com as 4 ferramentas, sem sobra de material", novoInv.slots.filter((s) => s && ITEMS[s.id].tool).length === 4 && novoInv.slots.every((s) => !s || !!ITEMS[s.id].tool) && novoInv.iron === 4);
check("a ferramenta fabricada não tem afixos", novoInv.slots.every((s) => !s?.af?.length));
for (const grau of [2, 3] as const) for (const tipo of ["picareta", "machado", "foice", "faca_esfola"] as const) {
  const r = receitaFerramenta(ferramentaId(tipo, grau))!;
  check(`${r.item}: só materiais do grau ${grau - 1}`, Object.keys(r.mats).every((m) => todos.some((x) => x.itemDropId === m && x.tier === grau - 1 && !x.maoLivre)));
  check(`${r.item}: vender a ferramenta não paga os tostões`, sellPrice(r.item) < r.tostoes);
}
for (const cls of ["warrior", "archer", "cleric", "mage"] as const) for (const peca of PECAS_SET) {
  const r = receitaOficio(peca, cls)!, i = emptyInventory();
  for (const [id, n] of Object.entries(r.mats)) addItem(i, id, n);
  i.iron = r.tostoes;
  const c = craftItem(i, cls, 1, { tipo: "oficio", peca });
  check(`${cls} ${peca} comum feito só com material coletado`, c.ok && c.id === `${cls}_${peca}_common` && i.iron === 0 && i.slots.filter(Boolean).length === 1 && Object.keys(r.mats).every((m) => todos.some((x) => x.itemDropId === m && x.tier === 1 && !x.maoLivre)));
}
console.log("== craft atômico");
const rt = receitaFerramenta("ferr_picareta_t2")!;
const base = () => { const i = emptyInventory(); for (const [id, n] of Object.entries(rt.mats)) addItem(i, id, n); i.iron = 1000; return i; };
const intacto = (i: ReturnType<typeof base>, pedido: object) => { const antes = JSON.stringify(i); return !craftItem(i, "warrior", 1, pedido).ok && JSON.stringify(i) === antes; };
const pedido = { tipo: "ferramenta", familia: rt.item };
const faltaMat = base(); faltaMat.slots[0]!.qty -= 1;
check("falta 1 material: nada sai", intacto(faltaMat, pedido));
const faltaMoeda = base(); faltaMoeda.iron = rt.tostoes - 1;
check("falta 1 tostão: nada sai", intacto(faltaMoeda, pedido));
const cheia = base(); for (const s of cheia.slots) if (s) s.qty += 1; // sobra material: nenhum espaço se libera
for (let k = 0; k < cheia.slots.length; k++) cheia.slots[k] ??= { id: "pocao_de_vida", qty: 10 };
check("mochila cheia: nada sai", intacto(cheia, pedido));
check("pedido inválido: nada sai", intacto(base(), { tipo: "ferramenta", familia: "__proto__" }) && intacto(base(), { tipo: "oficio", peca: "weapon" }));
const certo = base();
check("com tudo, sai a ferramenta e o custo é cobrado", craftItem(certo, "warrior", 1, pedido).ok && certo.iron === 1000 - rt.tostoes && certo.slots.filter(Boolean).length === 1);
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
