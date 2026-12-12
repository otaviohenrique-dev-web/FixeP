// Testes unitários da lista de missões do NPC e das marcas sobre os NPCs (packages/shared/src/missoes_npc.ts):
// seções (prontas, em andamento, disponíveis, bloqueadas), ordem da trilha, requisito curto e consistência com as marcas.
// Uso: npx tsx test/missoes-npc.unit.ts   (sem servidor e sem banco: são funções puras)
import {
  situacaoMissao, faltaParaPegar, listarMissoesNpc, marcasDosNpcs, missoesDoNpc, textoRequisito,
  type QuestDef, type EstadoQuest, type EstadoDeMissao,
} from "@frixep/shared";
import { carregarQuests, QUESTS_DIR } from "../src/game/quests.js";

const results: boolean[] = [];
const check = (name: string, ok: boolean, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };

const quest = (over: Partial<QuestDef> & { id: string }): QuestDef => ({
  nome: over.id, texto: "t", nivelMin: 1, npc: "merchant", preRequisitos: [],
  objetivos: [{ tipo: "abater", kind: "skeleton", qtd: 3, zona: 6 }],
  recompensa: { xp: 10, ferro: 5, itens: [] },
  ...over,
});
const estados = (o: Record<string, EstadoQuest>): EstadoDeMissao => (id) => o[id];
const ids = (l: QuestDef[]) => l.map((d) => d.id).join(",");

// uma mini-trilha: a -> b -> c -> d (cadeia), lado (nível 5, sem pré-requisito) e um contrato repetível
const A = quest({ id: "a" }), B = quest({ id: "b", preRequisitos: ["a"] }), C = quest({ id: "c", preRequisitos: ["b"], nivelMin: 3 }), D = quest({ id: "d", preRequisitos: ["c"], nivelMin: 3 });
const LADO = quest({ id: "lado", nivelMin: 5 });
const CONTRATO = quest({ id: "contrato", nivelMin: 2, repetivel: true });
const OUTRO = quest({ id: "outro", npc: "smith" });
const TODAS = [A, B, C, D, LADO, CONTRATO, OUTRO];

console.log("== Situação de uma missão ==");
{
  check("sem nada feito e nível ok: disponível", situacaoMissao(A, estados({}), 1) === "disponivel");
  check("pré-requisito não entregue: bloqueada", situacaoMissao(B, estados({}), 1) === "bloqueada");
  check("pré-requisito só aceito (não entregue): bloqueada", situacaoMissao(B, estados({ a: "ativa" }), 1) === "bloqueada");
  check("pré-requisito pronto (não entregue): bloqueada", situacaoMissao(B, estados({ a: "pronta" }), 1) === "bloqueada");
  check("pré-requisito entregue: disponível", situacaoMissao(B, estados({ a: "entregue" }), 1) === "disponivel");
  check("nível abaixo do mínimo: bloqueada (mesmo sem pré-requisito)", situacaoMissao(LADO, estados({}), 4) === "bloqueada");
  check("nível no mínimo: disponível", situacaoMissao(LADO, estados({}), 5) === "disponivel");
  check("aceita: em andamento", situacaoMissao(A, estados({ a: "ativa" }), 1) === "andamento");
  check("pronta: pronta", situacaoMissao(A, estados({ a: "pronta" }), 1) === "pronta");
  check("entregue: entregue", situacaoMissao(A, estados({ a: "entregue" }), 1) === "entregue");
  check("contrato entregue volta a ficar disponível", situacaoMissao(CONTRATO, estados({ contrato: "entregue" }), 2) === "disponivel");
  check("contrato entregue abaixo do nível: bloqueado", situacaoMissao(CONTRATO, estados({ contrato: "entregue" }), 1) === "bloqueada");
  const f = faltaParaPegar(C, estados({}), 1);
  check("falta nível e missão ao mesmo tempo", !!f && f.nivel === 3 && f.missoes.join() === "b");
  check("nada falta: null", faltaParaPegar(A, estados({}), 1) === null);
  const g = faltaParaPegar(LADO, estados({}), 2);
  check("só o nível falta: sem missões", !!g && g.nivel === 5 && g.missoes.length === 0);
}

console.log("== Requisito curto ==");
{
  const nome = (id: string) => ({ b: "Caçada aos Lobos", a: "Primeira" }[id] ?? id);
  check("só nível: \"Nível 8\"", textoRequisito({ nivel: 8, missoes: [] }, nome) === "Nível 8");
  check("só missão: \"Complete «Caçada aos Lobos»\"", textoRequisito({ nivel: null, missoes: ["b"] }, nome) === "Complete «Caçada aos Lobos»");
  check("nível e missão juntos", textoRequisito({ nivel: 8, missoes: ["b"] }, nome) === "Nível 8 · Complete «Caçada aos Lobos»");
  check("duas missões", textoRequisito({ nivel: null, missoes: ["a", "b"] }, nome) === "Complete «Primeira» e «Caçada aos Lobos»");
}

console.log("== Seções da lista ==");
{
  // início: nível 1, nada feito. Disponível: a. Próximas bloqueadas: b (depende de a, que dá para pegar), lado (nível 5), contrato (nível 2). c e d ficam ocultas.
  const l = listarMissoesNpc("merchant", TODAS, estados({}), 1);
  check("início: só 'a' disponível", ids(l.disponiveis) === "a", ids(l.disponiveis));
  check("início: nada pronto nem em andamento", !l.prontas.length && !l.andamento.length);
  check("início: bloqueadas visíveis = contrato (nível 2)... lado (nível 5)... e b (depende de a)", l.bloqueadas.map((b) => b.def.id).sort().join() === "b,contrato,lado", ids(l.bloqueadas.map((b) => b.def)));
  check("início: c e d (mais adiante) ficam ocultas", l.ocultas === 2, String(l.ocultas));
  check("missão de outro NPC não entra", !missoesDoNpc("merchant", TODAS, estados({})).some((d) => d.id === "outro"));
  check("o outro NPC só vê a dele", ids(missoesDoNpc("smith", TODAS, estados({}))) === "outro");

  // a aceita: b ainda bloqueada (a não foi entregue), mas visível (a está em andamento)
  const l2 = listarMissoesNpc("merchant", TODAS, estados({ a: "ativa" }), 1);
  check("a aceita: aparece em andamento", ids(l2.andamento) === "a");
  check("a aceita: b continua bloqueada e visível (depende de uma missão aceita)", l2.bloqueadas.some((b) => b.def.id === "b"));
  check("a aceita: c continua oculta", !l2.bloqueadas.some((b) => b.def.id === "c") && l2.ocultas === 2);

  // a entregue: b sobe para disponível, c passa a ser a próxima bloqueada (nível 3)
  const l3 = listarMissoesNpc("merchant", TODAS, estados({ a: "entregue" }), 1);
  check("a entregue: 'a' sai da lista", ![...l3.prontas, ...l3.andamento, ...l3.disponiveis].some((d) => d.id === "a") && !l3.bloqueadas.some((b) => b.def.id === "a"));
  check("a entregue: b sobe para disponível", ids(l3.disponiveis) === "b");
  const c3 = l3.bloqueadas.find((b) => b.def.id === "c");
  check("a entregue: c vira a próxima bloqueada (nível 3 + missão b)", !!c3 && c3.falta.nivel === 3 && c3.falta.missoes.join() === "b");
  check("a entregue: d segue oculta", !l3.bloqueadas.some((b) => b.def.id === "d") && l3.ocultas === 1);

  // subir de nível libera sem entregar nada: lado (nível 5) sobe
  const l4 = listarMissoesNpc("merchant", TODAS, estados({ a: "entregue" }), 5);
  check("nível 5: lado sobe para disponível", l4.disponiveis.some((d) => d.id === "lado") && !l4.bloqueadas.some((b) => b.def.id === "lado"));
  check("nível 5: contrato também sobe", l4.disponiveis.some((d) => d.id === "contrato"));

  // pronta aqui x pronta que se entrega em outro NPC
  const E = quest({ id: "e", npcEntrega: "smith" });
  const lp = listarMissoesNpc("merchant", [E], estados({ e: "pronta" }), 1);
  check("pronta para entregar em outro NPC fica em andamento (não em prontas)", ids(lp.andamento) === "e" && !lp.prontas.length);
  const lq = listarMissoesNpc("smith", [E], estados({ e: "pronta" }), 1);
  check("o NPC que recebe vê a pronta em 'prontas'", ids(lq.prontas) === "e");
  const lr = listarMissoesNpc("smith", [E], estados({}), 1);
  check("o NPC que só recebe não lista a missão antes de aceitar", !lr.prontas.length && !lr.andamento.length && !lr.disponiveis.length && !lr.bloqueadas.length);
  const lc = listarMissoesNpc("merchant", [quest({ id: "x" })], estados({ x: "entregue" }), 1);
  check("tudo entregue: lista vazia (o diário guarda as entregues)", !lc.prontas.length && !lc.andamento.length && !lc.disponiveis.length && !lc.bloqueadas.length && lc.ocultas === 0);
  const ld = listarMissoesNpc("merchant", [CONTRATO], estados({ contrato: "entregue" }), 5);
  check("contrato entregue reaparece como disponível", ids(ld.disponiveis) === "contrato");
}

console.log("== Ordem da trilha ==");
{
  // história antes de contrato; depois nível mínimo; depois posição na cadeia
  const H1 = quest({ id: "h1", nivelMin: 4 }), H2 = quest({ id: "h2", nivelMin: 2 }), H3 = quest({ id: "h3", nivelMin: 2, preRequisitos: ["h2"] });
  const C1 = quest({ id: "c1", nivelMin: 1, repetivel: true });
  const l = listarMissoesNpc("merchant", [C1, H1, H3, H2], estados({ h2: "entregue" }), 9);
  check("disponíveis: nível menor primeiro, contrato por último", ids(l.disponiveis) === "h3,h1,c1", ids(l.disponiveis));
  // nível 1: h2 (nível 2) e h1 (nível 4) só esperam nível; h3 depende de h2, que ainda nem dá para pegar, então fica oculta
  const lb = listarMissoesNpc("merchant", [H1, H2, H3], estados({}), 1);
  check("bloqueadas seguem o nível mínimo (h2 antes de h1)", lb.bloqueadas.map((b) => b.def.id).join() === "h2,h1", lb.bloqueadas.map((b) => b.def.id).join());
  check("h3 (depende de h2, ainda bloqueada) fica oculta", lb.ocultas === 1);
  // mesmo nível: quem vem depois na cadeia fica depois, mesmo definida antes
  const X = quest({ id: "x", nivelMin: 3 }), Z = quest({ id: "z" }), Y = quest({ id: "y", nivelMin: 3, preRequisitos: ["z"] });
  const l2 = listarMissoesNpc("merchant", [Y, Z, X], estados({ z: "entregue" }), 3);
  check("empate de nível: x (início da trilha) antes de y (depois de z)", ids(l2.disponiveis) === "x,y", ids(l2.disponiveis));
}

console.log("== Marcas sobre os NPCs concordam com a lista ==");
{
  const m0 = marcasDosNpcs(TODAS, estados({}), 1);
  check("sem nada feito: merchant tem missão para aceitar", m0.aceitar.includes("merchant") && !m0.entregar.length);
  check("cada NPC com missão disponível ganha a sua marca", m0.aceitar.slice().sort().join() === "merchant,smith", m0.aceitar.join());
  const bloq = marcasDosNpcs([B], estados({}), 1);
  check("só bloqueada (missão anterior): nenhuma marca", !bloq.aceitar.length && !bloq.entregar.length);
  const nivel = marcasDosNpcs([LADO], estados({}), 4);
  check("só bloqueada (nível): nenhuma marca", !nivel.aceitar.length && !nivel.entregar.length);
  const nivelOk = marcasDosNpcs([LADO], estados({}), 5);
  check("nível alcançado: marca de aceitar", nivelOk.aceitar.join() === "merchant");
  const pronta = marcasDosNpcs([quest({ id: "e", npcEntrega: "smith" })], estados({ e: "pronta" }), 1);
  check("pronta marca quem recebe (smith) para entregar", pronta.entregar.join() === "smith" && !pronta.aceitar.length);
  const andamento = marcasDosNpcs([A], estados({ a: "ativa" }), 1);
  check("em andamento: sem marca", !andamento.aceitar.length && !andamento.entregar.length);
  // coerência: a marca de aceitar existe exatamente quando a lista tem disponível (testado em vários estados e níveis)
  let incoerente = "";
  const casos: [Record<string, EstadoQuest>, number][] = [[{}, 1], [{ a: "ativa" }, 1], [{ a: "entregue" }, 1], [{ a: "entregue", b: "entregue" }, 3], [{ a: "entregue", b: "entregue", c: "pronta" }, 5], [{ contrato: "entregue" }, 2]];
  for (const [e, nv] of casos) {
    for (const npc of ["merchant", "smith"]) {
      const lista = listarMissoesNpc(npc, TODAS, estados(e), nv);
      const marcas = marcasDosNpcs(TODAS, estados(e), nv);
      const temDisp = lista.disponiveis.length > 0, temMarca = marcas.aceitar.includes(npc);
      const temPronta = lista.prontas.length > 0, temEntrega = marcas.entregar.includes(npc);
      if (temDisp !== temMarca || temPronta !== temEntrega) incoerente += `${npc}@${nv}:${JSON.stringify(e)} `;
    }
  }
  check("marca de aceitar/entregar ⇔ lista tem disponível/pronta (6 estados x 2 NPCs)", incoerente === "", incoerente);
}

console.log("== Dados reais do jogo (Garrick, merchant) ==");
{
  const reais = carregarQuests(QUESTS_DIR);
  const defs = [...reais.values()];
  const nomeQuest = (id: string) => reais.get(id)?.nome ?? id;
  const novo = listarMissoesNpc("merchant", defs, estados({}), 1);
  check("jogador novo: Garrick oferece só a primeira missão do tutorial", ids(novo.disponiveis) === "tutorial_1_andar", ids(novo.disponiveis));
  check("jogador novo: lista de bloqueadas curta (não despeja a trilha inteira)", novo.bloqueadas.length > 0 && novo.bloqueadas.length <= 10, String(novo.bloqueadas.length));
  check("jogador novo: o resto da trilha vira 'mais adiante'", novo.ocultas > 20, String(novo.ocultas));
  check("jogador novo: nenhuma bloqueada sem requisito algum", novo.bloqueadas.every((b) => textoRequisito(b.falta, nomeQuest).length > 0));
  check("jogador novo: toda bloqueada tem requisito de nível ou de missão que existe", novo.bloqueadas.every((b) => (b.falta.nivel !== null && b.falta.nivel > 1) || b.falta.missoes.every((m) => reais.has(m))));

  // ninguém some: disponíveis + bloqueadas + ocultas + andamento + prontas + entregues = todas do NPC
  for (const [rotulo, e, nv] of [["início", {}, 1], ["meio", { tutorial_1_andar: "entregue", tutorial_2_primeiro_abate: "entregue", tutorial_3_habilidade: "ativa" }, 2], ["nível alto", { tutorial_1_andar: "entregue" }, 30]] as const) {
    const est = estados(e as Record<string, EstadoQuest>);
    const doNpc = missoesDoNpc("merchant", defs, est);
    const l = listarMissoesNpc("merchant", defs, est, nv);
    const entregues = doNpc.filter((d) => situacaoMissao(d, est, nv) === "entregue").length;
    const total = l.prontas.length + l.andamento.length + l.disponiveis.length + l.bloqueadas.length + l.ocultas + entregues;
    check(`${rotulo}: toda missão do NPC cai em exatamente uma seção`, total === doNpc.length, `${total} x ${doNpc.length}`);
  }

  // contratos: bloqueados por nível mostram "Nível N"
  const contratos = novo.bloqueadas.filter((b) => b.def.repetivel);
  check("contratos aparecem bloqueados com o nível mínimo", contratos.length >= 1 && contratos.every((b) => b.falta.nivel === b.def.nivelMin && !b.falta.missoes.length), contratos.map((b) => textoRequisito(b.falta, nomeQuest)).join(" | "));
  const alto = listarMissoesNpc("merchant", defs, estados({}), 30);
  check("nível 30: contratos todos disponíveis, depois da história", alto.disponiveis.filter((d) => d.repetivel).length === 6 && !alto.bloqueadas.some((b) => b.def.repetivel));
  check("nível 30: na ordem, a história vem antes dos contratos", (() => { const i = alto.disponiveis.findIndex((d) => d.repetivel); return i < 0 || alto.disponiveis.slice(i).every((d) => d.repetivel); })());
  check("tutorial primeiro na lista de disponíveis", alto.disponiveis[0]?.id.startsWith("tutorial_") === true, alto.disponiveis[0]?.id);
}

const falhas = results.filter((r) => !r).length;
console.log(`\n${results.length - falhas}/${results.length} verificações passaram.`);
if (falhas) { console.log(`${falhas} falharam.`); process.exit(1); }
