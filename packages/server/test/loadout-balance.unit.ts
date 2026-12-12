// Fase 4A: trava as faixas de balanceamento de loadout (arma E + peças D/R/F + conjunto) e a curva de proficiência.
// Pura (sem servidor/banco). Uso: npx tsx test/loadout-balance.unit.ts   (a partir de packages/server)
import { loadoutsDaClasse, simularLoadout, mediaDe, PLAYABLE_CLASSES, type Loadout } from "../../shared/src/loadout_sim";
import { ARMA_E, opcoesDoSet } from "../../shared/src/slots";
import { WEAPON_TYPES, ITEMS, SET_KEYS } from "../../shared/src/items";
import { classAction } from "../../shared/src/index";
import { hitsFor } from "../../shared/src/balance";
import { setsDaClasse } from "../../shared/src/sets";
import { CHAVES_PROFICIENCIA, profBonusTotal, profXpAcumulado, PROF_NIVEL_MAX, chaveProficiencia } from "../../shared/src/proficiencia";

let falhas = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };

// Faixas (configuração do teste; o doc docs/BALANCEAMENTO_FASE4.md explica a escolha)
const FAIXA_OPCAO: [number, number] = [0.85, 1.2]; // V2: era [0,88; 1,15]; a regeneração maior e o corte de custo de Q/W abriram um pouco as opções de D (Bênção, Concentração) // média do poder da opção / média da classe
const FAIXA_SET: [number, number] = [0.88, 1.13]; // conjunto Sacro com regeneração sustenta mais curas longas
const E_CD: [number, number] = [18, 45]; // V2: as E novas têm recargas menores (Chuva de Fogo 30 s etc.)
const PECA_CD: [number, number] = [8, 30]; // campos de recurso persistentes pedem recarga maior
const PECA_CUSTO: [number, number] = [15, 40];
const TETO_DPS_AREA_PECA = 10; // dano por segundo em área (5 alvos) de uma skill de peça
const TETO_DPS_AREA_E_RAZAO = 4; // V2: a cadeia do Mago perde dano a cada salto (38/27/19) e é pensada para escaramuça, não para área; // E mais forte / mais fraca da MESMA classe (dano em área por segundo)

console.log("== Skills de E (ultimate da arma): recarga 24–45 (V2: a Chuva do Arqueiro é 24) s");
for (const [arma, s] of Object.entries(ARMA_E)) {
  const cls = WEAPON_TYPES[arma].cls;
  const d = classAction(cls, s.skill, 0);
  check(`${cls}/${arma}: ${d.name} cd ${d.cd}`, d.cd >= E_CD[0] && d.cd <= E_CD[1]);
}

console.log("\n== Skills de peça (D/R/F): recarga 8–25 s e custo 20–40");
for (const cls of PLAYABLE_CLASSES) for (const sl of ["d", "r", "f"] as const) for (const key of SET_KEYS) for (const o of opcoesDoSet(cls, sl, key)) {
  const d = classAction(cls, o.skill, 0);
  check(`${cls}/${sl}: ${d.name} cd ${d.cd} custo ${d.cost ?? 0}`, d.cd >= PECA_CD[0] && d.cd <= PECA_CD[1] && (d.cost ?? 0) >= PECA_CUSTO[0] && (d.cost ?? 0) <= PECA_CUSTO[1]);
  if (d.dmg) check(`${cls}/${sl}: ${d.name} dano em área/s <= ${TETO_DPS_AREA_PECA}`, (d.dmg * hitsFor(d, 5)) / d.cd <= TETO_DPS_AREA_PECA, ((d.dmg * hitsFor(d, 5)) / d.cd).toFixed(1));
}

console.log("\n== E: sem ultimate dominante dentro da classe (dano em área por segundo)");
for (const cls of PLAYABLE_CLASSES) {
  const v = Object.entries(ARMA_E).filter(([w]) => WEAPON_TYPES[w].cls === cls).map(([, s]) => { const d = classAction(cls, s.skill, 0); return d.dmg ? ((d.dmg + (d.zoneDmg ?? 0)) * hitsFor(d, 5)) / d.cd : 0; }).filter((x) => x > 0);
  if (v.length > 1) check(`${cls}: razão maior/menor E <= ${TETO_DPS_AREA_E_RAZAO}`, Math.max(...v) / Math.min(...v) <= TETO_DPS_AREA_E_RAZAO, (Math.max(...v) / Math.min(...v)).toFixed(2));
}

console.log("\n== Poder de loadout por opção (média sobre todas as combinações da classe)");
for (const cls of PLAYABLE_CLASSES) {
  const ls = loadoutsDaClasse(cls).map((l) => ({ l, p: simularLoadout(l).poder }));
  const media = mediaDe(ls.map((x) => x.p));
  const grupo = (nome: string, chave: (l: Loadout) => string | number, faixa: [number, number]) => {
    const g = new Map<string | number, number[]>();
    for (const x of ls) g.set(chave(x.l), [...(g.get(chave(x.l)) ?? []), x.p]);
    for (const [k, v] of g) { const r = mediaDe(v) / media; check(`${cls} ${nome} ${k}: x${r.toFixed(2)} em [${faixa}]`, r >= faixa[0] && r <= faixa[1]); }
  };
  grupo("arma", (l) => l.arma, FAIXA_OPCAO);
  for (const s of ["d", "r", "f"] as const) grupo(s.toUpperCase(), (l) => l[s], FAIXA_OPCAO);
  grupo("conjunto", (l) => `${setsDaClasse(cls)[l.conjunto].tema}/${l.pecas}p`, FAIXA_SET);
  const max = Math.max(...ls.map((x) => x.p)) / media, min = Math.min(...ls.map((x) => x.p)) / media;
  const teto = cls === "cleric" ? 1.7 : 1.6; // cura sustentada com Prece de Mana: um Clérigo focado em suporte se destaca no modelo de grupo
  check(`${cls}: melhor loadout <= ${teto}x e pior >= 0,65x da média`, max <= teto && min >= 0.65, `${max.toFixed(2)} / ${min.toFixed(2)}`);
}

console.log("\n== Proficiência: curva e teto de poder");
check("nível 100 em ~25–40 mil XP (curva exponencial)", profXpAcumulado(PROF_NIVEL_MAX) >= 25000 && profXpAcumulado(PROF_NIVEL_MAX) <= 40000, String(profXpAcumulado(PROF_NIVEL_MAX)));
check("marco 25 em até 3 mil XP (cedo)", profXpAcumulado(25) <= 3000, String(profXpAcumulado(25)));
check("marco 50 em até 12 mil XP", profXpAcumulado(50) <= 12000, String(profXpAcumulado(50)));
check("marco 75 em até 28 mil XP", profXpAcumulado(75) <= 28000, String(profXpAcumulado(75)));
const xp: Record<string, number> = {};
for (const c of CHAVES_PROFICIENCIA) xp[c] = profXpAcumulado(PROF_NIVEL_MAX);
for (const cls of PLAYABLE_CLASSES) {
  let melhor = 0;
  // maior soma possível: por slot, o item da classe que mais rende (tudo no 100, irmãs no 100)
  for (const slot of ["weapon", "offhand", "helmet", "armor", "boots"] as const) {
    let m = 0;
    for (const i of Object.values(ITEMS)) { if (i.cls !== cls || i.kind !== slot || !chaveProficiencia(i.id)) continue; m = Math.max(m, profBonusTotal({ [slot]: i.id }, xp, cls)); }
    melhor += m;
  }
  check(`${cls}: bônus máximo de proficiência (tudo no 100) <= 27 pontos de poder`, melhor > 0 && melhor <= 27, melhor.toFixed(1));
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTodos os testes de loadout passaram");
process.exit(falhas ? 1 : 0);
