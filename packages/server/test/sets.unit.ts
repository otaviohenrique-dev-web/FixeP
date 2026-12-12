// Teste unitário dos CONJUNTOS (fase 2C): 3 por classe, 3 peças cada (armadura, elmo, botas), misturáveis; bônus por conjunto
// (2 peças = b2; 3 = só b3); capas universais com passivas. Uso: npx tsx test/sets.unit.ts  (a partir de packages/server)
import {
  SETS, SET_NOMES, SET_KEYS, CAPE_FAMILIAS, idPecaSet, idCapa, migrateItemId, setDaPeca, contarSet, setAtivo, aplicarSets, setBonusLinhas, gearBonuses, ITEMS, MAX_DR, MAX_CDR, GEAR_CLASSES, RARITIES, arteDoItem,
  type EquipSlot, type CharClass,
} from "@frixep/shared";

let falhas = 0;
let total = 0;
const check = (nome: string, ok: boolean, detalhe = "") => {
  total++;
  if (!ok) falhas++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`);
};

type Equip = Record<EquipSlot, string | null>;
const vazio = (): Equip => ({ weapon: null, offhand: null, helmet: null, armor: null, boots: null, cape: null });
const sid = (cls: CharClass, k: number) => SETS.filter((s) => s.classe === cls)[k];
const peca = (cls: CharClass, k: number, p: "armor" | "helmet" | "boots", r = "rare") => idPecaSet(cls, SET_KEYS[k], p, r as never);
const inteiro = (cls: CharClass, k: number, r = "rare"): Equip => ({ ...vazio(), armor: peca(cls, k, "armor", r), helmet: peca(cls, k, "helmet", r), boots: peca(cls, k, "boots", r) });

console.log("== Catálogo");
check("3 conjuntos por classe (12 no total)", GEAR_CLASSES.every((c) => SETS.filter((s) => s.classe === c).length === 3) && SETS.length === 12);
check("ids únicos", new Set(SETS.map((s) => s.id)).size === SETS.length);
check("nomes pedidos", SET_NOMES.warrior.map((n) => n.nome).join() === "Bastião,Carrasco,Vigia" && SET_NOMES.archer.map((n) => n.nome).join() === "Caçador,Franco-atirador,Sombra" && SET_NOMES.cleric.map((n) => n.nome).join() === "Sacro,Penitente,Oráculo" && SET_NOMES.mage.map((n) => n.nome).join() === "Piromante,Arcanista,Gélido");
check("cada conjunto tem 3 peças de corpo (sem capa)", SETS.every((s) => s.pecas.length === 3 && !s.pecas.includes("cape")));
check("bônus de 2 e de 3 não vazios", SETS.every((s) => Object.keys(s.b2).length > 0 && Object.keys(s.b3).length > 0));
check("bônus de 3 é pelo menos o de 2 em cada stat", SETS.every((s) => Object.keys(s.b2).every((k) => (s.b3[k as keyof typeof s.b3] ?? 0) >= (s.b2[k as keyof typeof s.b2] ?? 0))));
check("todo conjunto tem peças em todas as 8 raridades", SETS.every((s) => s.pecas.every((p) => RARITIES.every((r) => { const k = SET_KEYS[SETS.filter((x) => x.classe === s.classe).indexOf(s)]; return !!ITEMS[idPecaSet(s.classe, k, p as never, r)]; }))));
check("ids do primeiro conjunto são os antigos (sem migração)", peca("warrior", 0, "armor", "common") === "warrior_armor_common" && !!ITEMS["warrior_armor_common"]);

console.log("== Peça pertence ao conjunto certo");
check("peça do conjunto 0 e do 1 são de conjuntos diferentes", setDaPeca(peca("warrior", 0, "armor"))!.id === "set_bastiao" && setDaPeca(peca("warrior", 1, "armor"))!.id === "set_carrasco" && setDaPeca(peca("warrior", 2, "boots"))!.id === "set_vigia");
check("peça do mago, 3º conjunto: Gélido", setDaPeca(peca("mage", 2, "helmet"))!.id === "set_gelido");
check("arma, capa e poção não são peça de conjunto", setDaPeca("espada_1m_common") === null && setDaPeca(idCapa("andarilho", "rare")) === null && setDaPeca("pocao_de_vida") === null);
check("peça de conjunto exige a classe", ITEMS[peca("archer", 1, "armor")].cls === "archer");

console.log("== Contagem por conjunto (misturar conjuntos)");
const carrasco = sid("warrior", 1);
check("3 peças do mesmo conjunto: conta 3 e liga o bônus completo", contarSet(inteiro("warrior", 1), carrasco) === 3 && setAtivo(inteiro("warrior", 1), "warrior")!.bonus === carrasco.b3);
const mistoDuas: Equip = { ...vazio(), armor: peca("warrior", 1, "armor"), helmet: peca("warrior", 1, "helmet"), boots: peca("warrior", 0, "boots") };
check("2 de um conjunto + 1 de outro: liga o b2 do que tem 2", setAtivo(mistoDuas, "warrior")!.set.id === "set_carrasco" && setAtivo(mistoDuas, "warrior")!.bonus === carrasco.b2 && setAtivo(mistoDuas, "warrior")!.n === 2);
const mistoTres: Equip = { ...vazio(), armor: peca("warrior", 0, "armor"), helmet: peca("warrior", 1, "helmet"), boots: peca("warrior", 2, "boots") };
check("uma de cada conjunto: nenhum bônus", setAtivo(mistoTres, "warrior")!.bonus === null);
check("2 peças ligam o b2 e tirar 1 desliga", setAtivo({ ...inteiro("warrior", 1), boots: null }, "warrior")!.bonus === carrasco.b2 && setAtivo({ ...inteiro("warrior", 1), boots: null, helmet: null }, "warrior")!.bonus === null);
check("peça de outra classe não ativa conjunto", setAtivo({ ...vazio(), armor: peca("archer", 0, "armor"), helmet: peca("archer", 0, "helmet") }, "warrior")!.bonus === null);
check("raridades diferentes do mesmo conjunto contam juntas", setAtivo({ ...vazio(), armor: peca("mage", 0, "armor", "common"), helmet: peca("mage", 0, "helmet", "epic"), boots: peca("mage", 0, "boots", "mythic") }, "mage")!.bonus === sid("mage", 0).b3);
check("capa equipada não conta nem atrapalha o conjunto", setAtivo({ ...inteiro("warrior", 1), cape: idCapa("estudioso", "epic") }, "warrior")!.bonus === carrasco.b3);

console.log("== Aplicação do bônus (soma sem dupla, teto)");
const base = gearBonuses(vazio(), "warrior");
const eq3 = inteiro("warrior", 0);
const com3 = aplicarSets(base, eq3, "warrior"), bast = sid("warrior", 0);
check("3 peças: hp soma exatamente o b3", com3.hp === base.hp + bast.b3.hp! && com3.dr === base.dr + bast.b3.dr!);
const com2 = aplicarSets(base, { ...eq3, boots: null }, "warrior");
check("2 peças: soma só o b2 (não b2 + b3)", com2.hp === base.hp + bast.b2.hp! && com2.dr === base.dr + bast.b2.dr!);
check("sem peças o bônus desliga", aplicarSets(base, vazio(), "warrior").hp === base.hp);
check("função não muda o objeto original", base.hp === gearBonuses(vazio(), "warrior").hp && base.af !== com3.af);
const topo = { ...gearBonuses(vazio(), "archer"), dr: MAX_DR - 1, cdr: MAX_CDR - 1 };
const comTeto = aplicarSets(topo, inteiro("archer", 2, "legendary"), "archer");
check("redução de dano e de recarga não passam do teto", comTeto.dr <= MAX_DR && comTeto.cdr <= MAX_CDR, `${comTeto.dr}/${comTeto.cdr}`);
check("Franco-atirador dá crítico com 2 peças", setAtivo({ ...vazio(), armor: peca("archer", 1, "armor"), helmet: peca("archer", 1, "helmet") }, "archer")!.bonus!.crit === sid("archer", 1).b2.crit);
check("textos do bônus listam cada stat", setBonusLinhas({ hp: 20, dr: 2 }).length === 2 && setBonusLinhas({ hp: 20 })[0].includes("+20"));

console.log("== Capas universais");
check("3 famílias x 8 raridades, sem classe e sem conjunto", CAPE_FAMILIAS.every((f) => RARITIES.every((r) => { const d = ITEMS[idCapa(f, r)]; return !!d && d.kind === "cape" && !d.cls && !d.set; })));
const ate = (f: "andarilho" | "sobrevivente" | "estudioso", campo: "moveFora" | "hpRegen" | "profXp") => RARITIES.map((r) => ITEMS[idCapa(f, r)][campo] ?? 0);
check("passiva escala por raridade (estritamente crescente)", [ate("andarilho", "moveFora"), ate("sobrevivente", "hpRegen"), ate("estudioso", "profXp")].every((v) => v.every((x, i) => x > 0 && (i === 0 || x > v[i - 1]))));
check("Estudioso ancestral = +10% de XP de proficiência", ITEMS[idCapa("estudioso", "ancestral")].profXp === 10);
check("capa só dá a sua passiva (sem vida, dano, recurso, recarga)", CAPE_FAMILIAS.every((f) => { const d = ITEMS[idCapa(f, "epic")]; return !d.hp && !d.dmgPct && !d.mana && !d.cdr && !d.regen && !d.dr; }));
for (const cls of GEAR_CLASSES) {
  const g = (f: "andarilho" | "sobrevivente" | "estudioso") => gearBonuses({ ...vazio(), cape: idCapa(f, "rare") }, cls);
  check(`capas valem para ${cls}`, g("andarilho").moveFora === 6 && g("sobrevivente").af.hpRegen === 2.5 && g("estudioso").profXp === 5);
}
check("sem capa as passivas são zero", gearBonuses(vazio(), "mage").moveFora === 0 && gearBonuses(vazio(), "mage").profXp === 0 && gearBonuses(vazio(), "mage").af.hpRegen === 0);
check("capa quebrada não dá passiva", gearBonuses({ ...vazio(), cape: idCapa("andarilho", "rare") }, "mage", {}, {}, {}, { cape: 0 }).moveFora === 0);
check("capa de classe antiga migra para a do Sobrevivente da mesma raridade", RARITIES.every((r) => GEAR_CLASSES.every((c) => migrateItemId(`${c}_cape_${r}`, c) === idCapa("sobrevivente", r) && !!ITEMS[migrateItemId(`${c}_cape_${r}`, c)])));
check("arte: conjuntos 2 e 3 usam a arte do conjunto base; capa tem arte provisória", arteDoItem(peca("mage", 2, "boots")) === "mage_boots_rare" && arteDoItem(idCapa("estudioso", "epic")) === "warrior_cape_epic" && arteDoItem("pocao_de_vida") === "pocao_de_vida");

console.log(`\n${total - falhas}/${total} verificações passaram`);
if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); }
