import { CLASS_DEFS } from "../packages/shared/src/index";
import { WEAPON_TYPES } from "../packages/shared/src/items";
import { ARMA_E } from "../packages/shared/src/slots";
import { CENARIOS, CLASSES, DT, GCD_S, SEMENTES, SIM_NIVEL, SIM_RARIDADE, SIM_SET, type Cenario, type Ficha, type Metricas, type TempoParaMatar } from "../packages/shared/src/simulador_builds";
import type { BuildRec, VarTeste } from "../packages/shared/src/simulador_builds_dados";

type Ms = Partial<Record<Cenario, Metricas>>;
export interface Dados {
  recomendadas: { b: BuildRec; f: Ficha; m: Ms }[];
  neutras: { b: { id: string; cls: string; nome: string; arma: string }; f: Ficha; m: Ms }[];
  variacoes: { t: VarTeste; base: Ms; com: Ms; defBase: Ficha["slots"]; defCom: Ficha["slots"] }[];
  ttk: Record<string, TempoParaMatar>;
  slotsVazios: string[];
  ruido?: number[];
  sens?: Record<string, { baixo: number; alto: number }>;
}

const CLS_NOME: Record<string, string> = { warrior: "Guerreiro", archer: "Arqueiro", cleric: "Clérigo", mage: "Mago" };
const CEN_NOME: Record<Cenario, string> = { pve_solo: "PvE solo", chefe: "Chefe", pvp_1x1: "PvP 1x1", pvp_5x5: "PvP 5x5" };
const n1 = (x: number) => x.toFixed(1).replace(".", ",");
const n0 = (x: number) => Math.round(x).toString();
const n2 = (x: number) => x.toFixed(2).replace(".", ",");
const pc = (x: number) => `${Math.round(x * 100)}%`;
const tab = (cab: string[], linhas: string[][]) => [`| ${cab.join(" | ")} |`, `|${cab.map((_, i) => (i === 0 ? "---" : "---:")).join("|")}|`, ...linhas.map((l) => `| ${l.join(" | ")} |`)].join("\n");
const mediana = (xs: number[]) => { const s = xs.slice().sort((a, b) => a - b); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

const skillNome = (f: Ficha, s: "q" | "w" | "e" | "d" | "r" | "f") => f.slots[s]!.def.name;

export function gerarRelatorio(d: Dados): string {
  const o: string[] = [];
  const P = (...x: string[]) => o.push(...x);
  P("# Simulação de balanceamento das builds V2", "",
    `> Gerado por \`npx tsx scripts/simular-builds-v2.ts --escrever\` (determinístico: ${SEMENTES} sementes fixas por cenário; mesmo código = mesmos números). Motor: [packages/shared/src/simulador_builds.ts](../packages/shared/src/simulador_builds.ts); builds: [simulador_builds_dados.ts](../packages/shared/src/simulador_builds_dados.ts); teste: \`packages/server/test/simulacao-builds.unit.ts\`. Os números são exploratórios: usam as builds e conjuntos da revisão atual; confirme decisões de balanceamento no combate real.`, "");
  P("## 1. Método", "",
    `- **Modelo real de slots.** Cada build é resolvida por \`slotAction\` (Q/W fixos, **E da arma equipada** via \`ARMA_E\`, **D/R/F** pelas opções da peça e do conjunto, **Q alternativo** do Clérigo por \`qMode\`, **variações** por \`modificadoresDaEscolha\`), com equipamento real: arma ${SIM_RARIDADE} do tipo, peças do conjunto declarado na build (as neutras usam \`${SIM_SET}\`), mão secundária da build e \`gearBonuses\` + \`effectiveAction\` (kit da arma, recarga, custo). Nível ${SIM_NIVEL}. Se algum slot ficasse vazio, o simulador lançaria erro (nenhum ficou).`,
    `- **Regras de controle reais** de \`efeitos.ts\`: resistência progressiva por alvo em jogadores (100/50/25/0% em ${12} s, contador de controle separado do de deslocamento), raiz máxima de ${2} s em jogador (\`rootPvpS\` quando menor), tetos de lentidão (50%) e de quebra (20%), "maior valor sem soma" para guarda e bônus de grupo (\`combinarMaior\`), \`BOSS_CC_RESIST\` nos chefes e cópia do Duplo Arcano a \`DUPLO_COPIA_PVP\`. Cura Focada acumula como no servidor; Martelo Sagrado cura por % do dano efetivo com teto de alvos.`,
    `- **Abstração (limitações).** Sem posição: o acerto é uma probabilidade por tipo de habilidade (PvE: corpo a corpo 95%, projétil 85%, chuva 80%, armadilha 75%...; PvP: corpo a corpo 70%, projétil 60%, chuva 45%, armadilha 40%, cadeia 85%...), melhor contra alvo atordoado e levemente melhor contra raiz/lentidão. Mobilidade pura (Piscar, corridas, Rastro, Passo Sagrado, Pés Alados) e o Rolamento/Passo (fora a janela de invulnerabilidade) **não são medidos**. IA gananciosa por prioridade de slot (R, D, F, E, W, Q, básico), intervalo de ${n1(GCD_S)} s entre habilidades, passo de ${n1(DT)} s, foco de dano no inimigo de menor vida, auras e curas atingem os ${3} aliados mais feridos.`,
    `- **Cenários.** *PvE solo*: herói contra 2 esqueletos nível ${SIM_NIVEL} sempre repostos, 120 s; se morre, volta com tudo (conta como morte) para o DPS sustentado não ser truncado. *Chefe*: Soberano das Catacumbas (vida ${n0(CLASS_DEFS.warrior.maxHp)}-base do jogo, dano de grupo ×1, fúria por tempo e pancada de área) com um tanque de referência e, se o herói não é Clérigo, um curandeiro de referência de 45 vida/s; 300 s. *PvP 1x1*: o herói enfrenta a build de PvP solo das 4 classes (inclui o espelho), 120 s. *PvP 5x5*: Guerreiro + Clérigo + 2 Arqueiros + Mago contra a mesma composição; o herói substitui o membro da sua classe (os outros usam as builds de PvP 5x5 recomendadas), 150 s.`,
    `- **Métricas.** DPS sustentado = dano causado / tempo vivo. Cura efetiva = vida realmente recuperada (descontando excesso) / tempo vivo (inclui cura em aliados). Tempo sob controle = segundos de atordoamento/raiz/puxão **realmente aplicados** (já com a resistência progressiva e a redução de chefe) por segundo vivo; lentidão é medida à parte. Acerto = habilidades de dano que acertaram ao menos um alvo / usadas (exclui o básico). Custo = recurso gasto por segundo; "sem recurso" = % do tempo em que uma habilidade pronta não saiu por falta de recurso. **Índice de contribuição** = DPS + cura efetiva/s + (controle + 0,5·lentidão) × (vida de um alvo de referência / 10): usado só para comparar builds da MESMA classe.`, "");

  // ---- builds
  P("## 2. Builds simuladas (revisão por equipamento)", "");
  P(tab(["Build", "Foco", "Arma (E)", "Mão sec.", "Q", "W", "E", "D", "R", "F"], d.recomendadas.map(({ b, f }) => [b.nome, b.foco, `${WEAPON_TYPES[b.arma].name}`, b.offhand ?? "—", skillNome(f, "q"), skillNome(f, "w"), skillNome(f, "e"), skillNome(f, "d"), skillNome(f, "r"), skillNome(f, "f")])), "");

  // ---- tabelas por cenário
  const porClasse = (cls: string) => d.recomendadas.filter((x) => x.b.cls === cls);
  const sec = (num: number, c: Cenario, cab: string[], lin: (m: Metricas, x: Dados["recomendadas"][number]) => string[]) => {
    P(`## ${num}. ${CEN_NOME[c]}`, "");
    for (const cls of CLASSES) { P(`**${CLS_NOME[cls]}**`, ""); P(tab(["Build", ...cab], porClasse(cls).map((x) => [x.b.nome, ...lin(x.m[c]!, x)])), ""); }
  };
  sec(3, "pve_solo", ["DPS", "Cura ef./s", "Controle s/s", "Lentidão s/s", "Acerto hab.", "Custo/s", "Sem recurso", "Abates/min", "Mortes/min", "Dano rec./abate"],
    (m) => [n0(m.dps), n1(m.hps), n2(m.ccEfS), n2(m.lentoS), pc(m.acerto), n1(m.custoPs), `${n0(m.semRecursoPct)}%`, n1(m.abatesMin), n1(m.mortesMin), n0(m.recebidoPorAbate)]);
  sec(4, "chefe", ["DPS", "Cura ef./s", "Controle s/s", "Lentidão s/s", "Acerto hab.", "Custo/s", "Sem recurso", "Herói sobrevive e mata (300 s)"],
    (m) => [n0(m.dps), n1(m.hps), n2(m.ccEfS), n2(m.lentoS), pc(m.acerto), n1(m.custoPs), `${n0(m.semRecursoPct)}%`, pc(m.vitoria)]);
  sec(5, "pvp_1x1", ["DPS", "Cura ef./s", "Controle aplicado s/s", "Controle sofrido s/s", "Eficiência do CC", "Acerto hab.", "Custo/s", "Sem recurso", "Vitória"],
    (m) => [n1(m.dps), n1(m.hps), n2(m.ccEfS), n2(m.ccSofridoS), pc(m.ccEficiencia), pc(m.acerto), n1(m.custoPs), `${n0(m.semRecursoPct)}%`, pc(m.vitoria)]);
  sec(6, "pvp_5x5", ["DPS", "Cura ef./s", "Controle aplicado s/s", "Controle sofrido s/s", "Eficiência do CC", "Acerto hab.", "Custo/s", "Sem recurso", "Herói vivo no fim", "Vitória do time"],
    (m) => [n1(m.dps), n1(m.hps), n2(m.ccEfS), n2(m.ccSofridoS), pc(m.ccEficiencia), pc(m.acerto), n1(m.custoPs), `${n0(m.semRecursoPct)}%`, pc(m.sobrevivencia), pc(m.vitoria)]);

  // ---- tempo para matar
  P("## 7. Tempo para matar alvos de referência (s, sem retaliação)", "",
    `Mob = 1 esqueleto nível ${SIM_NIVEL}; matilha = 4 esqueletos; chefe = Soberano das Catacumbas (teto 600 s); PvP = um guerreiro de PvP 5x5 parado (sem esquiva, com redução de dano da armadura; teto 120 s).`, "");
  for (const cls of CLASSES) { P(`**${CLS_NOME[cls]}**`, ""); P(tab(["Build", "Mob", "Matilha (4)", "Chefe", "Alvo PvP"], porClasse(cls).map((x) => { const t = d.ttk[x.b.id]; return [x.b.nome, n1(t.mob), n1(t.matilha), n0(t.chefe), n1(t.pvp)]; })), ""); }

  // ---- outliers
  P("## 8. Outliers (índice de contribuição vs. mediana da classe)", "",
    "Razão = índice da build / mediana do índice das builds da MESMA classe no mesmo cenário. Limiares: **forte demais > 1,5x**, **fraca demais < 0,6x**. Duas populações: as builds recomendadas (algumas foram desenhadas para outro cenário; ficar abaixo no cenário alheio é esperado) e as armas neutras (mesmas peças D/R/F, sem mão secundária: isola a E e o kit da arma).", "");
  const outl: string[][] = [];
  const razoes = (pop: { b: { nome: string; cls: string }; m: Ms }[], rotulo: string, cens: Cenario[]) => {
    const linhas: string[][] = [];
    for (const cls of CLASSES) {
      const g = pop.filter((x) => x.b.cls === cls);
      const cel: Record<string, number[]> = {};
      for (const c of cens) cel[c] = g.map((x) => x.m[c]!.indice);
      for (const x of g) {
        const rs = cens.map((c) => x.m[c]!.indice / mediana(cel[c]));
        linhas.push([CLS_NOME[cls], x.b.nome, ...rs.map((r) => `${n2(r)}${r > 1.5 ? " ⚠ forte" : r < 0.6 ? " ⚠ fraca" : ""}`)]);
        rs.forEach((r, i) => { if (r > 1.5 || r < 0.6) outl.push([rotulo, CLS_NOME[cls], x.b.nome, CEN_NOME[cens[i]], n2(r), r > 1.5 ? "forte demais" : "fraca demais"]); });
      }
    }
    return tab(["Classe", "Build", ...cens.map((c) => CEN_NOME[c])], linhas);
  };
  P("**Builds recomendadas**", "", razoes(d.recomendadas, "recomendada", [...CENARIOS]), "");
  P("**Armas neutras (E + kit)**", "", razoes(d.neutras, "arma neutra", ["pve_solo", "chefe", "pvp_1x1"]), "");
  P("**Resumo dos outliers (>1,5x ou <0,6x)**", "", outl.length ? tab(["População", "Classe", "Build", "Cenário", "Razão", "Veredito"], outl) : "Nenhuma build ficou fora da faixa 0,6x–1,5x.", "");

  // ---- armas e E
  P("## 9. Armas e E (builds neutras)", "");
  for (const cls of CLASSES) {
    P(`**${CLS_NOME[cls]}**`, "");
    P(tab(["Arma", "E", "DPS solo", "Cura/s solo", "DPS chefe", "Controle s/s PvP", "Vitória 1x1"], d.neutras.filter((x) => x.b.cls === cls).map((x) => [x.b.nome.replace(" (neutra)", ""), skillNome(x.f, "e"), n0(x.m.pve_solo!.dps), n1(x.m.pve_solo!.hps), n0(x.m.chefe!.dps), n2(x.m.pvp_1x1!.ccEfS), pc(x.m.pvp_1x1!.vitoria)])), "");
  }
  void ARMA_E;

  // ---- variações
  P("## 10. Variações (Q, W e E por arma) contra a base", "",
    "Cada variação é comparada com a mesma build sem ela (peças neutras; a E usa a arma que tem a skill da variação). «Valor da skill» = dano + cura efetiva + controle (ponderado como o índice) causados SÓ por aquele slot, por segundo; é a medida certa para uma variação, porque o índice total dilui uma E de 20–40 s. Marcadas: **inerte** (|Δ| < 1% nos dois cenários) e **grande** (|Δ| > 25%, limite de projeto de `variacoes.ts`). «Inerte» em variações de área (raio) ou de duração costuma ser limitação do modelo (sem posição, o raio só muda a contagem de alvos em 5x5), não defeito da variação.", "");
  const slotDe = (v: Dados["variacoes"][number]) => (v.t.slot === "e" ? "e" : v.t.slot === "skill1" ? "q" : "w");
  const varLin = d.variacoes.map((v) => {
    const sl = slotDe(v), g = (m: Ms, c: Cenario) => m[c]!.slot[sl].valor, dm = (c: Cenario) => (g(v.com, c) / Math.max(1e-9, g(v.base, c)) - 1) * 100;
    const dp = dm("pve_solo"), dv = dm("pvp_1x1");
    const di = (v.com.pve_solo!.indice / v.base.pve_solo!.indice - 1) * 100;
    const ev = Math.abs(dp) < 1 && Math.abs(dv) < 1 ? "inerte" : Math.abs(dp) > 25 || Math.abs(dv) > 25 ? "grande" : "";
    const sg = (x: number) => `${x >= 0 ? "+" : ""}${n1(x)}%`;
    return { linha: [CLS_NOME[v.t.base.cls], v.t.slot === "e" ? `E (${WEAPON_TYPES[v.t.base.arma].name})` : v.t.slot === "skill1" ? "Q" : "W", v.t.nome, sg(dp), sg(dv), sg(di), ev] };
  });
  P(tab(["Classe", "Slot", "Variação", "Δ valor da skill PvE solo", "Δ valor da skill PvP 1x1", "Δ índice total PvE solo", "Marca"], varLin.map((x) => x.linha)), "");

  if (d.ruido?.length) { const r = d.ruido; P(`**Ruído da simulação.** Reexecutando as ${r.length} builds neutras com outro conjunto de ${SEMENTES} sementes, o índice total muda |Δ| = ${n1(r[r.length >> 1])}% (mediana), ${n1(r[Math.floor(r.length * 0.9)])}% (percentil 90) e ${n1(r[r.length - 1])}% (máximo). Diferenças de variação menores que isso são acaso; no valor de uma única skill o ruído é maior (poucas conjurações por luta).`, ""); }
  // ---- sensibilidade
  if (d.sens) {
    P("## 11. Sensibilidade da vitória em PvP 1x1 à premissa de acerto", "", "Vitória das builds de PvP solo quando as probabilidades de acerto em jogador são multiplicadas por 0,8 e por 1,2 (o resultado do relatório usa 1,0). Builds cuja posição relativa muda muito dependem da premissa; leia os veredictos com cautela.", "");
    P(tab(["Build", "acerto ×0,8", "acerto ×1,0", "acerto ×1,2"], d.recomendadas.filter((x) => d.sens![x.b.id]).map((x) => [x.b.nome, pc(d.sens![x.b.id].baixo), pc(x.m.pvp_1x1!.vitoria), pc(d.sens![x.b.id].alto)])), "");
  }
  if (d.slotsVazios.length) P("## Slots vazios", "", d.slotsVazios.join("\n"), "");
  P("## 12. Leitura da revisão atual", "",
    "As primeiras duas escolhas de cada peça são familiares à classe; a terceira depende do conjunto equipado. As builds da seção 2 são pontos de partida para solo, chefes e grupos. A recuperação de recurso em área presume aliados dentro do círculo durante toda a duração, pois este simulador não possui posição; valide esse ganho em combate real antes de ajustar o efeito.", "",
    "O Guerreiro mantém opções de dano, avanço e apoio de recurso, com a defesa concentrada no Bastião. O Clérigo ainda pode ficar limitado por Mana em lutas longas; compare o tempo sem recurso das tabelas com a telemetria de combate antes de mudar a regeneração base. As simulações de PvP servem para detectar tendências, não para afirmar equilíbrio final entre classes.", "");
  return o.join("\n");
}
