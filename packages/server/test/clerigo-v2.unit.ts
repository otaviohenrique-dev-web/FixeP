// Skills V2 do Clérigo: números e regras de dados da tabela de docs/REVISAO_SKILLS_5X5.md (sem servidor).
import { classAction, CLASS_DEFS, variacoesDaClasse } from "@frixep/shared";

let falhas = 0;
const check = (n: string, ok: boolean, d = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  -> " + d : ""}`); };
const a = (k: any) => classAction("cleric", k) as any;

const w = CLASS_DEFS.cleric.actions.skill2 as any;
check("Compressor de Ar: +12 de dano, recarga 12 s, atordoa 1,2 s", w.dmg === 12 && w.cd === 12 && w.stunS === 1.2, JSON.stringify([w.dmg, w.cd, w.stunS]));
const j = a("skill3");
check("Julgamento: 18 s, 35 de Mana, 28 de dano, raio 2,6", j.cd === 18 && j.cost === 35 && j.dmg === 28 && j.radius === 2.6);
const m = a("cl_martelo");
check("Martelo Sagrado: 26 s, 50 de Mana, 32 de dano, cura 50% com teto por uso", m.cd === 26 && m.cost === 50 && m.dmg === 32 && m.allyHealPct === 50 && m.allyHealTargets > 0);
check("Passo Sagrado: tem avanço curto sem aliado", a("cl_passo").dashFree > 0 && a("cl_passo").dashFree < a("cl_passo").dash);
const e = variacoesDaClasse("cleric").filter((v) => v.slot === "e");
check("Clérigo: 3 variações por E (Julgamento, Luz Divina, Martelo)", e.length === 9 && ["skill3", "ultimate", "cl_martelo"].every((k) => e.filter((v) => v.acao === k).length === 3));
console.log(falhas ? `${falhas} falhas` : "Tudo certo.");
process.exit(falhas ? 1 : 0);
