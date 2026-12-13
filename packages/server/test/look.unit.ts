// look (personagem modular, M3): derivado do equipamento, sem vazar refino/afixos/nível. Uso: npx tsx test/look.unit.ts (em packages/server)
import { montarLook, lerLook, ITEMS, RARITIES } from "@frixep/shared";
import { equipFromSlot, unequip, equipAtivo, emptyInventory, addItem } from "../src/game/inventory.js";

let falhas = 0;
const check = (n: string, ok: boolean, d = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  -> " + d : ""}`); };
const vazio = { weapon: null, offhand: null, helmet: null, armor: null, boots: null, cape: null };

check("sem equipamento: só corpo.cabelo e traços", montarLook(vazio) === "m0.h0|-|-|-|-|-|-");
const l = montarLook({ ...vazio, weapon: "espada_1m_epic", armor: "warrior_armor_rare" });
check("formato posicional visual:indice", l === "m0.h0|espada_1m:4|-|-|warrior_armor:3|-|-", l);
check("raridades diferentes partilham o visual (familia)", montarLook({ ...vazio, weapon: "espada_1m_junk" }).includes("espada_1m:0") && montarLook({ ...vazio, weapon: "espada_1m_ancestral" }).includes("espada_1m:7"));
check("todo item tem visual coerente (padrao = id)", Object.values(ITEMS).every((d) => (d.visual ?? d.id).length > 0));
check("id desconhecido vira traço", montarLook({ ...vazio, weapon: "nao_existe_x" }) === "m0.h0|-|-|-|-|-|-");
const p = lerLook(l);
check("lerLook devolve as pecas", p?.pecas.weapon?.visual === "espada_1m" && p.pecas.weapon.rar === RARITIES.indexOf("epic") && p.pecas.helmet === null);
check("lerLook tolera lixo", lerLook("") === null && lerLook("abc") === null && lerLook("m0.h0|x:9999|y|:3|-|-|-")?.pecas.weapon === null);
check("nao vaza refino/afixos/nivel (so ids e raridade)", !/\+|\d{2,}|afix|gem|ref/i.test(l.replace(/m0\.h0/, "")), l);

// equipar / desequipar pelo inventario real
const inv = emptyInventory();
addItem(inv, "espada_1m_rare", 1, undefined, 7); // refino +7: não pode aparecer no look
const antes = montarLook(equipAtivo(inv));
const idx = inv.slots.findIndex((s: any) => s?.id === "espada_1m_rare");
equipFromSlot(inv, idx, 99, "warrior");
const depois = montarLook(equipAtivo(inv));
check("equipar muda o look", antes !== depois && depois.includes("espada_1m:3"), depois);
check("refino +7 não vaza", !depois.includes("7") && depois === "m0.h0|espada_1m:3|-|-|-|-|-", depois);
unequip(inv, "weapon");
check("desequipar volta ao look anterior", montarLook(equipAtivo(inv)) === antes);
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
