// look (servidor) -> camadas (cliente). Uso (em packages/client): npm run test:sprites
import { camadasDoLook, chaveCamadas } from "../src/look-camadas";
import { montarLook } from "@frixep/shared";

let falhas = 0;
const check = (n: string, ok: boolean, d = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  -> " + d : ""}`); };
const vazio = { weapon: null, offhand: null, helmet: null, armor: null, boots: null, cape: null };

const nu = camadasDoLook(montarLook(vazio), "warrior");
check("guerreiro nu: corpo + roupa + cabelo", !!nu && nu.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo");
const cheio = camadasDoLook(montarLook({ ...vazio, armor: "warrior_armor_epic", weapon: "espada_1m_rare" }), "warrior");
const arm = cheio?.camadas.find((c) => c.slot === "armadura"), arma = cheio?.camadas.find((c) => c.slot === "arma");
check("couraça e espada entram com a raridade do look", arm?.raridade === "epic" && arma?.raridade === "rare" && !!arm?.acento && !!arma?.acento);
check("trocar a raridade muda a chave (remonta)", chaveCamadas(cheio) !== chaveCamadas(camadasDoLook(montarLook({ ...vazio, armor: "warrior_armor_rare", weapon: "espada_1m_rare" }), "warrior")));
check("classe sem arte devolve null (desenho atual)", camadasDoLook(montarLook(vazio), "ghost") === null);
const arq = camadasDoLook(montarLook({ ...vazio, armor: "archer_armor_epic", weapon: "arco_curto_rare" }), "archer");
check("arqueiro: gibão e arco entram com a raridade do look", !!arq && arq.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo,armadura,arma" && arq.camadas.find((c) => c.slot === "armadura")?.raridade === "epic" && arq.camadas.find((c) => c.slot === "arma")?.stem === "arco_cacador_archer");
check("arqueiro nu: corpo + roupa + cabelo do arqueiro", camadasDoLook(montarLook(vazio), "archer")?.camadas.map((c) => c.stem).join() === "corpo_base_archer_m1,roupa_basica_archer_m,cabelo_longo_archer_m1");
check("arqueiro não usa arte do guerreiro (espada/couraça ignoradas)", camadasDoLook("m0.h0|espada_1m:3|-|-|warrior_armor:3|-|-", "archer")?.camadas.length === 3);
check("besta sem arte própria: sem camada de arma", !camadasDoLook(montarLook({ ...vazio, weapon: "besta_rare" }), "archer")?.camadas.some((c) => c.slot === "arma"));
const cle = camadasDoLook(montarLook({ ...vazio, armor: "cleric_armor_epic", weapon: "maca_rare" }), "cleric");
check("clérigo: vestes e maça entram com a raridade do look", !!cle && cle.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo,armadura,arma" && cle.camadas.find((c) => c.slot === "armadura")?.raridade === "epic" && cle.camadas.find((c) => c.slot === "arma")?.stem === "maca_aco_cleric");
check("clérigo nu: corpo + roupa + cabelo do clérigo", camadasDoLook(montarLook(vazio), "cleric")?.camadas.map((c) => c.stem).join() === "corpo_base_cleric_m1,roupa_basica_cleric_m,cabelo_bob_cleric_m1");
check("cetro usa a maça; cajado (2 mãos) sem camada de arma", camadasDoLook(montarLook({ ...vazio, weapon: "cetro_rare" }), "cleric")?.camadas.some((c) => c.stem === "maca_aco_cleric") === true && !camadasDoLook(montarLook({ ...vazio, weapon: "cajado_sagrado_rare" }), "cleric")?.camadas.some((c) => c.slot === "arma"));
check("look vazio/lixo devolve null", camadasDoLook("", "warrior") === null && camadasDoLook("xyz", "warrior") === null && camadasDoLook(undefined, "warrior") === null);
const desc = camadasDoLook("m0.h0|inventado:2|-|-|zzz:9|-|-", "warrior");
check("ids visuais sem arte não desenham a peça (o resto fica)", !!desc && desc.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo");
const idx = camadasDoLook("m0.h0|espada_1m:99|-|-|warrior_armor:x|-|-", "warrior");
check("raridade inválida vira peça vazia", !!idx && !idx.camadas.some((c) => c.slot === "arma" || c.slot === "armadura"));
const mag = camadasDoLook(montarLook({ ...vazio, armor: "mage_armor_epic", weapon: "varinha_rare" }), "mage");
check("mago: roupão e varinha entram com a raridade do look; cabeça e cabelo continuam à mostra", !!mag && mag.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo,armadura,arma" && mag.camadas.find((c) => c.slot === "armadura")?.raridade === "epic" && mag.camadas.find((c) => c.slot === "arma")?.stem === "varinha_carvalho_mage");
check("mago nu: corpo + roupa + cabelo do mago", camadasDoLook(montarLook(vazio), "mage")?.camadas.map((c) => c.stem).join() === "corpo_base_mage_m1,roupa_basica_mage_m,cabelo_rabo_mage_m1");
const magE = camadasDoLook(montarLook({ ...vazio, armor: "mage_armor_epic", helmet: "mage_helmet_rare", boots: "mage_boots_rare", weapon: "varinha_rare" }), "mage");
check("mago com elmo e botas: capuz (cobre o cabelo) e botas são camadas próprias", !!magE && magE.camadas.map((c) => c.slot).join() === "corpo,roupa,armadura,elmo,botas,arma" && magE.camadas.find((c) => c.slot === "elmo")?.stem === "capuz_arcano_mage_m" && magE.camadas.find((c) => c.slot === "botas")?.raridade === "rare");
check("mago só com botas: cabelo à mostra, sem elmo", camadasDoLook(montarLook({ ...vazio, boots: "mage_boots_common" }), "mage")?.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo,botas");
check("cajado arcano (2 mãos) sem camada de arma", !camadasDoLook(montarLook({ ...vazio, weapon: "cajado_arcano_rare" }), "mage")?.camadas.some((c) => c.slot === "arma"));
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
