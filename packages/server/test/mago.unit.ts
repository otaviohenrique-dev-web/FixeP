// Skills do Mago (Fase 2B): dados e slots. Uso (em packages/server): npx tsx test/mago.unit.ts
import { CLASS_DEFS, classAction, skillDoSlot, opcoesDaPeca, slotProvisorio, SKILL_TEXT, MAGO_SKILL_IDS, ARMA_E, type ActionDef, type EquipSlots } from "@frixep/shared";

const results: boolean[] = [];
const check = (name: string, ok: boolean, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };

const mage = CLASS_DEFS.mage;
check("as skills novas existem no pool do Mago", MAGO_SKILL_IDS.length === 15 && MAGO_SKILL_IDS.every((k) => !!classAction("mage", k)));
check("Q e W seguem as de sempre (Bola de Fogo, Relâmpago)", mage.actions.skill1.name === "Bola de Fogo" && mage.actions.skill2.name === "Relâmpago");
check("nenhuma skill nova é provisória", (["d", "r", "f"] as const).every((s) => opcoesDaPeca("mage", s).every((o) => !o.todo2b)) && !ARMA_E.varinha.todo2b);
check("Mago: 3 opções por peça, todas distintas e com dica de texto", (["d", "r", "f"] as const).every((s) => { const o = opcoesDaPeca("mage", s); return o.length === 3 && new Set(o.map((x) => x.skill)).size === 3 && o.every((x) => !!SKILL_TEXT[classAction("mage", x.skill).name]?.desc); }));
check("custos e recargas na faixa (peça até 40 de Mana, recarga 8–30 s)", MAGO_SKILL_IDS.filter((k) => k !== "mg_chain").every((k) => { const d: ActionDef = classAction("mage", k); return (d.cost ?? 0) <= 40 && d.cd >= 8 && d.cd <= 30; }));

const nomeArma = (w: string) => `${w}_common`;
const armas: Record<string, string> = { cajado_arcano: "Chuva de Fogo", varinha: "Raio em Cadeia", orbe_instavel: "Meteoro" };
// acha um item de cada tipo de arma do Mago
import { ITEMS } from "@frixep/shared";
const arma = (wt: string) => Object.values(ITEMS).find((i) => i.kind === "weapon" && i.wtype === wt)?.id ?? "";
for (const [wt, nome] of Object.entries(armas)) {
  const k = skillDoSlot("mage", "e", { weapon: arma(wt) }, {});
  check(`E com ${wt} = ${nome}`, !!k && classAction("mage", k).name === nome, String(k));
}
void nomeArma;
const eq: EquipSlots = { helmet: "mage_helmet_epic", armor: "mage_armor_epic", boots: "mage_boots_epic" };
const nomes = (slot: "d" | "r" | "f", i: number) => { const k = skillDoSlot("mage", slot, eq, { [slot]: i }); return k ? classAction("mage", k).name : null; };
const esperado = { d: ["Concentração", "Barreira Arcana", "Chama Interior"], r: ["Cura de Emergência", "Nova Arcana", "Duplo Arcano"], f: ["Piscar", "Impulso Arcano", "Passo de Brasas"] } as const;
for (const s of ["d", "r", "f"] as const) check(`slot ${s.toUpperCase()} do Mago`, [0, 1, 2].every((i) => nomes(s, i) === esperado[s][i]), [0, 1, 2].map((i) => nomes(s, i)).join(" / "));
check("sem a peça, D/R/F ficam vazios", skillDoSlot("mage", "d", {}, {}) === null && !slotProvisorio("mage", "d", eq, {}));
check("efeitos: Barreira -35%/5 s, Mente Clara -35%/6 s, Impulso +30%/4 s, Concentração 6 s", classAction("mage", "mg_barrier").guardPct === 35 && classAction("mage", "mg_clear").cdrPct === 35 && classAction("mage", "mg_haste").moveHastePct === 30 && classAction("mage", "mg_focus").buffS === 6);
check("Raio em Cadeia salta entre 3; Piscar não passa de 6 tiles", classAction("mage", "mg_chain").chainJumps === 3 && (classAction("mage", "mg_blink").dash ?? 0) <= 6);

console.log(`\n${results.filter(Boolean).length}/${results.length} testes passaram`);
process.exit(results.every(Boolean) ? 0 : 1);
