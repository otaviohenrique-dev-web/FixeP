// Testes puros (sem DOM) do motor da Árvore do Destino: layout, zoom/pan, culling, filtro e ramo Combate.
import assert from "node:assert/strict";
import { WEAPON_TYPES, ITEMS, profLinha, profXpAcumulado, type CharClass } from "@frixep/shared";
import { layoutRadial, limitarVista, zoomEm, visiveis, filtrarNos, montarArvore, centrarEm, FOLGA, ZOOM_MAX, ZOOM_MIN, progressoNo, type ContextoArvore } from "../src/arvore/modelo";
import { RAMOS, ramoEmBreve } from "../src/arvore/ramos";
import { construirCraft, ondeObter, situacaoReceita, custoTexto, OPCAO_FERREIRA } from "../src/arvore/craft";
import { construirResumo, armaFavorita, marcosProximos, marcosNovos, proximoMarco } from "../src/arvore/resumo";
import { escalaInicial } from "../src/arvore/modelo";
import { receitaArma, familiasArma, MAT_FERRO, MAT_COURO, MAT_ESSENCIA, COIN_IRON, COIN_OBOL, ITEMS as ITEMS2 } from "@frixep/shared";
import { construirProfissoes } from "../src/arvore/profissoes";
import { construirTalentos, opcaoTalento, lerOpcaoTalento, OPCAO_TALENTO_RESET } from "../src/arvore/talentos";
import { construirVariacoes, opcaoVariacao, lerOpcaoVariacao } from "../src/arvore/variacoes";
import { construirCombate, lerOpcaoSlot, opcaoSlot } from "../src/arvore/combate";

let n = 0;
const t = (nome: string, f: () => void) => { f(); n++; console.log("ok -", nome); };
const CLASSES: CharClass[] = ["warrior", "archer", "cleric", "mage"];
const ctxDe = (cls: CharClass, extra: Partial<ContextoArvore> = {}): ContextoArvore => ({ cls, nivel: 10, nome: "Teste", equip: {}, slotEsc: "{}", prof: [], ...extra });

t("layout: todos os nós posicionados, sem sobreposição, determinístico", () => {
  for (const cls of CLASSES) {
    const { nos, layout } = montarArvore(RAMOS, ctxDe(cls));
    assert.equal(layout.pos.size, nos.length);
    const ps = [...layout.pos.values()];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) assert.ok(Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y) >= 48, `${cls}: nós ${i}/${j} muito perto`);
    assert.deepEqual([...montarArvore(RAMOS, ctxDe(cls)).layout.pos.entries()], [...layout.pos.entries()]);
  }
});
t("layout: primeira raiz fica no topo e as folhas respeitam a folga", () => {
  const { layout, nos } = montarArvore(RAMOS, ctxDe("warrior"));
  const topo = layout.pos.get("combate")!;
  assert.ok(topo.y < 0 && Math.abs(topo.x) < 1, "Combate no topo");
  const folhas = nos.filter((x) => !nos.some((y) => y.pai === x.id) && x.ramo === "combate").map((x) => layout.pos.get(x.id)!).sort((a, b) => a.ang - b.ang);
  for (let i = 1; i < folhas.length; i++) assert.ok(Math.hypot(folhas[i].x - folhas[i - 1].x, folhas[i].y - folhas[i - 1].y) >= FOLGA * 0.8);
});
t("layout: filhos ficam dentro da fatia do pai e mais longe do centro", () => {
  const { layout, nos } = montarArvore(RAMOS, ctxDe("mage"));
  for (const x of nos) if (x.pai) { const p = layout.pos.get(x.pai)!, c = layout.pos.get(x.id)!, f = layout.fatia.get(x.pai)!; assert.ok(c.r > p.r); assert.ok(c.ang >= f.a0 - 1e-9 && c.ang <= f.a1 + 1e-9); }
});
t("combate: contagens por classe (armas, secundárias, 9 peças)", () => {
  for (const cls of CLASSES) {
    const nos = construirCombate(ctxDe(cls));
    const folhas = nos.filter((x) => !x.grupo);
    const armas = Object.values(WEAPON_TYPES).filter((w) => w.cls === cls).length;
    assert.equal(nos.filter((x) => x.pai === "combate:armas").length, armas);
    assert.equal(folhas.filter((x) => x.pai === "combate:secundarias").length, new Set(Object.values(ITEMS).filter((i) => i.kind === "offhand" && i.cls === cls).map((i) => i.id.replace(/_(junk|common|uncommon|rare|epic|legendary|mythic|ancestral)$/, ""))).size);
    for (const g of ["elmos", "peitorais", "botas"]) assert.equal(folhas.filter((x) => x.pai === `combate:${g}`).length, 3);
    assert.ok(new Set(nos.map((x) => x.id)).size === nos.length, "ids únicos");
  }
});
t("combate: nível, XP, bônus, requisito de grau e equipado vêm do estado do servidor", () => {
  const xp = profXpAcumulado(30) + 10;
  const ctx = ctxDe("warrior", { equip: { weapon: "montante_rare" }, prof: [profLinha("arma:montante", xp)] });
  const no = construirCombate(ctx).find((x) => x.id === "combate:arma:montante")!;
  assert.equal(no.nivel, 30); assert.equal(no.estado, "progresso"); assert.equal(no.equipado, true); assert.equal(no.xpNivel, 10);
  assert.ok(no.requisitos[0].includes("grau 2+"), no.requisitos[0]);
  assert.ok(no.linhas[0].startsWith("Bônus atual: +1,0"), no.linhas[0]); // 30 níveis × 0,035 + parcela das irmãs
  const fam = construirCombate(ctx).find((x) => x.id === "combate:armas")!.familia!;
  assert.ok(fam && fam.parcela === 0.2 && fam.porNivel === 0.007, JSON.stringify(fam)); // regra do shared: 20% de 0,035
  assert.ok(fam.soma >= 30 && Math.abs(fam.total - fam.soma * 0.007) < 0.001 && fam.max > fam.total);
  assert.ok(no.desbloqueios[0].includes("Tecla E"));
  assert.deepEqual(no.recompensas.map((r) => r.ok), [true, true, false, false, false]);
  const outra = construirCombate(ctx).find((x) => x.id === "combate:arma:espada_larga")!;
  assert.equal(outra.equipado, false); assert.equal(outra.estado, "disponivel"); assert.equal(outra.nivel, 1);
  assert.ok(outra.linhas[1].includes("irmãs")); assert.ok(outra.linhas[0] !== "Bônus atual: +0% de poder"); // recebe parcela das irmãs
});
t("combate: peça equipada oferece 3 opções de skill, a escolhida marcada", () => {
  const ctx = ctxDe("mage", { equip: { helmet: "mage_helmet_rare" }, slotEsc: JSON.stringify({ d: 2 }) });
  const no = construirCombate(ctx).find((x) => x.id === "combate:peca:mage_helmet")!;
  assert.equal(no.equipado, true); assert.equal(no.opcoes?.length, 3);
  assert.deepEqual(no.opcoes!.map((o) => o.ativa), [false, false, true]);
  assert.deepEqual(lerOpcaoSlot(no.opcoes![1].id), { slot: "d", i: 1 });
  assert.equal(lerOpcaoSlot("slot:x:1"), null); assert.equal(lerOpcaoSlot(opcaoSlot("f", 2))?.i, 2);
  assert.equal(construirCombate(ctxDe("mage")).find((x) => x.id === "combate:peca:mage_helmet")!.opcoes, undefined);
});
t("combate: nível 100 = completo, sem requisito de grau", () => {
  const no = construirCombate(ctxDe("archer", { prof: [profLinha("arma:arco_longo", profXpAcumulado(100))] })).find((x) => x.id === "combate:arma:arco_longo")!;
  assert.equal(no.estado, "completo"); assert.equal(no.xpProx, 0); assert.equal(progressoNo(no), 1); assert.ok(no.requisitos[0].includes("máximo"));
});
t("ramos futuros: o que falta é placeholder bloqueado e plugável", () => {
  const { nos, ramos } = montarArvore(RAMOS, ctxDe("warrior"));
  assert.equal(ramos[0].id, "combate"); assert.ok(ramos.length >= 5);
  assert.deepEqual(ramos.map((r) => r.id), ["combate", "profissoes", "talentos", "variacoes", "craft"]);
  assert.ok(!nos.some((x) => x.emBreve), "nenhum ramo em breve na 3C");
  assert.ok(ramoEmBreve("x", "X", "#fff", "Fase 9", "d", "estrela").construir(ctxDe("warrior"))[0].emBreve); // o helper de placeholder continua disponível para ramos futuros
  // trocar um placeholder por um provedor real não exige mexer no layout
  const real = { ramo: { id: "talentos", nome: "Talentos", cor: "#fff" }, construir: () => [{ id: "talentos", ramo: "talentos", pai: null, nome: "T", icone: "estrela", estado: "disponivel" as const, requisitos: [], recompensas: [], desbloqueios: [], linhas: [] }, { id: "t1", ramo: "talentos", pai: "talentos", nome: "T1", icone: "estrela", estado: "disponivel" as const, requisitos: [], recompensas: [], desbloqueios: [], linhas: [] }] };
  const r2 = montarArvore(RAMOS.map((p) => (p.ramo.id === "talentos" ? real : p)), ctxDe("warrior"));
  assert.ok(r2.layout.pos.has("t1"));
});
t("filtro: bloqueados, busca sem acento e ancestrais", () => {
  const { nos } = montarArvore(RAMOS, ctxDe("warrior"));
  const sem = filtrarNos(nos, { busca: "", mostrarBloqueados: false });
  assert.ok(!sem.visiveis.has("var:ultimate") && sem.visiveis.has("combate"));
  assert.ok(filtrarNos(nos, { busca: "", mostrarBloqueados: true }).visiveis.has("var:ultimate"));
  const b = filtrarNos(nos, { busca: "LAMINA runica", mostrarBloqueados: false });
  assert.ok(b.achados.has("combate:arma:lamina_runica") && b.visiveis.has("combate:armas") && b.visiveis.has("combate"));
  assert.equal(filtrarNos(nos, { busca: "zzzz", mostrarBloqueados: true }).achados.size, 0);
});
t("zoom/pan: limites de escala, ancoragem no cursor e culling", () => {
  const tela = { w: 800, h: 600 };
  const { layout } = montarArvore(RAMOS, ctxDe("warrior"));
  const v0 = centrarEm(0, 0, 1, tela);
  const v1 = zoomEm(v0, 1.5, 300, 200);
  const antes = { x: (300 - v0.x) / v0.k, y: (200 - v0.y) / v0.k }, depois = { x: (300 - v1.x) / v1.k, y: (200 - v1.y) / v1.k };
  assert.ok(Math.abs(antes.x - depois.x) < 1e-9 && Math.abs(antes.y - depois.y) < 1e-9);
  assert.equal(zoomEm(v0, 100, 0, 0).k, ZOOM_MAX); assert.equal(zoomEm(v0, 0.0001, 0, 0).k, ZOOM_MIN);
  const longe = limitarVista({ x: 1e6, y: -1e6, k: 1 }, layout.limites, tela);
  const c = { x: (tela.w / 2 - longe.x) / longe.k, y: (tela.h / 2 - longe.y) / longe.k };
  assert.ok(c.x <= layout.limites.maxX + 1e-6 && c.y >= layout.limites.minY - 1e-6);
  const perto = visiveis(layout.pos, centrarEm(0, 0, 2.5, tela), tela), todos = visiveis(layout.pos, centrarEm(0, 0, 0.3, tela), tela);
  assert.ok(perto.size < todos.size && todos.size === layout.pos.size);
});

// ---------------------------------------------------------------- Fase 3B: Profissões, Talentos e Variações
t("profissões: nível, XP, marcos e graus liberados vêm do XP do servidor", () => {
  const nos = construirProfissoes(ctxDe("warrior", { profissoesXp: { mineracao: 300 + 50 } }));
  assert.equal(nos.filter((x) => x.pai === "profissoes").length, 4);
  const m = nos.find((x) => x.id === "prof:mineracao")!;
  assert.equal(m.nivel, 2); assert.equal(m.max, 3); assert.equal(m.estado, "progresso"); assert.equal(m.xpNivel, 50); assert.equal(m.xpProx, 1500);
  assert.deepEqual(m.recompensas.map((r) => r.ok), [true, true, false]);
  assert.ok(m.requisitos[0].includes("1800"));
  assert.deepEqual(nos.filter((x) => x.pai === "prof:mineracao").map((x) => x.estado), ["completo", "completo", "bloqueado"]);
  assert.ok(nos.find((x) => x.id === "prof:mineracao:g3")!.requisitos[0].includes("nível 3"));
  const vazio = construirProfissoes(ctxDe("warrior")).find((x) => x.id === "prof:herborismo")!;
  assert.equal(vazio.nivel, 1); assert.equal(vazio.estado, "disponivel");
  assert.equal(construirProfissoes(ctxDe("warrior", { profissoesXp: { lenhador: 1800 } })).find((x) => x.id === "prof:lenhador")!.estado, "completo");
});
t("talentos: 12 talentos por classe, estados e botão de investir seguem as regras do shared", () => {
  for (const cls of CLASSES) {
    const nos = construirTalentos(ctxDe(cls, { nivel: 6, cidade: true }));
    assert.equal(nos.filter((x) => x.rank).length, 12);
    assert.equal(nos.filter((x) => x.pai === "talentos").length, 3);
    assert.equal(new Set(nos.map((x) => x.id)).size, nos.length);
  }
  const base = construirTalentos(ctxDe("warrior", { nivel: 6 }));
  const t1 = base.find((x) => x.id === opcaoTalento("g_cou_vida"))!, t2 = base.find((x) => x.id === opcaoTalento("g_cou_cura"))!;
  assert.equal(t1.estado, "disponivel"); assert.equal(t1.opcoes![0].desativada, false);
  assert.equal(t2.estado, "bloqueado"); assert.equal(t2.opcoes![0].desativada, true); assert.ok(t2.opcoes![0].motivo!.includes("Faltam 3"));
  assert.ok(base.find((x) => x.id === "talentos")!.subtitulo!.startsWith("1 ponto livre"));
  // sem ponto livre: tudo travado com motivo; nível baixo: raiz bloqueada
  const gasto = construirTalentos(ctxDe("warrior", { nivel: 6, talentosJson: JSON.stringify({ g_cou_vida: 1 }) }));
  const g1 = gasto.find((x) => x.id === opcaoTalento("g_cou_vida"))!;
  assert.equal(g1.nivel, 1); assert.equal(g1.estado, "progresso"); assert.equal(g1.opcoes![0].desativada, true); assert.ok(g1.opcoes![0].motivo!.includes("Sem pontos"));
  assert.equal(construirTalentos(ctxDe("warrior", { nivel: 3 })).find((x) => x.id === "talentos")!.estado, "bloqueado");
  // porta aberta: nível 2 do ramo libera com 3 pontos gastos
  const porta = construirTalentos(ctxDe("warrior", { nivel: 12, talentosJson: JSON.stringify({ g_cou_vida: 3 }) }));
  assert.equal(porta.find((x) => x.id === opcaoTalento("g_cou_cura"))!.opcoes![0].desativada, false);
  // máximo
  const max = construirTalentos(ctxDe("warrior", { nivel: 30, talentosJson: JSON.stringify({ g_cou_vida: 5 }) })).find((x) => x.id === opcaoTalento("g_cou_vida"))!;
  assert.equal(max.estado, "completo"); assert.equal(max.opcoes![0].desativada, true);
});
t("talentos: reset só na cidade, só com pontos gastos, custo cresce a cada reset", () => {
  const reset = (extra: Partial<ContextoArvore>) => construirTalentos(ctxDe("mage", { nivel: 10, ...extra })).find((x) => x.id === "talentos")!.opcoes!.find((o) => o.id === OPCAO_TALENTO_RESET)!;
  const gasto = JSON.stringify({ m_arc_dano: 2 });
  assert.equal(reset({ cidade: false, talentosJson: gasto }).desativada, true); assert.ok(reset({ cidade: false, talentosJson: gasto }).motivo!.includes("cidade"));
  assert.equal(reset({ cidade: true }).desativada, true);
  assert.equal(reset({ cidade: true, talentosJson: gasto }).desativada, false);
  assert.ok(reset({ cidade: true, talentosJson: gasto, talentosResets: 2 }).rotulo.includes("150"));
  assert.equal(lerOpcaoTalento(opcaoTalento("m_arc_dano")), "m_arc_dano"); assert.equal(lerOpcaoTalento("slot:d:1"), null);
});
t("variações: 4 habilidades × 3 variações, bloqueio por nível e por cidade com motivo", () => {
  for (const cls of CLASSES) {
    const nos = construirVariacoes(ctxDe(cls, { nivel: 40, cidade: true }));
    assert.equal(nos.filter((x) => x.pai === "variacoes").length, 4);
    assert.equal(nos.filter((x) => x.pai?.startsWith("var:") && x.pai !== "variacoes").length, 12);
    assert.equal(new Set(nos.map((x) => x.id)).size, nos.length);
  }
  const baixo = construirVariacoes(ctxDe("warrior", { nivel: 15, cidade: true }));
  assert.equal(baixo.find((x) => x.id === "var:skill1")!.estado, "disponivel"); assert.equal(baixo.find((x) => x.id === "var:skill2")!.estado, "bloqueado");
  const trava = baixo.find((x) => x.id === "var:skill2:w_cor_gelo")!;
  assert.equal(trava.estado, "bloqueado"); assert.equal(trava.opcoes![0].desativada, true); assert.ok(trava.opcoes![0].motivo!.includes("nível 20"));
  const fora = construirVariacoes(ctxDe("warrior", { nivel: 15, cidade: false })).find((x) => x.id === "var:skill1:w_inv_pesada")!;
  assert.equal(fora.opcoes![0].desativada, true); assert.ok(fora.opcoes![0].motivo!.includes("cidade"));
  assert.equal(construirVariacoes(ctxDe("warrior", { nivel: 5 })).find((x) => x.id === "variacoes")!.estado, "bloqueado");
});
t("variações: a ativa fica marcada e a troca usa o id de mensagem do painel antigo", () => {
  const nos = construirVariacoes(ctxDe("archer", { nivel: 25, cidade: true, variacoesJson: JSON.stringify({ skill1: "a_per_pesada", skill3: "a_chu_densa" }) }));
  const ativa = nos.find((x) => x.id === "var:skill1:a_per_pesada")!;
  assert.equal(ativa.equipado, true); assert.equal(ativa.opcoes![0].desativada, true); assert.equal(ativa.opcoes![0].ativa, true);
  assert.ok(nos.find((x) => x.id === "var:skill1")!.subtitulo!.includes("Flecha Pesada"));
  const outra = nos.find((x) => x.id === "var:skill1:a_per_gelada")!;
  assert.equal(outra.equipado, false); assert.equal(outra.opcoes![0].desativada, false);
  assert.equal(nos.find((x) => x.id === "var:skill3")!.estado, "bloqueado"); // E só no nível 30: a escolha guardada não vale
  const base = nos.find((x) => x.id === "var:skill1")!.opcoes!.find((o) => o.id === "var:skill1:base")!;
  assert.equal(base.ativa, false);
  assert.deepEqual(lerOpcaoVariacao(opcaoVariacao("skill2", null)), { slot: "skill2", id: null });
  assert.deepEqual(lerOpcaoVariacao(opcaoVariacao("ultimate", "a_sal_pesada")), { slot: "ultimate", id: "a_sal_pesada" });
  assert.equal(lerOpcaoVariacao("var:xx:base"), null);
});
t("árvore completa: layout sem sobreposição com os 4 ramos ligados, ids únicos e provedores sem ctx extra", () => {
  for (const cls of CLASSES) {
    const { nos, layout } = montarArvore(RAMOS, ctxDe(cls, { nivel: 50, cidade: true, profissoesXp: { mineracao: 100 } }));
    assert.equal(new Set(nos.map((x) => x.id)).size, nos.length);
    assert.equal(layout.pos.size, nos.length);
    for (const x of nos) if (x.pai) assert.ok(layout.pos.has(x.pai), `${x.id} sem pai`);
    const ps = [...layout.pos.values()];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) assert.ok(Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y) >= 48, `${cls}: nós ${i}/${j} muito perto`);
  }
});

// ---------------------------------------------------------------- 3C: craft, resumo, filtro de ação, celular
const inv = (itens: Record<string, number> = {}, tostoes = 0, obolos = 0, extra: Record<string, unknown> = {}) => ({ itens, tostoes, obolos, ...extra });
t("craft: nós por classe, ids únicos, todos ligados e estados por falta de nível/material", () => {
  for (const cls of CLASSES) {
    const nos = construirCraft(ctxDe(cls, { nivel: 1 }));
    assert.equal(new Set(nos.map((x) => x.id)).size, nos.length);
    assert.equal(nos[0].pai, null);
    const ids = new Set(nos.map((x) => x.id));
    for (const x of nos) if (x.pai) assert.ok(ids.has(x.pai), `${x.id} sem pai`);
    assert.equal(nos.filter((x) => x.pai === "craft:armas").length, familiasArma(cls).length);
    assert.equal(nos.filter((x) => x.pai === "craft:pecas" && x.id.startsWith("craft:set:")).length, 3);
    assert.ok(nos.some((x) => x.id === "craft:refino") && nos.some((x) => x.id === "craft:engaste") && nos.some((x) => x.id === "craft:desmontar"));
  }
});
t("craft: pronto só com nível, material e moeda; o texto diz o que falta (regras do shared)", () => {
  const fam = familiasArma("warrior")[0], r = receitaArma(fam, "common")!;
  const sem = construirCraft(ctxDe("warrior", { nivel: 50, inv: inv() })).find((x) => x.id === `craft:arma:${fam}`)!;
  assert.equal(sem.nivel, 0); assert.equal(sem.acao, undefined); assert.ok(sem.linhas[0].startsWith("✗ Comum: falta"), sem.linhas[0]);
  const com = construirCraft(ctxDe("warrior", { nivel: 50, inv: inv({ [MAT_FERRO]: r.mats[MAT_FERRO], [MAT_COURO]: r.mats[MAT_COURO], [MAT_ESSENCIA]: r.mats[MAT_ESSENCIA] }, r.tostoes) })).find((x) => x.id === `craft:arma:${fam}`)!;
  assert.ok(com.nivel! >= 1); assert.ok(com.acao); assert.ok(com.linhas[0].startsWith("✓ Comum"), com.linhas[0]);
  assert.equal(com.max, 6); assert.equal(com.rank, true);
  const baixo = situacaoReceita({ ...r, minLevel: 40 }, 5, inv({ [MAT_FERRO]: 99, [MAT_COURO]: 99, [MAT_ESSENCIA]: 99 }, 9999));
  assert.equal(baixo.ok, false); assert.ok(baixo.faltas[0].includes("nível 40"));
  assert.ok(custoTexto(r).includes("Ferro Bruto"));
});
t("craft: atalho da Ferreira só habilita perto da Brasa e traz motivo quando longe", () => {
  const longe = construirCraft(ctxDe("mage")).find((x) => x.id === "craft")!.opcoes![0];
  assert.equal(longe.id, OPCAO_FERREIRA); assert.equal(longe.desativada, true); assert.ok(longe.motivo!.includes("Brasa"));
  const perto = construirCraft(ctxDe("mage", { pertoFerreira: true })).find((x) => x.id === "craft")!.opcoes![0];
  assert.equal(perto.desativada, false);
});
t("craft: refino, engaste e conserto leem o equipamento vestido; desmontar lista as raridades", () => {
  const id = "montante_rare", def = ITEMS2[id];
  const nos = construirCraft(ctxDe("warrior", { equip: { weapon: id }, inv: inv({ [MAT_FERRO]: 10 }, 5000, 3, { equipRf: { weapon: 2 }, equipGm: { weapon: ["forca"] }, equipDu: { weapon: 10 } }) }));
  const ref = nos.find((x) => x.id === "craft:refino")!;
  assert.equal(ref.nivel, 2); assert.equal(ref.max, 5); assert.ok(ref.linhas[0].includes(def.name)); assert.ok(ref.acao, "ferro e tostões bastam para o passo +3");
  const eng = nos.find((x) => x.id === "craft:engaste")!; assert.ok(eng.nivel! === 1 && eng.max! >= 2, `${eng.nivel}/${eng.max}`);
  const con = nos.find((x) => x.id === "craft:conserto")!; assert.ok(con.acao && con.linhas[0].includes("10%"));
  assert.equal(nos.find((x) => x.id === "craft:desmontar")!.linhas.length, 9);
  const vazio = construirCraft(ctxDe("warrior")).find((x) => x.id === "craft:refino")!; assert.equal(vazio.estado, "bloqueado"); assert.ok(vazio.linhas[0].includes("Nada equipado"));
});
t("craft: materiais mostram onde conseguir (coleta, drops, desmontar)", () => {
  assert.ok(ondeObter(MAT_FERRO).some((x) => x.includes("Desmontar")));
  assert.ok(ondeObter(COIN_IRON.id).length > 0 && ondeObter(COIN_OBOL.id).length > 0);
  const nos = construirCraft(ctxDe("warrior", { inv: inv({ [MAT_FERRO]: 4 }) }));
  const f = nos.find((x) => x.id === `craft:mat:${MAT_FERRO}`)!; assert.equal(f.estado, "progresso"); assert.ok(f.subtitulo!.includes("4"));
});
t("resumo: poder, arma favorita, próximos marcos e pendências", () => {
  const ctx = ctxDe("warrior", { nivel: 20, poder: 1234, prof: [profLinha("arma:montante", profXpAcumulado(24) + 5), profLinha("arma:espada_larga", profXpAcumulado(10))], inv: inv() });
  const { nos } = montarArvore(RAMOS, ctx);
  assert.equal(armaFavorita(nos)!.id, "combate:arma:montante");
  const prox = marcosProximos(nos); assert.ok(prox.length > 0 && prox[0].no.id === "combate:arma:montante" && prox[0].nivel === 25 && prox[0].faltam === 1);
  const r = construirResumo(ctx, nos);
  assert.ok(r.linhas[0].includes("1.234") && r.linhas[1].includes("Montante") || r.linhas[1].includes("favorita"));
  assert.ok(r.linhas.some((l) => l.startsWith("O que dá para fazer")), "talento livre aparece como pendência");
  assert.equal(proximoMarco({ recompensas: [], nivel: 3, estado: "progresso" }), null);
  const vazio = construirResumo(ctxDe("mage"), montarArvore(RAMOS, ctxDe("mage")).nos); assert.ok(vazio.linhas[1].includes("ainda não"));
});
t("marcos novos: só aparecem acima do último visto", () => {
  const ctx = ctxDe("warrior", { prof: [profLinha("arma:montante", profXpAcumulado(30))] });
  const { nos } = montarArvore(RAMOS, ctx);
  assert.ok(marcosNovos(nos, {}).has("combate:arma:montante"));
  assert.ok(!marcosNovos(nos, { "combate:arma:montante": 25 }).has("combate:arma:montante"));
  assert.ok(!marcosNovos(nos, {}).has("combate:arma:espada_larga"), "marco 1 não conta como novo");
});
t("filtro 'evoluir agora': só nós com ação e seus ancestrais", () => {
  const { nos } = montarArvore(RAMOS, ctxDe("warrior", { nivel: 20, inv: inv() }));
  const f = filtrarNos(nos, { busca: "", mostrarBloqueados: true, soAcao: true });
  assert.ok(f.visiveis.has("talentos"), "talento livre"); assert.ok(f.visiveis.size < nos.length);
  const comAcao = nos.filter((x) => x.acao); for (const x of comAcao) assert.ok(f.visiveis.has(x.id));
  const nada = filtrarNos(montarArvore(RAMOS, ctxDe("warrior", { nivel: 1, inv: inv() })).nos.filter((x) => !x.acao), { busca: "", mostrarBloqueados: true, soAcao: true });
  assert.equal(nada.visiveis.size, 0);
});
t("celular: escala inicial nunca abaixo de 0,7 em telas pequenas e árvore completa segue sem sobreposição", () => {
  for (const [w, h] of [[375, 812], [412, 915], [812, 375], [640, 360]]) assert.ok(escalaInicial({ w, h }) >= 0.7, `${w}x${h}`);
  assert.ok(escalaInicial({ w: 1280, h: 800 }) <= 1.1);
  for (const cls of CLASSES) {
    const { nos, layout } = montarArvore(RAMOS, ctxDe(cls, { nivel: 60, cidade: true, inv: inv() }));
    assert.equal(layout.pos.size, nos.length);
    const ps = [...layout.pos.values()];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) assert.ok(Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y) >= 48, `${cls}: ${i}/${j}`);
  }
});
console.log(`${n} testes ok`);
