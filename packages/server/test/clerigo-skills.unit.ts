// Skills novas do Clérigo (Fase 2B): dados, slots e efeitos resolvidos. Uso: npx tsx test/clerigo-skills.unit.ts (em packages/server)
import { ARMA_E, OPCOES_PECA, CLERIC_EXTRA, classAction, skillDoSlot, slotProvisorio, skillTooltip, CLASS_DEFS, BUFFS } from "@frixep/shared";

let falhas = 0, total = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { total++; if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };
const C = (k: string) => classAction("cleric", k);

check("Cajado = Luz Divina, Cetro = Julgamento, Maça = Martelo Sagrado", C(ARMA_E.cajado_sagrado.skill).name === "Luz Divina" && C(ARMA_E.cetro.skill).name === "Julgamento" && C(ARMA_E.maca.skill).name === "Martelo Sagrado");
check("nenhuma skill do Clérigo é mais provisória", !ARMA_E.cajado_sagrado.todo2b && !ARMA_E.cetro.todo2b && !ARMA_E.maca.todo2b && (["d", "r", "f"] as const).every((s) => OPCOES_PECA.cleric[s].every((o) => !o.todo2b)));
const nomes = (s: "d" | "r" | "f") => OPCOES_PECA.cleric[s].map((o) => C(o.skill).name).join(", ");
check("Elmo Sacro: Bênção, Prece de Mana, Elo de Fé", nomes("d") === "Bênção, Prece de Mana, Elo de Fé", nomes("d"));
check("Peitoral: Cura de Emergência, Purificar, Escudo da Fé", nomes("r") === "Cura de Emergência, Purificar, Escudo da Fé", nomes("r"));
check("Botas Sacras: Passo Sagrado, Pés Alados, Passo Peregrino", nomes("f") === "Passo Sagrado, Pés Alados, Passo Peregrino", nomes("f"));
check("Q e W seguem fixas (Cura em Área/Focada e Compressor de Ar)", C("skill1").name === "Cura em Área" && C("skill2").name === "Compressor de Ar" && classAction("cleric", "skill1", 1).name === "Cura Focada");

const eq = { weapon: "maca_common", helmet: "cleric_helmet_common", armor: "cleric_armor_common", boots: "cleric_boots_common" };
check("slots resolvem as skills novas pelo equipamento", skillDoSlot("cleric", "e", eq, {}) === "cl_martelo" && skillDoSlot("cleric", "d", eq, { d: 2 }) === "cl_elo" && skillDoSlot("cleric", "r", eq, { r: 2 }) === "cl_escudo_fe" && skillDoSlot("cleric", "f", eq, {}) === "cl_passo");
check("sem provisória marcada", !slotProvisorio("cleric", "e", eq, {}) && !slotProvisorio("cleric", "d", eq, {}));

const m = C("cl_martelo"), b = C("cl_bencao"), fo = C("cl_prece_mana"), co = C("cl_coragem"), pu = C("cl_purificar"), es = C("cl_escudo_fe"), pr = C("cl_prece"), pa = C("cl_passo"), pe = C("cl_pes_alados"), an = C("cl_ancora");
check("Martelo: dano em área e cura de aliados por % do dano", m.kind === "rain" && !!m.dmg && m.allyHealPct === 50);
check("Bênção: -22% de dano recebido por 5 s", b.kind === "support" && b.guardPct === 22 && b.guardS === 5);
check("Prece de Mana: devolve mais mana do que custa", fo.kind === "support" && (fo.manaGain ?? 0) > (fo.cost ?? 0));
check("Aura de Coragem: +15% de dano por 5 s", co.kind === "support" && co.dmgPct === 15 && co.buffS === 5);
check("Purificar: purifica e cura pouco", pu.cleanse === true && (pu.heal ?? 0) > 0 && (pu.heal ?? 0) < (CLASS_DEFS.cleric.actions.skill1.heal ?? 99));
check("Escudo da Fé: barreira em 1 aliado, sem cura", es.kind === "healFocus" && !es.heal && (es.guardPct ?? 0) > 0);
check("Prece Rápida: cura focada com recarga curta", pr.kind === "healFocus" && (pr.heal ?? 0) > 0 && pr.cd <= 8);
check("Passo Sagrado: avanço até aliado", pa.kind === "dashAlly" && (pa.dash ?? 0) > 0 && (pa.range ?? 0) > 0);
check("Pés Alados: +velocidade do grupo por 4 s", pe.speedPct === 35 && pe.speedS === 4 && (pe.radius ?? 0) >= 5);
check("Âncora Santa: imune a controle por 2 s, só o próprio Clérigo", an.ccImmuneS === 2 && (an.radius ?? 9) < 1);
check("custos de peça entre 10 e 40 de Mana, recargas entre 6 e 30 s", Object.entries(CLERIC_EXTRA).filter(([k]) => k !== "cl_martelo").every(([k]) => { const d = C(k); return (d.cost ?? 0) >= 10 && (d.cost ?? 0) <= 40 && d.cd >= 6 && d.cd <= 30; }));
check("o CLASS_DEFS do Clérigo não ganhou chaves novas", Object.keys(CLASS_DEFS.cleric.actions).join() === "attack,skill1,skill2,skill3,ultimate");
check("balões de dica sem texto vazio para todas as novas", Object.keys(CLERIC_EXTRA).every((k) => { const t = skillTooltip(C(k), "Mana"); return t.desc.length > 10 && t.tip.length > 5 && t.stats.length >= 2; }));
check("buffs novos existem na UI", !!BUFFS.speed && !!BUFFS.anchor);

console.log(`\n${total - falhas}/${total} testes passaram`);
if (falhas) process.exit(1);
