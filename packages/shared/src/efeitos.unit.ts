// Regras de sistema dos efeitos (Skills V2): resistência progressiva a controle e não-acúmulo. Funções puras.
// Uso (a partir de packages/server): npx tsx ../shared/src/efeitos.unit.ts
import {
  CC_JANELA_S, CC_REDUCAO, RAIZ_MAX_PVP_S, LENTIDAO_TETO_PCT, QUEBRA_TETO_PCT, aplicarResistenciaCc, historicoCcVazio,
  raizEmJogador, multCuraPropria, CURA_PROPRIA_DUELO_MULT, lentidaoEfetiva, quebraEfetiva, combinarMaior, BOSS_CC_RESIST,
} from "./index";

let falhas = 0;
const check = (nome: string, ok: boolean, det = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${det ? "  -> " + det : ""}`); };

console.log("== Constantes");
check("janela de 12 s", CC_JANELA_S === 12);
check("curva 100% / 50% / 25%", CC_REDUCAO.join() === "1,0.5,0.25");
check("raiz máxima inicial em jogador = 2 s", RAIZ_MAX_PVP_S === 2 && raizEmJogador(3.5) === 2 && raizEmJogador(1.2) === 1.2);
check("tetos: lentidão 50%, quebra 20%", LENTIDAO_TETO_PCT === 50 && QUEBRA_TETO_PCT === 20);
check("chefes mantêm a resistência a controle atual (BOSS_CC_RESIST = 0,4)", BOSS_CC_RESIST === 0.4);

console.log("\n== Resistência progressiva");
{
  const h = historicoCcVazio();
  check("1ª aplicação: 100%", aplicarResistenciaCc(h, "stun", 0) === 1);
  check("2ª (stun/pull/root dividem o contador): 50%", aplicarResistenciaCc(h, "root", 2) === 0.5);
  check("3ª: 25%", aplicarResistenciaCc(h, "pull", 4) === 0.25);
  check("4ª dentro da janela: não aplica", aplicarResistenciaCc(h, "stun", 6) === 0);
  check("a tentativa que não aplicou não estende a janela", aplicarResistenciaCc(h, "stun", 11.9) === 0);
  check("passados 12 s da 1ª, volta a aplicar 50% (restam 2 na janela)", aplicarResistenciaCc(h, "stun", 12) === 0.25);
  const h2 = historicoCcVazio();
  aplicarResistenciaCc(h2, "stun", 0);
  check("depois de 12 s sem controle, volta a 100%", aplicarResistenciaCc(h2, "stun", 12.01) === 1);
  const h3 = historicoCcVazio();
  aplicarResistenciaCc(h3, "stun", 0);
  check("empurrão tem contador próprio (não gasta o do controle)", aplicarResistenciaCc(h3, "push", 1) === 1);
  check("e o controle segue contando separado", aplicarResistenciaCc(h3, "root", 2) === 0.5);
  for (let i = 0; i < 2; i++) aplicarResistenciaCc(h3, "push", 3 + i);
  check("empurrões sucessivos também esgotam (4º não aplica)", aplicarResistenciaCc(h3, "push", 6) === 0);
  check("alvos diferentes têm históricos independentes", aplicarResistenciaCc(historicoCcVazio(), "stun", 0) === 1);
}

console.log("\n== Não-acúmulo");
check("lentidão: maior efeito, sem soma", lentidaoEfetiva(30, 40) === 40 && lentidaoEfetiva(40, 30) === 40 && lentidaoEfetiva(30, 30) === 30);
check("lentidão: teto de 50%", lentidaoEfetiva(40, 70) === 50 && lentidaoEfetiva(0, 90) === 50);
check("quebra: maior efeito, sem soma, teto de 20%", quebraEfetiva(10, 15) === 15 && quebraEfetiva(15, 10) === 15 && quebraEfetiva(10, 10) === 10 && quebraEfetiva(20, 20) === 20 && quebraEfetiva(15, 40) === 20);
check("combinarMaior: nada ativo => o novo", JSON.stringify(combinarMaior({ pct: 0, ate: 0 }, { pct: 12, ate: 5 }, 1)) === JSON.stringify({ pct: 12, ate: 5 }));
check("combinarMaior: ativo expirado => o novo", combinarMaior({ pct: 15, ate: 3 }, { pct: 12, ate: 9 }, 4).pct === 12);
check("combinarMaior: novo mais forte substitui (Brado 12% depois Aura 15%)", combinarMaior({ pct: 12, ate: 8 }, { pct: 15, ate: 7 }, 3).pct === 15);
check("combinarMaior: novo mais fraco não soma nem prolonga o forte", (() => { const r = combinarMaior({ pct: 15, ate: 6 }, { pct: 12, ate: 20 }, 3); return r.pct === 15 && r.ate === 6; })());
check("combinarMaior: igual => vale o prazo maior", combinarMaior({ pct: 12, ate: 6 }, { pct: 12, ate: 9 }, 3).ate === 9);

console.log("
== Debuff de cura própria em duelo (Clérigo)");
check("sozinho contra 1 ou 2 jogadores: cura em si vale o multiplicador", multCuraPropria(0, 1) === CURA_PROPRIA_DUELO_MULT && multCuraPropria(0, 2) === CURA_PROPRIA_DUELO_MULT && CURA_PROPRIA_DUELO_MULT < 1);
check("com aliado no raio (grupo/5x5) não reduz", multCuraPropria(1, 1) === 1 && multCuraPropria(3, 5) === 1);
check("sem inimigo (PvE) ou contra muitos inimigos não reduz", multCuraPropria(0, 0) === 1 && multCuraPropria(0, 3) === 1);

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
