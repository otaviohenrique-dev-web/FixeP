// Simulador de builds V2: usa o modelo real de slots, é determinístico (semente fixa) e respeita as regras de efeitos.ts.
// Uso (a partir de packages/server): npx tsx test/simulacao-builds.unit.ts
import { resolverBuild, simular, tempoParaMatar, lutar, mulberry32, CENARIOS, type Baselines } from "../../shared/src/simulador_builds";
import { BUILDS_RECOMENDADAS, buildsNeutrasPorArma, testesDeVariacao } from "../../shared/src/simulador_builds_dados";
import { slotAction, ARMA_E, opcoesDoSet, SLOT_IDS } from "../../shared/src/slots";
import { VARIACOES } from "../../shared/src/variacoes";
import { PLAYABLE_CLASSES, CLASS_DEFS } from "../../shared/src/index";

let falhas = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };

const rec = (id: string) => resolverBuild(BUILDS_RECOMENDADAS.find((b) => b.id === id)!);
const base: Baselines = {
  warrior: { solo: rec("war_solo"), pvp1: rec("war_pvp1"), pvp5: rec("war_pvp5") },
  archer: { solo: rec("arc_solo"), pvp1: rec("arc_pvp1"), pvp5: rec("arc_pvp5") },
  cleric: { solo: rec("cle_solo"), pvp1: rec("cle_pvp1"), pvp5: rec("cle_pvp5") },
  mage: { solo: rec("mag_solo"), pvp1: rec("mag_pvp1"), pvp5: rec("mag_pvp5") },
};

console.log("== Builds: o modelo real de slots (sem loadout paralelo)");
check("4 builds por classe + 2 alternativas de Q do Clérigo", PLAYABLE_CLASSES.every((c) => BUILDS_RECOMENDADAS.filter((b) => b.cls === c).length >= 4) && BUILDS_RECOMENDADAS.length === 18);
for (const b of BUILDS_RECOMENDADAS) {
  const f = resolverBuild(b); // lança se algum slot ficar vazio ou a skill não for opção da peça
  const e = f.slots.e!.key;
  check(`${b.id}: 7 slots; E = a da arma (${e})`, SLOT_IDS.every((s) => f.slots[s]) && e === ARMA_E[b.arma].skill);
  const op = (s: "d" | "r" | "f") => opcoesDoSet(b.cls, s, b.set ?? "s1").some((o) => o.skill === f.slots[s]!.key);
  check(`${b.id}: D/R/F são opções reais de OPCOES_PECA`, op("d") && op("r") && op("f"));
}
{
  const f = rec("cle_grupo"), g = rec("cle_grupo_area");
  check("Q alternativo do Clérigo: Cura Focada vs Cura em Área", f.slots.q!.def.kind === "healFocus" && g.slots.q!.def.kind === "healAoe");
  const semVar = slotAction("cleric", "e", { weapon: "cajado_sagrado_epic" }, {}, 0, []);
  check("slotAction resolve a E do Cajado Sagrado", semVar?.key === "ultimate");
}
check("variações: toda variação de E tem uma arma que a usa", VARIACOES.filter((v) => v.slot === "e").every((v) => Object.values(ARMA_E).some((o) => o.skill === v.acao)));
{
  const t = testesDeVariacao("mage").find((x) => x.variacaoId === "m_cad_forte")!;
  const a = resolverBuild(t.base), b = resolverBuild(t.comVariacao);
  check("variação de E altera a E da arma equipada (Cadeia Forte: +4 de dano)", b.slots.e!.def.dmg! > a.slots.e!.def.dmg!, `${a.slots.e!.def.dmg} -> ${b.slots.e!.def.dmg}`);
  const q = testesDeVariacao("cleric").find((x) => x.variacaoId === "c_cur_abencoada" && x.comVariacao.qMode === 1)!;
  const qa = resolverBuild(q.base), qb = resolverBuild(q.comVariacao);
  check("com a Cura Focada a variação do Q (da Cura em Área) não vale", qa.slots.q!.def.heal === qb.slots.q!.def.heal);
}
check("armas neutras: uma por arma das 4 classes (13)", PLAYABLE_CLASSES.reduce((n, c) => n + buildsNeutrasPorArma(c).length, 0) === 13);

console.log("\n== Determinismo (semente fixa)");
{
  const r = mulberry32(42), s = mulberry32(42);
  check("PRNG igual para a mesma semente", [r(), r(), r()].join() === [s(), s(), s()].join());
  for (const c of CENARIOS) {
    const h = rec("war_pvp5");
    const a = simular(c, h, base, 3), b = simular(c, h, base, 3);
    check(`${c}: duas execuções dão o mesmo resultado`, JSON.stringify(a) === JSON.stringify(b));
  }
  const k1 = tempoParaMatar(rec("mag_solo"), base, 2), k2 = tempoParaMatar(rec("mag_solo"), base, 2);
  check("tempo para matar é determinístico", JSON.stringify(k1) === JSON.stringify(k2));
}

console.log("\n== Regras reais de controle e métricas");
{
  // dois guerreiros: a resistência progressiva limita o controle aplicado; a eficiência do CC em jogador fica abaixo de 100%
  const m = simular("pvp_5x5", rec("cle_pvp5"), base, 4);
  check("Clérigo 5x5: aplica controle (Compressor) e há cura efetiva", m.ccEfS > 0 && m.hps > 0);
  check("Clérigo 5x5: eficiência do controle ≤ 100%", m.ccEficiencia <= 1.0001);
  const chefe = lutar([rec("war_solo")], [], { pve: { kind: "crypt_lord", n: 1 }, tanqueDummy: true, curandeiroRef: true, duracao: 60, semente: 7 });
  check("chefe: o herói causa dano e o controle é reduzido por BOSS_CC_RESIST", chefe.ags[0].est.dano > 0 && (chefe.ags[0].est.ccNominal === 0 || chefe.ags[0].est.ccEf < chefe.ags[0].est.ccNominal));
  const ps = simular("pve_solo", rec("war_solo"), base, 3);
  check("PvE solo: DPS, acerto e custo positivos", ps.dps > 0 && ps.acerto > 0.5 && ps.custoPs > 0);
  const cura = simular("pvp_5x5", rec("cle_pvp5"), base, 3);
  const guer = simular("pvp_5x5", rec("war_pvp5"), base, 3);
  check("cura efetiva do Clérigo > a do Guerreiro", cura.hps > guer.hps);
  check("índice e métricas finitos em todas as builds e cenários", BUILDS_RECOMENDADAS.every((b) => CENARIOS.every((c) => { const m = simular(c, resolverBuild(b), base, 1); return [m.dps, m.hps, m.ccEfS, m.acerto, m.custoPs, m.indice].every(Number.isFinite); })));
  check("classe do herói tem recurso e regen reais", PLAYABLE_CLASSES.every((c) => CLASS_DEFS[c].resource.max > 0));
}
if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log("\nTudo certo.");
