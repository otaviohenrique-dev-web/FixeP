// Teste unitário dos SLOTS de habilidade (Fase 2A): E vem da arma, D/R/F da peça + escolha, Q/W fixas, dados completos.
// Uso: npx tsx test/slots.unit.ts  (a partir de packages/server)
import {
  SLOT_IDS, SLOTS_PECA, SLOT_PECA, ARMA_E, OPCOES_PECA, WEAPON_TYPES, ITEMS, CLASS_DEFS, GEAR_CLASSES, skillDoSlot, limparEscolhasPeca, slotAction, slotProvisorio,
  pecaValidaParaSlot, opcoesDaPeca, classAction, type CharClass,
} from "@frixep/shared";

let falhas = 0, total = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { total++; if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };

console.log("== Dados");
check("todo tipo de arma tem exatamente 1 skill E, existente na classe dela", Object.values(WEAPON_TYPES).every((w) => !!ARMA_E[w.id] && classAction(w.cls, ARMA_E[w.id].skill).name.length > 0));
check("ARMA_E não tem arma inexistente", Object.keys(ARMA_E).every((k) => !!WEAPON_TYPES[k]));
check("cada classe tem 3 opções em D, R e F, todas válidas", GEAR_CLASSES.every((c) => SLOTS_PECA.every((s) => OPCOES_PECA[c][s].length === 3 && OPCOES_PECA[c][s].every((o) => classAction(c, o.skill).name.length > 0))));
check("as 3 opções de um slot são diferentes entre si", GEAR_CLASSES.every((c) => SLOTS_PECA.every((s) => new Set(OPCOES_PECA[c][s].map((o) => o.skill)).size === 3)));
check("8 slots: ataque, Q, W, E, D, R, F, esquiva", SLOT_IDS.join() === "attack,q,w,e,d,r,f,dodge");
check("Montante = Queda do Colosso; Arco Longo = Salva Final; Cajado Sagrado = Luz Divina; Orbe = Meteoro",
  ARMA_E.montante.skill === "ultimate" && ARMA_E.arco_longo.skill === "ultimate" && ARMA_E.cajado_sagrado.skill === "ultimate" && ARMA_E.orbe_instavel.skill === "ultimate");
check("Arco Curto = Chuva; Cetro = Julgamento; Cajado Arcano = Chuva de Fogo", ARMA_E.arco_curto.skill === "skill3" && ARMA_E.cetro.skill === "skill3" && ARMA_E.cajado_arcano.skill === "skill3");

console.log("== Resolução");
const vazio = {};
check("Q, W, ataque e esquiva valem sem nada equipado", skillDoSlot("warrior", "q", vazio, {}) === "skill1" && skillDoSlot("warrior", "w", vazio, {}) === "skill2" && skillDoSlot("warrior", "attack", vazio, {}) === "attack" && skillDoSlot("warrior", "dodge", vazio, {}) === "dodge");
check("sem arma, o E está vazio", skillDoSlot("warrior", "e", vazio, {}) === null);
check("E vem da arma: Montante → Queda do Colosso (ultimate)", skillDoSlot("warrior", "e", { weapon: "montante_common" }, {}) === "ultimate");
check("E muda com a arma: Espada Larga → Redemoinho de Lâminas", skillDoSlot("warrior", "e", { weapon: "espada_larga_common" }, {}) === "w_redemoinho");
check("arma de outra classe não dá E", skillDoSlot("warrior", "e", { weapon: "arco_longo_common" }, {}) === null);
check("sem peça, D/R/F ficam vazios", (["d", "r", "f"] as const).every((s) => skillDoSlot("warrior", s, vazio, {}) === null));
const eq = { helmet: "warrior_helmet_common", armor: "warrior_armor_rare", boots: "warrior_boots_epic" };
check("com as peças, D/R/F usam a 1ª opção por padrão", (["d", "r", "f"] as const).every((s) => skillDoSlot("warrior", s, eq, {}) === OPCOES_PECA.warrior[s][0].skill));
check("a escolha por peça troca a skill do slot", skillDoSlot("warrior", "r", eq, { r: 2 }) === OPCOES_PECA.warrior.r[2].skill && skillDoSlot("warrior", "d", eq, { r: 2 }) === OPCOES_PECA.warrior.d[0].skill);
check("peça de outra classe não vale", skillDoSlot("warrior", "d", { helmet: "mage_helmet_common" }, {}) === null && !pecaValidaParaSlot("mage_helmet_common", "warrior", "d"));
check("peça no slot errado não vale (botas no D)", skillDoSlot("warrior", "d", { helmet: "warrior_boots_common" }, {}) === null);
check("a capa não dá skill", !SLOTS_PECA.some((s) => SLOT_PECA[s] === "armor" && false) && pecaValidaParaSlot("warrior_cape_common", "warrior", "d") === false);
check("opcoesDaPeca devolve as 3 opções", opcoesDaPeca("mage", "f").length === 3);
check("slotAction devolve a definição efetiva da skill", slotAction("warrior", "e", { weapon: "montante_common" }, {})?.def.name === "Queda do Colosso" && slotAction("warrior", "e", {}, {}) === null);
check("provisória marcada onde a 2B ainda não chegou (Besta E, Arqueiro R opção 2); real não (Guerreiro inteiro, Montante E)",
  slotProvisorio("archer", "e", { weapon: "besta_common" }, {}) && slotProvisorio("archer", "r", { armor: "archer_armor_rare" }, { r: 1 }) && !slotProvisorio("warrior", "e", { weapon: "espada_larga_common" }, {}) && !slotProvisorio("warrior", "r", eq, { r: 1 }) && !slotProvisorio("warrior", "e", { weapon: "montante_common" }, {}));
for (const c of GEAR_CLASSES as readonly CharClass[]) {
  const w = Object.values(WEAPON_TYPES).filter((x) => x.cls === c).map((x) => `${x.id}_common`).filter((id) => !!ITEMS[id]);
  check(`${c}: toda arma equipada resolve um E`, w.length >= 3 && w.every((id) => skillDoSlot(c, "e", { weapon: id }, {}) !== null));
}

console.log("== Escolhas (limpeza)");
check("JSON inválido vira {}", Object.keys(limparEscolhasPeca("{lixo")).length === 0 && Object.keys(limparEscolhasPeca(null)).length === 0);
check("índices fora de 1–2, slots desconhecidos e tipos errados somem", JSON.stringify(limparEscolhasPeca('{"d":1,"r":5,"f":"2","x":1,"e":2}')) === '{"d":1}');
check("0 é o padrão (não grava) e 2 vale", JSON.stringify(limparEscolhasPeca({ d: 0, f: 2 })) === '{"f":2}');

console.log(`\n${total - falhas}/${total} testes passaram`);
if (falhas) process.exit(1);
