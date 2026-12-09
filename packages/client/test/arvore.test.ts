// Testes puros (sem DOM) do motor da Árvore do Destino: layout, zoom/pan, culling, filtro e ramo Combate.
import assert from "node:assert/strict";
import { WEAPON_TYPES, ITEMS, profLinha, profXpAcumulado, type CharClass } from "@frixep/shared";
import { layoutRadial, limitarVista, zoomEm, visiveis, filtrarNos, montarArvore, centrarEm, FOLGA, ZOOM_MAX, ZOOM_MIN, progressoNo, type ContextoArvore } from "../src/arvore/modelo";
import { RAMOS } from "../src/arvore/ramos";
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
  assert.ok(no.linhas[0].startsWith("Bônus atual: +6"), no.linhas[0]); // 30 níveis × 0,2 + parcela das irmãs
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
t("ramos futuros: placeholders bloqueados e plugáveis", () => {
  const { nos, ramos } = montarArvore(RAMOS, ctxDe("warrior"));
  assert.equal(ramos[0].id, "combate"); assert.ok(ramos.length >= 5);
  for (const r of ramos.slice(1)) { const n = nos.find((x) => x.id === r.id)!; assert.equal(n.estado, "bloqueado"); assert.equal(n.emBreve, true); }
  // trocar um placeholder por um provedor real não exige mexer no layout
  const real = { ramo: { id: "talentos", nome: "Talentos", cor: "#fff" }, construir: () => [{ id: "talentos", ramo: "talentos", pai: null, nome: "T", icone: "estrela", estado: "disponivel" as const, requisitos: [], recompensas: [], desbloqueios: [], linhas: [] }, { id: "t1", ramo: "talentos", pai: "talentos", nome: "T1", icone: "estrela", estado: "disponivel" as const, requisitos: [], recompensas: [], desbloqueios: [], linhas: [] }] };
  const r2 = montarArvore(RAMOS.map((p) => (p.ramo.id === "talentos" ? real : p)), ctxDe("warrior"));
  assert.ok(r2.layout.pos.has("t1"));
});
t("filtro: bloqueados, busca sem acento e ancestrais", () => {
  const { nos } = montarArvore(RAMOS, ctxDe("warrior"));
  const sem = filtrarNos(nos, { busca: "", mostrarBloqueados: false });
  assert.ok(!sem.visiveis.has("craft") && sem.visiveis.has("combate"));
  assert.ok(filtrarNos(nos, { busca: "", mostrarBloqueados: true }).visiveis.has("craft"));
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
console.log(`${n} testes ok`);
