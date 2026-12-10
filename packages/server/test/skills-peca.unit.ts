// Polimento das skills de peça: (1) a 1ª opção de TODO peitoral é a Cura de Emergência (canalizada);
// (2) cada opção de peça tem MECÂNICA distinta das skills Q/W/E da classe e das outras opções da classe
// (assinatura = tipo da ação + efeitos que ela aplica; mudar só nome ou número não conta como mecânica nova);
// (3) toda skill de peça tem dica e ícone provisório próprio (sem siglas).
// Pura (sem servidor). Uso (em packages/server): npx tsx test/skills-peca.unit.ts
import { classAction, SKILL_TEXT, CANAL_TICK_S, type ActionDef, type CharClass } from "@frixep/shared";
import { OPCOES_PECA, ARMA_E, SLOTS_PECA, CURA_EMERGENCIA } from "../../shared/src/slots";
import { WEAPON_TYPES } from "../../shared/src/items";
import { SKILL_ICONE } from "../../client/src/skill-art";

let falhas = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };
const CLASSES: CharClass[] = ["warrior", "archer", "cleric", "mage"];

/** Assinatura mecânica: tipo + efeitos presentes (sem os números). */
function assinatura(d: ActionDef): string {
  const f: string[] = [];
  const tem: [string, unknown][] = [["dano", d.dmg], ["cura", d.heal], ["atordoa", d.stunS], ["enraiza", d.rootS], ["lentidao", d.slowPct], ["quebra", d.shredPct],
    ["empurra", d.knock], ["guarda", d.guardPct], ["reducao", d.reduction], ["provoca", d.tauntS], ["ritmo", d.hasteAtkPct], ["corrida", d.moveHastePct],
    ["critico", d.critPct], ["recarga", d.cdrPct], ["absorve", d.absorb], ["dobro", d.doubleS], ["danoAliados", d.dmgPct], ["velAliados", d.speedPct],
    ["imuneCC", d.ccImmuneS], ["mana", d.manaGain], ["regenMana", d.manaRegenPct], ["purifica", d.cleanse], ["invuln", d.invulnS], ["furia", d.selfDmgPct],
    ["pulo", d.landing], ["duplo", d.twinCrit], ["puxa", d.pullS], ["cadeia", d.chainJumps], ["canal", d.channelSlowPct], ["curaPorDano", d.allyHealPct]];
  for (const [k, v] of tem) if (v) f.push(k);
  return `${d.kind}:${f.join("+")}`;
}

console.log("== Cura de Emergência: padrão de todo peitoral");
for (const cls of CLASSES) check(`${cls}: R[0] = Cura de Emergência`, OPCOES_PECA[cls].r[0].skill === CURA_EMERGENCIA && classAction(cls, CURA_EMERGENCIA).name === "Cura de Emergência");
const ce = classAction("mage", CURA_EMERGENCIA);
check("canalizada: kind channel, cura em pulsos ao longo da duração", ce.kind === "channel" && (ce.heal ?? 0) > 0 && (ce.buffS ?? 0) >= 3 && (ce.buffS ?? 0) / CANAL_TICK_S >= 4);
check("anda MUITO devagar enquanto canaliza (lentidão >= 60%)", (ce.channelSlowPct ?? 0) >= 60 && (ce.channelSlowPct ?? 0) < 100);
check("ritmo considerável: >= 10 de cura por segundo (antes do poder)", (ce.heal ?? 0) / (ce.buffS ?? 1) >= 10, `${((ce.heal ?? 0) / (ce.buffS ?? 1)).toFixed(1)}/s`);
check("igual em todas as classes", CLASSES.every((c) => JSON.stringify(classAction(c, CURA_EMERGENCIA)) === JSON.stringify(ce)));

console.log("\n== Mecânicas distintas por classe");
for (const cls of CLASSES) {
  const base = new Map<string, string>();
  for (const k of ["skill1", "skill2"]) base.set(assinatura(classAction(cls, k)), classAction(cls, k).name);
  for (const [w, o] of Object.entries(ARMA_E)) if (WEAPON_TYPES[w]?.cls === cls) base.set(assinatura(classAction(cls, o.skill)), classAction(cls, o.skill).name);
  const vistas = new Map<string, string>();
  for (const s of SLOTS_PECA) for (const o of OPCOES_PECA[cls][s]) {
    const d = classAction(cls, o.skill), a = assinatura(d);
    const igualBase = base.get(a), igualPeca = vistas.get(a);
    check(`${cls} ${s.toUpperCase()} ${d.name} [${a}]`, !igualBase && !igualPeca, igualBase ? `repete ${igualBase} (Q/W/E)` : igualPeca ? `repete ${igualPeca}` : "");
    vistas.set(a, d.name);
  }
}

console.log("\n== Dica e ícone provisório próprios");
for (const cls of CLASSES) for (const s of SLOTS_PECA) for (const o of OPCOES_PECA[cls][s]) {
  const n = classAction(cls, o.skill).name;
  check(`${cls}: ${n} tem dica e ícone`, !!SKILL_TEXT[n]?.desc && !!SKILL_ICONE[n]);
}
const pares = Object.values(SKILL_ICONE).map((i) => `${i.g}|${i.cor}`);
check("cada ícone provisório é único (desenho + cor)", new Set(pares).size === pares.length);

console.log(falhas ? `\n${falhas} falha(s)` : "\nok");
process.exit(falhas ? 1 : 0);
