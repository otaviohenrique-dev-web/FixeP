// Fase 4B: revisão anti-trapaça dos sistemas novos (proficiência, slots, sets, capas), em lógica pura.
// Uso: npx tsx test/fase4b-seguranca.unit.ts  (a partir de packages/server)
import {
  SETS, SET_KEYS, idPecaSet, idCapa, CAPE_FAMILIAS, ITEMS, RARITIES, GEAR_CLASSES, setAtivo, aplicarSets, gearBonuses, emptyBonuses, EQUIP_SLOTS,
  skillDoSlot, limparEscolhasPeca, pecaValidaParaSlot, armaDaClasse, SLOTS_PECA, ARMA_E, WEAPON_TYPES, opcoesDaPeca,
  profXpDoAbate, profXpValido, profNivel, profGrauMinimo, chaveProficiencia, profBonusTotal, aplicarProficiencia, PROF_NIVEL_MAX, profXpAcumulado,
  type EquipSlot, type CharClass,
} from "@frixep/shared";

let falhas = 0, total = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { total++; if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };
type Equip = Record<EquipSlot, string | null>;
const vazio = (): Equip => ({ weapon: null, offhand: null, helmet: null, armor: null, boots: null, cape: null });
const peca = (c: CharClass, k: number, p: "armor" | "helmet" | "boots", r = "rare") => idPecaSet(c, SET_KEYS[k], p, r as never);

console.log("== Escolha de skill: entradas hostis");
const lixo: unknown[] = [null, undefined, NaN, -1, 3, 1.5, "1", [], [1, 2], true, {}, { d: NaN }, { d: -1 }, { d: 3 }, { d: "1" }, { d: 1.5 }, { d: Infinity }, { d: [1] }, { __proto__: { d: 2 } }, { constructor: 1 }, "{", "null", "[]", '{"d":99,"x":1}', '{"__proto__":{"d":2}}', "x".repeat(10000)];
check("limparEscolhasPeca nunca devolve índice fora de 0–2 nem slot desconhecido", lixo.every((l) => { const r = limparEscolhasPeca(l); return Object.entries(r).every(([k, v]) => (SLOTS_PECA as readonly string[]).includes(k) && Number.isInteger(v) && v! >= 0 && v! <= 2); }));
check("lixo não polui o protótipo", (({} as Record<string, unknown>).d === undefined) && limparEscolhasPeca('{"__proto__":{"d":2}}').d === undefined);
check("JSON bom passa intacto", JSON.stringify(limparEscolhasPeca('{"d":1,"r":2,"f":1}')) === '{"d":1,"r":2,"f":1}');

console.log("\n== Skill de peça não equipada ou de outra classe");
for (const cls of GEAR_CLASSES) {
  const outra = GEAR_CLASSES.find((c) => c !== cls)!;
  const esc = { d: 1, r: 2, f: 1 } as const;
  check(`${cls}: sem nada equipado D/R/F/E são vazios`, (["d", "r", "f", "e"] as const).every((s) => skillDoSlot(cls, s, {}, esc) === null));
  check(`${cls}: peças e arma de OUTRA classe não ligam nenhum slot`, (["d", "r", "f", "e"] as const).every((s) => skillDoSlot(cls, s, { helmet: peca(outra, 0, "helmet"), armor: peca(outra, 0, "armor"), boots: peca(outra, 0, "boots"), weapon: Object.values(WEAPON_TYPES).find((w) => w.cls === outra) ? ITEMS[Object.keys(ITEMS).find((i) => ITEMS[i].kind === "weapon" && ITEMS[i].cls === outra)!].id : null }, esc) === null));
  check(`${cls}: peça no slot errado (armadura no elmo etc.) não vale`, !pecaValidaParaSlot(peca(cls, 0, "armor"), cls, "d") && !pecaValidaParaSlot(peca(cls, 0, "helmet"), cls, "r") && !pecaValidaParaSlot(peca(cls, 0, "boots"), cls, "d"));
  check(`${cls}: capa e item inexistente não ligam slot nenhum`, !pecaValidaParaSlot(idCapa("andarilho", "rare"), cls, "d") && !pecaValidaParaSlot("nao_existe", cls, "r") && armaDaClasse("nao_existe", cls) === null);
  for (const s of SLOTS_PECA) for (let i = 0; i < 3; i++) {
    const eq = { helmet: peca(cls, 0, "helmet"), armor: peca(cls, 0, "armor"), boots: peca(cls, 0, "boots") };
    if (skillDoSlot(cls, s, eq, { [s]: i }) !== opcoesDaPeca(cls, s)[i].skill) check(`${cls} ${s}[${i}] resolve a opção certa`, false);
  }
  check(`${cls}: a escolha vale por slot (mudar o D não muda o R nem o F)`, skillDoSlot(cls, "r", { armor: peca(cls, 0, "armor") }, { d: 2 }) === opcoesDaPeca(cls, "r")[0].skill);
}
check("nenhuma arma de ARMA_E vaza para outra classe (o E só abre com arma da própria classe)", Object.entries(ARMA_E).every(([w, o]) => GEAR_CLASSES.filter((c) => c !== WEAPON_TYPES[w].cls).every((c) => skillDoSlot(c, "e", { weapon: Object.keys(ITEMS).find((i) => ITEMS[i].wtype === w) }, {}) === null) && !!o.skill));

console.log("\n== Bônus de set: peças de sets diferentes");
const cls: CharClass = "warrior";
const ids = (e: Partial<Equip>) => ({ ...vazio(), ...e });
const dm = (e: Equip) => aplicarSets(emptyBonuses(), e, cls);
const base = JSON.stringify(emptyBonuses());
check("3 peças de 3 sets diferentes: nenhum bônus", setAtivo(ids({ armor: peca(cls, 0, "armor"), helmet: peca(cls, 1, "helmet"), boots: peca(cls, 2, "boots") }), cls)?.bonus === null && JSON.stringify(dm(ids({ armor: peca(cls, 0, "armor"), helmet: peca(cls, 1, "helmet"), boots: peca(cls, 2, "boots") }))) === base);
check("2 do mesmo set + 1 de outro: só o bônus de 2 (não soma o outro)", (() => { const a = setAtivo(ids({ armor: peca(cls, 1, "armor"), helmet: peca(cls, 1, "helmet"), boots: peca(cls, 2, "boots") }), cls)!; return a.n === 2 && a.set === SETS.filter((s) => s.classe === cls)[1] && a.bonus === a.set.b2; })());
check("3 do mesmo set: só o b3 (b2 não se soma ao b3)", (() => { const e = ids({ armor: peca(cls, 0, "armor"), helmet: peca(cls, 0, "helmet"), boots: peca(cls, 0, "boots") }); const s = SETS.filter((x) => x.classe === cls)[0]; const g = dm(e); return Object.keys(s.b3).every((k) => g[k as "hp"] === (s.b3[k as "hp"] ?? 0) || k === "dr" || k === "cdr"); })());
check("raridades diferentes do mesmo set contam juntas (raridade não é set)", setAtivo(ids({ armor: peca(cls, 0, "armor", "common"), helmet: peca(cls, 0, "helmet", "epic"), boots: peca(cls, 0, "boots", "junk") }), cls)?.n === 3);
check("peça de set de outra classe não conta para o set da classe", setAtivo(ids({ armor: peca("mage", 0, "armor"), helmet: peca("mage", 0, "helmet"), boots: peca("mage", 0, "boots") }), cls)?.n === 0);
check("o bônus de set respeita os tetos de dr e cdr", GEAR_CLASSES.every((c) => SETS.filter((s) => s.classe === c).every((s) => { const g = aplicarSets({ ...emptyBonuses(), dr: 99, cdr: 99 }, ids({ armor: idPecaSet(c, SET_KEYS[SETS.filter((x) => x.classe === c).indexOf(s)], "armor", "rare"), helmet: idPecaSet(c, SET_KEYS[SETS.filter((x) => x.classe === c).indexOf(s)], "helmet", "rare"), boots: idPecaSet(c, SET_KEYS[SETS.filter((x) => x.classe === c).indexOf(s)], "boots", "rare") }), c); return g.dr <= 75 && g.cdr <= 40; })), "tetos MAX_DR/MAX_CDR");
check("aplicarSets não muda o objeto original", (() => { const o = emptyBonuses(); aplicarSets(o, ids({ armor: peca(cls, 0, "armor"), helmet: peca(cls, 0, "helmet"), boots: peca(cls, 0, "boots") }), cls); return JSON.stringify(o) === base; })());

console.log("\n== Capas universais");
check("as 3 capas existem em todas as 8 raridades e não têm classe nem set", CAPE_FAMILIAS.every((f) => RARITIES.every((r) => { const d = ITEMS[idCapa(f, r)]; return !!d && d.kind === "cape" && !d.cls && !d.set; })));
for (const c of GEAR_CLASSES) {
  const g = (f: (typeof CAPE_FAMILIAS)[number]) => gearBonuses({ ...vazio(), cape: idCapa(f, "rare") }, c);
  check(`${c}: capa do Andarilho, Sobrevivente e Estudioso valem, cada uma só a sua passiva`, g("andarilho").moveFora > 0 && g("andarilho").profXp === 0 && g("sobrevivente").af.hpRegen > 0 && g("sobrevivente").moveFora === 0 && g("estudioso").profXp > 0 && g("estudioso").af.hpRegen === 0);
  check(`${c}: capa não conta como peça de set nem liga slot de skill`, setAtivo({ ...vazio(), cape: idCapa("estudioso", "rare") }, c)?.n === 0 && (["d", "r", "f"] as const).every((s) => skillDoSlot(c, s, { helmet: idCapa("estudioso", "rare"), armor: idCapa("estudioso", "rare"), boots: idCapa("estudioso", "rare") }, {}) === null));
}
check("capa quebrada (durabilidade 0) não dá passiva", gearBonuses({ ...vazio(), cape: idCapa("estudioso", "epic") }, "mage", {}, {}, {}, { cape: 0 }).profXp === 0);
check("a capa não ganha proficiência (XP só de arma e mão secundária)", chaveProficiencia(idCapa("estudioso", "rare")) === null);

console.log("\n== XP de proficiência: valores e limites");
check("inimigo de grau abaixo do mínimo rende 0 (nível 40 pede grau 3; inimigo nível 5 é grau 2)", profXpDoAbate(profXpAcumulado(40), 5, false) === 0 && profXpDoAbate(profXpAcumulado(40), 1, true) === 0);
check("o mínimo de grau nunca decresce com o nível", Array.from({ length: 100 }, (_, i) => profGrauMinimo(i + 1)).every((v, i, a) => i === 0 || v >= a[i - 1]));
check("nível 100 não rende mais XP", profXpDoAbate(profXpAcumulado(PROF_NIVEL_MAX), 99, true) === 0);
check("XP de abate nunca é negativo nem NaN, mesmo com nível de inimigo absurdo", [NaN, -5, 0, 1e9, Infinity].every((n) => { const v = profXpDoAbate(0, n as number, false); return Number.isFinite(v) && v >= 0; }));
check("XP do banco (profXpValido) sanitiza lixo", [NaN, -1, "abc", null, undefined, Infinity, 1e12].every((v) => { const x = profXpValido(v); return Number.isInteger(x) && x >= 0 && x <= profXpAcumulado(PROF_NIVEL_MAX); }) && profNivel(1e12) === PROF_NIVEL_MAX);
check("bônus de proficiência só conta o item da própria classe equipado", profBonusTotal({ ...vazio(), weapon: "arco_curto_common" }, { "arma:arco_curto": profXpAcumulado(100) }, "warrior") === 0);
check("sem XP, aplicarProficiencia só dá o bônus-base do nível 1 (menos de 0,5 ponto) e não muda o original", (() => { const o = emptyBonuses(); const g = aplicarProficiencia(o, { ...vazio(), weapon: "espada_1m_common" }, {}, "warrior"); return g.dmgPct >= 0.2 && g.dmgPct < 0.5 && JSON.stringify(o) === base; })());
check("a chave de proficiência da arma independe da raridade (trocar de raridade não zera)", chaveProficiencia("espada_1m_common")?.chave === chaveProficiencia("espada_1m_epic")?.chave);
check("EQUIP_SLOTS tem a capa e nada além do esperado", EQUIP_SLOTS.join() === "weapon,offhand,helmet,armor,boots,cape");

console.log(`\n${total - falhas}/${total} verificações passaram`);
process.exit(falhas ? 1 : 0);
