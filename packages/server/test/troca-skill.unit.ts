// Balanceamento da troca de skill, botas que não param o andar e Cilada que rouba velocidade.
// Uso: npx tsx test/troca-skill.unit.ts  (a partir de packages/server)
import { classAction, OPCOES_PECA, SKILL_TROCA_CD_S, mantemMovimento, skillTooltip } from "@frixep/shared";

let falhas = 0, total = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { total++; if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };

check("recarga global da troca de skill é 6 s", SKILL_TROCA_CD_S === 6);
const naoPara = ["w_passada", "x_passo", "x_estrepes", "mg_trail", "mg_haste"] as const;
const cls = { w_passada: "warrior", x_passo: "archer", x_estrepes: "archer", mg_trail: "mage", mg_haste: "mage" } as const;
for (const k of naoPara) check(`${k} não interrompe o movimento`, mantemMovimento(classAction(cls[k], k)));
check("Pés Alados (buff de corrida) não interrompe o movimento", mantemMovimento(classAction("cleric", "cl_pes_alados")));
for (const [c, k] of [["warrior", "w_salto"], ["archer", "x_rolamento"], ["mage", "mg_blink"], ["cleric", "cl_ancora"], ["archer", "skill2"], ["warrior", "attack"]] as const)
  check(`${k} (${c}) continua parando o movimento`, !mantemMovimento(classAction(c, k)));
check("toda classe tem ao menos uma bota que mantém o movimento", (["warrior", "archer", "cleric", "mage"] as const).every((c) => OPCOES_PECA[c].f.some((o) => mantemMovimento(classAction(c, o.skill)))));
const cil = classAction("archer", "skill2");
check("Cilada lentifica 50% e rouba metade (+25% por 3 s)", cil.slowPct === 50 && cil.stealSpeedPct === 25 && cil.stealSpeedS === 3, JSON.stringify({ s: cil.slowPct, r: cil.stealSpeedPct, t: cil.stealSpeedS }));
const tip = JSON.stringify(skillTooltip(cil, "Energia"));
check("tooltip da Cilada fala do roubo de velocidade", /[Rr]ouba/.test(tip), tip.slice(0, 200));

console.log(`\n${total - falhas}/${total} testes passaram`);
process.exit(falhas ? 1 : 0);
