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
check("classe sem arte devolve null (desenho atual)", camadasDoLook(montarLook(vazio), "mage") === null);
check("look vazio/lixo devolve null", camadasDoLook("", "warrior") === null && camadasDoLook("xyz", "warrior") === null && camadasDoLook(undefined, "warrior") === null);
const desc = camadasDoLook("m0.h0|inventado:2|-|-|zzz:9|-|-", "warrior");
check("ids visuais sem arte não desenham a peça (o resto fica)", !!desc && desc.camadas.map((c) => c.slot).join() === "corpo,roupa,cabelo");
const idx = camadasDoLook("m0.h0|espada_1m:99|-|-|warrior_armor:x|-|-", "warrior");
check("raridade inválida vira peça vazia", !!idx && !idx.camadas.some((c) => c.slot === "arma" || c.slot === "armadura"));
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
