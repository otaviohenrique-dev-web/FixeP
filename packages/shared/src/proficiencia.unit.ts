// Proficiência: curva, requisito de grau, chaves, bônus (própria + parcela das irmãs) e poder.
import { profXpParaProximo, profXpAcumulado, profNivel, profGrauMinimo, grauDoInimigo, profXpDoAbate, chaveProficiencia, profBonusDaChave, profBonusTotal,
  aplicarProficiencia, PROF_BONUS_POR_NIVEL, PROF_PARCELA_IRMAS, PROF_MARCOS, PROF_NIVEL_MAX, CHAVES_PROFICIENCIA, WEAPON_TYPES, gearBonuses, poderDoEquipamento, EQUIP_SLOTS, profLinha } from "./index";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FALHOU:", m); process.exit(1); } console.log("ok:", m); };

ok(profNivel(0) === 1 && profNivel(profXpAcumulado(50)) === 50 && profNivel(profXpAcumulado(50) - 1) === 49, "nível é inverso do acumulado");
ok(profNivel(1e9) === PROF_NIVEL_MAX, "teto no nível 100");
ok(profXpParaProximo(50) > profXpParaProximo(10) && profXpParaProximo(5) > profXpParaProximo(1) && [...Array(98)].every((_, i) => profXpParaProximo(i + 2) >= profXpParaProximo(i + 1)), "cada nível pede mais (ou igual) XP");
ok(profGrauMinimo(1) === 1 && profGrauMinimo(20) === 2 && profGrauMinimo(99) === 5, "grau mínimo cresce com o nível");
ok(grauDoInimigo(1) === 1 && grauDoInimigo(5) === 2 && grauDoInimigo(10) === 3 && grauDoInimigo(30) === 5, "grau do inimigo pelo nível");
ok(profXpDoAbate(0, 1, false) > 0, "nível 1 ganha com inimigo de grau 1");
const xp20 = profXpAcumulado(20);
ok(profXpDoAbate(xp20, 2, false) === 0 && profXpDoAbate(xp20, 6, false) > 0, "abaixo do grau mínimo não dá XP");
ok(profXpDoAbate(0, 1, true) > profXpDoAbate(0, 1, false), "chefe rende mais");
ok(profXpDoAbate(profXpAcumulado(100), 99, true) === 0, "nível 100 não ganha");

const montante = chaveProficiencia("montante_epic")!, larga = chaveProficiencia("espada_larga_rare")!;
ok(montante.chave === "arma:montante" && montante.grupo === larga.grupo && montante.chave !== larga.chave, "armas da mesma classe dividem grupo");
ok(chaveProficiencia("escudo_guerra_legendary")!.chave === "sec:escudo_guerra", "chave da secundária sem raridade");
ok(chaveProficiencia("warrior_armor_epic")!.chave === "peca:warrior_armor" && chaveProficiencia("pocao_de_vida") === null && chaveProficiencia("cape_sobrevivente_epic") === null, "peça sim; poção e capa não");
ok(Object.keys(WEAPON_TYPES).every((t) => CHAVES_PROFICIENCIA.has(`arma:${t}`)), "todo tipo de arma tem chave");
ok(chaveProficiencia("arco_longo_epic")!.grupo !== montante.grupo, "grupos separados por classe");

const xp = { "arma:montante": profXpAcumulado(100), "arma:espada_larga": profXpAcumulado(51), "arma:espada_1m": profXpAcumulado(1) };
const proprio = 100 * PROF_BONUS_POR_NIVEL;
ok(Math.abs(profBonusDaChave(montante, xp) - (proprio + PROF_PARCELA_IRMAS * (51 + 1 + 1) * PROF_BONUS_POR_NIVEL)) < 0.01, "bônus = própria + parcela das irmãs");
ok(Math.abs(profBonusDaChave(montante, {}) - PROF_BONUS_POR_NIVEL * (1 + PROF_PARCELA_IRMAS * 3)) < 0.01, "sem XP: nível 1");
const eq: any = Object.fromEntries(EQUIP_SLOTS.map((s) => [s, null])); eq.weapon = "montante_epic";
ok(Math.abs(profBonusTotal(eq, xp, "warrior") - profBonusDaChave(montante, xp)) < 0.01 && profBonusTotal(eq, xp, "mage") === 0, "total só da classe do item");
const g = gearBonuses(eq, "warrior");
ok(aplicarProficiencia(g, eq, xp, "warrior").dmgPct > g.dmgPct && g.dmgPct === gearBonuses(eq, "warrior").dmgPct, "aplica sem mutar");
ok(poderDoEquipamento("warrior", 10, eq, xp) > poderDoEquipamento("warrior", 10, eq), "poder cresce com proficiência");
ok(PROF_MARCOS.join() === "1,25,50,75,100" && profLinha("arma:montante", profXpAcumulado(30)).marcos.join() === "1,25", "marcos expostos");
ok(profXpParaProximo(1) <= 4 && profXpParaProximo(99) > 300 * profXpParaProximo(1), "curva exponencial: 1→2 rápido, 99→100 muito mais lento");
ok([2, 10, 50, 98].every((n) => profXpParaProximo(n + 1) / profXpParaProximo(n) > 1.03), "cada nível cresce por fator");
