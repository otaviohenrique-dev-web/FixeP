// Skills do GUERREIRO (Fase 2B): dados, ligação aos slots e efeitos. Uso: npx tsx test/guerreiro2b.unit.ts  (a partir de packages/server)
import { ARMA_E, OPCOES_PECA, classAction, skillDoSlot, skillTooltip, SKILL_TEXT, EXTRA_SPECS, BUFFS, CLASS_DEFS, type ActionDef } from "@frixep/shared";

let falhas = 0, total = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { total++; if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };
const W = (k: string): ActionDef => classAction("warrior", k);

console.log("== Armas (E)");
check("Montante = Queda do Colosso (a ultimate de sempre: dano em área + atordoa 1,8 s)", ARMA_E.montante.skill === "ultimate" && W("ultimate").stunS === 1.8 && W("ultimate").name === "Queda do Colosso");
check("Espada Larga = Redemoinho de Lâminas: giro (ring) com dano e lentidão 30% por 2 s (V2: cd 24, custo 50, dano 26)", ARMA_E.espada_larga.skill === "w_redemoinho" && W("w_redemoinho").kind === "ring" && W("w_redemoinho").offset === 0 && W("w_redemoinho").dmg! > 0 && W("w_redemoinho").slowPct === 30 && W("w_redemoinho").slowS === 2 && W("w_redemoinho").cd === 24 && W("w_redemoinho").cost === 50 && W("w_redemoinho").dmg === 26);
check("Lâmina Rúnica = Sentença Rúnica: selo (rain) com dano e quebra de defesa 20% por 5 s (V2: cd 30, custo 60, dano 30)", ARMA_E.lamina_runica.skill === "w_sentenca" && W("w_sentenca").kind === "rain" && W("w_sentenca").shredPct === 20 && W("w_sentenca").shredS === 5 && W("w_sentenca").cd === 30 && W("w_sentenca").cost === 60 && W("w_sentenca").dmg === 30);
check("Espada de Uma Mão = Golpe Cruzado: avanço curto, dois golpes (2º crítico garantido)", ARMA_E.espada_1m.skill === "w_cruzado" && W("w_cruzado").kind === "dashHit" && W("w_cruzado").dash! <= 3.5 && W("w_cruzado").twinCrit === true && W("w_cruzado").dmg === 22 && W("w_cruzado").cd === 28 && W("w_cruzado").cost === 55);
check("nenhuma arma do Guerreiro ficou provisória", ["montante", "espada_larga", "lamina_runica", "espada_1m"].every((a) => !ARMA_E[a].todo2b));
check("recargas das ultimates de arma (V2): Colosso 40, Redemoinho 24, Sentença 30, Cruzado 28", W("ultimate").cd === 40 && W("w_redemoinho").cd === 24 && W("w_sentenca").cd === 30 && W("w_cruzado").cd === 28);

console.log("== Elmo (D)");
const D = OPCOES_PECA.warrior.d.map((o) => o.skill);
check("D = Brado de Guerra · Foco de Batalha · Olhar Aterrador", D.join() === "w_brado,w_foco,w_olhar" && D.map((k) => W(k).name).join() === "Brado de Guerra,Foco de Batalha,Olhar Aterrador");
check("Brado de Guerra: aliados em volta +dano (provocar fica com o Escudo de Aço)", W("w_brado").kind === "support" && W("w_brado").dmgPct! > 0 && W("w_brado").radius! > 0 && !W("w_brado").tauntS);
check("Grito de Guerra: provoca em área por 4 s, sem reduzir dano", W("w_grito").kind === "tauntBuff" && W("w_grito").tauntS === 4 && W("w_grito").tauntRadius! > 0 && !W("w_grito").reduction);
check("Olhar Aterrador: lentidão 40% por 3 s em área", W("w_olhar").slowPct === 40 && W("w_olhar").slowS === 3 && W("w_olhar").radius! >= 4);
check("Foco de Batalha: +60% velocidade de ataque por 5 s (em si)", W("w_foco").kind === "selfBuff" && W("w_foco").hasteAtkPct === 60 && W("w_foco").hasteS === 5);

console.log("== Peitoral (R)");
const R = OPCOES_PECA.warrior.r.map((o) => o.skill);
check("R = Cura de Emergência (padrão) · Fúria Sanguinária · Escudo de Aço", R.join() === "pc_emergencia,w_furia,skill3" && W("skill3").name === "Escudo de Aço" && W("skill3").reduction === 0.5 && W("skill3").buffS === 5);
check("Muralha Inabalável: aliados próximos -25% de dano por 4 s", W("w_muralha").kind === "support" && W("w_muralha").guardPct === 25 && W("w_muralha").guardS === 4 && W("w_muralha").radius! > 0);
check("Fúria Sanguinária: +dano por 6 s e custa vida", W("w_furia").selfDmgPct! > 0 && W("w_furia").selfDmgS === 6 && W("w_furia").hpCostPct! > 0 && W("w_furia").hpCostPct! < 50);

console.log("== Botas (F)");
const F = OPCOES_PECA.warrior.f.map((o) => o.skill);
check("F = Salto Sísmico · Passada Veloz · Pisão", F.join() === "w_salto,w_passada,w_pisao");
check("Salto Sísmico: pulo (dashHit com impacto na chegada) com dano e lentidão, sem atordoar (a Investida já atordoa)", W("w_salto").kind === "dashHit" && W("w_salto").landing === true && W("w_salto").dmg! > 0 && !W("w_salto").stunS && W("w_salto").slowPct! > 0);
check("Passada Veloz: +40% de velocidade de movimento por 4 s", W("w_passada").kind === "selfBuff" && W("w_passada").moveHastePct === 40 && W("w_passada").buffS === 4);
check("Pisão Repulsor: área pequena, dano e empurrão (sem repetir a lentidão do Olhar)", W("w_pisao").kind === "nova" && W("w_pisao").radius! <= 2.6 && W("w_pisao").dmg! > 0 && W("w_pisao").knock! > 0 && !W("w_pisao").slowPct);
check("custo de skill de peça entre 20 e 40 de Fúria; recarga de 8 a 25 s", [...D, ...R, ...F].every((k) => W(k).cost! >= 20 && W(k).cost! <= 40 && W(k).cd >= 8 && W(k).cd <= 25));
check("nenhuma opção do Guerreiro é provisória", [...OPCOES_PECA.warrior.d, ...OPCOES_PECA.warrior.r, ...OPCOES_PECA.warrior.f].every((o) => !o.todo2b));

console.log("== Resolução e textos");
check("skillDoSlot resolve as skills novas pelo equipamento", skillDoSlot("warrior", "e", { weapon: "lamina_runica_common" }, {}) === "w_sentenca" && skillDoSlot("warrior", "f", { boots: "warrior_boots_common" }, { f: 2 }) === "w_pisao");
check("as skills novas não entram em CLASS_DEFS.actions (o pool fixo de 5 não muda)", Object.keys(CLASS_DEFS.warrior.actions).length === 5 && Object.keys(EXTRA_SPECS.warrior ?? {}).every((k) => !(k in CLASS_DEFS.warrior.actions)));
check("toda skill nova tem texto de dica e balão com números", Object.keys(EXTRA_SPECS.warrior!).every((k) => { const d = W(k); const t = skillTooltip(d, "Fúria"); return !!SKILL_TEXT[d.name] && t.stats.length > 0; }));
check("buff novo (Fúria Sanguinária) existem para a HUD", !!BUFFS.fury);

console.log(`\n${total - falhas}/${total} testes passaram`);
if (falhas) process.exit(1);
