// Simulador de balanceamento das builds V2. Uso (raiz): npx tsx scripts/simular-builds-v2.ts [--escrever]   (--escrever grava docs/SIMULACAO_BUILDS_V2.md)
import { writeFileSync } from "node:fs";
import { CLASS_DEFS } from "../packages/shared/src/index";
import { CENARIOS, CLASSES, PREMISSAS, resolverBuild, simular, tempoParaMatar, type Baselines, type BuildSim, type Cenario, type Ficha, type Metricas, type TempoParaMatar } from "../packages/shared/src/simulador_builds";
import { BUILDS_RECOMENDADAS, buildsNeutrasPorArma, testesDeVariacao } from "../packages/shared/src/simulador_builds_dados";
import { gerarRelatorio, type Dados } from "./relatorio-builds-v2";

const rec = (id: string) => { const b = BUILDS_RECOMENDADAS.find((x) => x.id === id); if (!b) throw new Error(id); return resolverBuild(b); };
const base: Baselines = {
  warrior: { solo: rec("war_solo"), pvp1: rec("war_pvp1"), pvp5: rec("war_pvp5") },
  archer: { solo: rec("arc_solo"), pvp1: rec("arc_pvp1"), pvp5: rec("arc_pvp5") },
  cleric: { solo: rec("cle_solo"), pvp1: rec("cle_pvp1"), pvp5: rec("cle_pvp5") },
  mage: { solo: rec("mag_solo"), pvp1: rec("mag_pvp1"), pvp5: rec("mag_pvp5") },
};

const roda = (b: BuildSim, cens: readonly Cenario[]) => { const f = resolverBuild(b); const out = {} as Record<Cenario, Metricas>; for (const c of cens) out[c] = simular(c, f, base); return { f, m: out }; };

const dados: Dados = { recomendadas: [], neutras: [], variacoes: [], ttk: {}, slotsVazios: [] };
for (const b of BUILDS_RECOMENDADAS) {
  const { f, m } = roda(b, CENARIOS);
  dados.recomendadas.push({ b, f, m });
  dados.ttk[b.id] = tempoParaMatar(f, base);
}
for (const cls of CLASSES) for (const b of buildsNeutrasPorArma(cls)) { const { f, m } = roda(b, ["pve_solo", "chefe", "pvp_1x1"]); dados.neutras.push({ b, f, m }); }
for (const cls of CLASSES) for (const t of testesDeVariacao(cls)) {
  const a = roda(t.base, ["pve_solo", "pvp_1x1"]), c = roda(t.comVariacao, ["pve_solo", "pvp_1x1"]);
  dados.variacoes.push({ t, base: a.m, com: c.m, defBase: a.f.slots, defCom: c.f.slots });
}
dados.sens = {};
for (const x of dados.recomendadas) { // sensibilidade da vitória em PvP 1x1 à premissa de acerto
  const v = (k: number) => { PREMISSAS.acertoPvp = k; const r = simular("pvp_1x1", x.f, base).vitoria; PREMISSAS.acertoPvp = 1; return r; };
  dados.sens[x.b.id] = { baixo: v(0.8), alto: v(1.2) };
}
// ruído: a mesma build neutra simulada com dois conjuntos de sementes disjuntos (cada |Δ| abaixo é só acaso)
{
  const ruido: number[] = [];
  for (const cls of CLASSES) for (const b of buildsNeutrasPorArma(cls)) {
    const f = resolverBuild(b);
    for (const c of ["pve_solo", "pvp_1x1"] as const) {
      PREMISSAS.deslocSemente = 0; const x = simular(c, f, base).indice;
      PREMISSAS.deslocSemente = 500; const y = simular(c, f, base).indice;
      PREMISSAS.deslocSemente = 0; ruido.push(Math.abs(y / x - 1) * 100);
    }
  }
  dados.ruido = ruido.sort((a, b) => a - b);
}
void CLASS_DEFS; void ({} as Ficha); void ({} as TempoParaMatar);
const md = gerarRelatorio(dados);
if (process.argv.includes("--escrever")) { writeFileSync("docs/SIMULACAO_BUILDS_V2.md", md); console.log("docs/SIMULACAO_BUILDS_V2.md escrito"); } else console.log(md);
