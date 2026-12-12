// Auditoria de TODAS as skills (Q/W/E/D/R/F, todas as classes): dados completos, texto sem número à mão, ícone próprio e único.
// Uso: npx tsx test/skills-catalogo.unit.ts  (a partir de packages/server)
import { classAction, GEAR_CLASSES, SET_KEYS, opcoesDoSet, ARMA_E, WEAPON_TYPES, SLOT_FIXO, SKILL_TEXT, skillTooltip, CLASS_DEFS, type CharClass } from "@frixep/shared";
import { SKILL_ICONE, ARTE_PROPRIA, skillImage, G } from "../../client/src/skill-art";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

let falhas = 0;
const check = (nome: string, ok: boolean, det = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${det ? "  -> " + det : ""}`); };

interface Linha { cls: CharClass; slot: string; key: string; name: string; qMode?: number }
const linhas: Linha[] = [];
for (const c of GEAR_CLASSES as readonly CharClass[]) {
  for (const [s, k] of Object.entries(SLOT_FIXO)) linhas.push({ cls: c, slot: s, key: k as string, name: classAction(c, k as never).name });
  if (CLASS_DEFS[c].skill1Alt) linhas.push({ cls: c, slot: "q-alt", key: "skill1", name: classAction(c, "skill1", 1).name, qMode: 1 }); // Q alternativo (Cura Focada)
  for (const w of Object.values(WEAPON_TYPES)) if (w.cls === c) linhas.push({ cls: c, slot: "e", key: ARMA_E[w.id].skill, name: classAction(c, ARMA_E[w.id].skill).name });
  for (const s of ["d", "r", "f"] as const) for (const set of SET_KEYS) for (const o of opcoesDoSet(c, s, set)) linhas.push({ cls: c, slot: s, key: o.skill, name: classAction(c, o.skill).name });
}
check("há skills para auditar", linhas.length >= 50, String(linhas.length));
check("Q alternativo Cura Focada do Clérigo está na auditoria", linhas.some((l) => l.cls === "cleric" && l.slot === "q-alt" && l.name === "Cura Focada"));
check("Cura Focada tem PNG final", ARTE_PROPRIA.has("Cura Focada"));

const dir = fileURLToPath(new URL("../../../assets/ui/skills/", import.meta.url));
for (const l of linhas) {
  const d = classAction(l.cls, l.key as never, l.qMode ?? 0);
  const t = skillTooltip(d, CLASS_DEFS[l.cls].resource.name);
  const id = `${l.cls}/${l.slot}/${d.name}`;
  const t0 = SKILL_TEXT[d.name];
  check(`${id}: descrição e dica`, !!t0 && t0.desc.length > 10 && t0.tip.length > 10);
  check(`${id}: texto sem números escritos à mão (números vêm da ActionDef)`, !!t0 && !/\d/.test(t0.desc + t0.tip), t0?.desc);
  check(`${id}: recarga e custo`, Number.isFinite(d.cd) && d.cd > 0 && (d.cost === undefined || (Number.isFinite(d.cost) && d.cost >= 0)) && t.stats.some((x) => x.startsWith("Recarga:")) && t.stats.some((x) => x.startsWith("Custo:") || x === "Sem custo"));
  const ic = SKILL_ICONE[d.name];
  const arte = ARTE_PROPRIA.has(d.name);
  check(`${id}: ícone (arte final ou glifo próprio)`, arte ? existsSync(dir + (skillImage(d.name) ?? "").split("/").pop()) : !!ic && !!G[ic.g]);
}

// ícone único: skills DIFERENTES (por nome) nunca repetem a identidade visual (arquivo de arte ou glifo do placeholder)
const porId = new Map<string, Set<string>>();
for (const l of linhas) {
  const nome = classAction(l.cls, l.key as never, l.qMode ?? 0).name;
  const id = ARTE_PROPRIA.has(nome) ? `arte:${skillImage(nome)}` : `glifo:${SKILL_ICONE[nome]?.g}`;
  if (!porId.has(id)) porId.set(id, new Set());
  porId.get(id)!.add(nome);
}
for (const [id, nomes] of porId) check(`ícone único: ${id}`, nomes.size === 1, [...nomes].join(" / "));

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
