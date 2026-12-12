// Teste unitário dos 5 afixos que antes só existiam no catálogo: Sorte do Saque, Vontade de Ferro, Perfuração,
// Barreira Inicial e Pés Leves. Regras puras (shared) + o caminho real do loot (rollMobLoot / rollChestLoot).
// Uso: npx tsx test/afixos-efeitos.unit.ts  (a partir de packages/server)
import {
  AFIXOS, AFIXO_BY_ID, AFIXO_TETO, BARREIRA_DURACAO_S, BARREIRA_RECARGA_S, afixoElegivel, afixoLinha, afixoStats, valorDoAfixo, sortearAfixos,
  chanceComSorte, chanceExtraBau, duracaoControle, fracaoPerfurada, multVelocidadeAfixo, barreiraAoEntrarEmCombate, gearBonuses, ZONES, EQUIP_SLOTS, type Rarity,
} from "@frixep/shared";
import { rollMobLoot, rollChestLoot } from "../src/game/loot";

let falhas = 0;
const check = (nome: string, ok: boolean, d = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${d ? "  -> " + d : ""}`); };
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const IDS = ["sorte_do_saque", "vontade_de_ferro", "perfuracao", "barreira_inicial", "pes_leves"];
const CAMPO: Record<string, string> = { sorte_do_saque: "lootPct", vontade_de_ferro: "ccResist", perfuracao: "pierce", barreira_inicial: "barrier", pes_leves: "moveSpeed" };

console.log("== Catálogo: os 5 têm efeito ligado");
for (const id of IDS) {
  const a = AFIXO_BY_ID[id];
  check(`${id}: efeito ligado em ${CAMPO[id]}`, a.efeito?.tipo === "stat" && a.efeito.campo === CAMPO[id]);
  check(`${id}: elegível e com valor na raridade mínima`, afixoElegivel(a, a.alvo === "arma" ? "weapon" : "armor", a.minRaridade) && valorDoAfixo(id, a.minRaridade) > 0);
  const st = afixoStats([id], "epic")[CAMPO[id] as keyof ReturnType<typeof afixoStats>];
  check(`${id}: afixoStats soma o valor da raridade`, st === valorDoAfixo(id, "epic") && st > 0, `${st}`);
}
check("nenhum afixo do catálogo ficou sem efeito", AFIXOS.every((a) => a.efeito !== null));
const sorteados = Array.from({ length: 2000 }, (_, i) => sortearAfixos((["armor", "boots", "cape", "helmet"] as const)[i % 4], (["common", "rare", "epic", "legendary"] as Rarity[])[i % 4], seeded(i + 7))).flat();
check("os afixos de defesa novos agora saem no sorteio", ["pes_leves", "vontade_de_ferro", "barreira_inicial", "sorte_do_saque"].every((id) => sorteados.includes(id)));
check("perfuração é do alvo arma", AFIXO_BY_ID.perfuracao.alvo === "arma");

console.log("\n== Texto mostrado bate com o efeito");
check("Vontade de Ferro não promete lentidão (jogador só sofre atordoamento e raiz)", !AFIXO_BY_ID.vontade_de_ferro.descricao.includes("lentidão") && AFIXO_BY_ID.vontade_de_ferro.descricao.includes("enraizamento"));
check("Barreira Inicial cita duração e recarga reais", AFIXO_BY_ID.barreira_inicial.descricao.includes(`${BARREIRA_DURACAO_S} s`) && AFIXO_BY_ID.barreira_inicial.descricao.includes(`${BARREIRA_RECARGA_S} s`));
check("linha do tooltip mostra o valor", afixoLinha("pes_leves", "epic").startsWith("Pés Leves: +8%") && afixoLinha("barreira_inicial", "epic").startsWith("Barreira Inicial: +15 de vida"));

console.log("\n== Pés Leves (velocidade)");
check("sem afixo = x1", multVelocidadeAfixo(0) === 1);
check("+10% = x1,10", Math.abs(multVelocidadeAfixo(10) - 1.1) < 1e-9);
check("teto de +25% mesmo somando várias peças", multVelocidadeAfixo(80) === 1 + AFIXO_TETO.moveSpeed / 100);
check("negativo não reduz", multVelocidadeAfixo(-5) === 1);
check("maior valor de item (ancestral) fica abaixo do teto", valorDoAfixo("pes_leves", "ancestral") < AFIXO_TETO.moveSpeed);

console.log("\n== Vontade de Ferro (resistência a controle)");
check("sem afixo mantém a duração", duracaoControle(2, 0) === 2);
check("20% encurta 2 s para 1,6 s", Math.abs(duracaoControle(2, 20) - 1.6) < 1e-9);
check("teto de 50%: nunca zera o controle", duracaoControle(2, 999) === 1);
check("duração 0 continua 0", duracaoControle(0, 20) === 0);

console.log("\n== Perfuração (ignora parte da defesa)");
check("sem afixo não muda a fração", fracaoPerfurada(0.4, 0) === 0.4);
check("12% sobre proteção de 60% (passa 0,4): passa 0,4+0,6*0,12", Math.abs(fracaoPerfurada(0.4, 12) - 0.472) < 1e-9);
check("alvo sem proteção (fração 1) não ganha dano extra", fracaoPerfurada(1, 30) === 1);
check("nunca passa de 100% do dano, mesmo com valor absurdo", fracaoPerfurada(0.1, 9999) <= 1 && fracaoPerfurada(0.1, 9999) === 0.1 + 0.9 * AFIXO_TETO.pierce / 100);
check("fração acima de 1 (alvo vulnerável) é limitada a 1", fracaoPerfurada(1.4, 10) === 1);

console.log("\n== Barreira Inicial (escudo ao entrar em combate)");
check("sem afixo: nada", barreiraAoEntrarEmCombate(0, 100, -1e9, 0, 6) === 0);
check("fora de combate e pronta: nasce o escudo cheio", barreiraAoEntrarEmCombate(25, 100, 50, 0, 6) === 25);
check("já em combate (último dano há 2 s): não renasce no meio da luta", barreiraAoEntrarEmCombate(25, 100, 98, 0, 6) === 0);
check("recarga ainda correndo: nada", barreiraAoEntrarEmCombate(25, 100, 50, 130, 6) === 0);
check("passada a recarga e a pausa: nasce de novo", barreiraAoEntrarEmCombate(25, 131, 50, 130, 6) === 25);
check("recarga mínima de 30 s é maior que a duração do escudo", BARREIRA_RECARGA_S > BARREIRA_DURACAO_S);
// ciclo completo simulado: escudo no 1º golpe, golpes seguidos não recarregam, depois da pausa recarrega
{
  let combatAt = -1e9, pronto = 0, nasceu = 0;
  const golpe = (t: number) => { const v = barreiraAoEntrarEmCombate(25, t, combatAt, pronto, 6); if (v > 0) { nasceu++; pronto = t + BARREIRA_RECARGA_S; } combatAt = t; };
  for (let t = 0; t < 20; t += 1) golpe(t); // 20 s de luta contínua
  check("20 s de luta contínua: 1 escudo só", nasceu === 1, `${nasceu}`);
  golpe(60); // pausou e voltou
  check("depois da pausa e da recarga: segundo escudo", nasceu === 2, `${nasceu}`);
}

console.log("\n== Sorte do Saque (chance de equipamento)");
check("sem afixo: chance igual", chanceComSorte(0.3, 0) === 0.3);
check("+12% multiplica por 1,12", Math.abs(chanceComSorte(0.3, 12) - 0.336) < 1e-9);
check("chance nunca passa de 100%", chanceComSorte(0.95, 30) === 1);
check("teto de +30% mesmo somando peças", chanceComSorte(0.5, 500) === chanceComSorte(0.5, AFIXO_TETO.lootPct));
check("baú: sem afixo, nenhuma chance de item extra", chanceExtraBau(0) === 0);
check("baú: chance extra = bônus (cap 30%)", chanceExtraBau(12) === 0.12 && chanceExtraBau(500) === 0.3);
const zona = Object.values(ZONES).find((z) => z.boss && z.drops.gear > 0 && z.drops.gear < 0.5)!;
const N = 20000;
const contaGear = (sorte: number) => { let n = 0; const rng = seeded(99); for (let i = 0; i < N; i++) n += rollMobLoot(zona, rng, "warrior", 10, "skeleton", sorte).filter((d) => d.af !== undefined).length; return n; };
const base = contaGear(0), com = contaGear(30);
check("loot real: +30% de sorte rende ~30% mais equipamentos (e não mais que 35%)", com > base * 1.15 && com < base * 1.35, `base=${base} com=${com}`);
const bauBase = (() => { let n = 0; const rng = seeded(5); for (let i = 0; i < 4000; i++) n += rollChestLoot(zona, rng, "warrior", 3, 0).length; return n; })();
const bauSorte = (() => { let n = 0; const rng = seeded(5); for (let i = 0; i < 4000; i++) n += rollChestLoot(zona, rng, "warrior", 3, 30).length; return n; })();
const extra = (bauSorte - bauBase) / 4000;
check("baú real: +30% dá ~0,3 equipamento extra por baú (limite 1 extra)", extra > 0.2 && extra < 0.4, `${extra.toFixed(3)}`);
check("economia: o teto impede sorte maior que 30% no loot", (() => { let n = 0; const rng = seeded(99); for (let i = 0; i < N; i++) n += rollMobLoot(zona, rng, "warrior", 10, "skeleton", 9999).filter((d) => d.af !== undefined).length; return n === com; })());

console.log("\n== Soma nas peças equipadas (gearBonuses)");
{
  const b = gearBonuses({ ...Object.fromEntries(EQUIP_SLOTS.map((x) => [x, null])), boots: "warrior_boots_epic" } as never, "warrior", { boots: ["pes_leves", "barreira_inicial"] } as never);
  check("gearBonuses soma Pés Leves e Barreira Inicial do item epic", b.af.moveSpeed === 8 && b.af.barrier === 15, `${b.af.moveSpeed}/${b.af.barrier}`);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
