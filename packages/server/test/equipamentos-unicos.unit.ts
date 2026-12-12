import { classAction, GEAR_CLASSES, SET_KEYS, RARITIES, SLOT_PECA, idPecaSet, opcoesDaPeca, skillDoSlot, slotAction, arteDoItem, type CharClass } from "@frixep/shared";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../../../assets/items/", import.meta.url));
let falhas = 0;
const check = (label: string, ok: boolean) => { if (!ok) { falhas++; console.error(`FAIL ${label}`); } };

for (const cls of GEAR_CLASSES as readonly CharClass[]) for (const slot of ["d", "r", "f"] as const) {
  const part = SLOT_PECA[slot];
  const ids = SET_KEYS.map((key) => idPecaSet(cls, key, part, "rare"));
  const lists = ids.map((id) => opcoesDaPeca(cls, slot, id));
  check(`${cls}/${part}: duas opções comuns`, lists.every((list) => list.length === 3 && list[0].skill === lists[0][0].skill && list[1].skill === lists[0][1].skill));
  check(`${cls}/${part}: terceira opção própria por conjunto`, new Set(lists.map((list) => list[2].skill)).size === 3);
  for (let i = 0; i < ids.length; i++) {
    const equip = { [part]: ids[i] };
    for (let choice = 0; choice < 3; choice++) {
      const skill = lists[i][choice].skill;
      check(`${cls}/${part}/${SET_KEYS[i]}/${choice}: resolução autoritativa`, skillDoSlot(cls, slot, equip, { [slot]: choice }) === skill);
      check(`${cls}/${part}/${SET_KEYS[i]}/${choice}: definição real`, slotAction(cls, slot, equip, { [slot]: choice })?.def.name === classAction(cls, skill).name);
    }
  }
  for (const rarity of RARITIES) {
    const art = SET_KEYS.map((key) => arteDoItem(idPecaSet(cls, key, part, rarity)));
    check(`${cls}/${part}/${rarity}: caminhos distintos`, new Set(art).size === 3);
    check(`${cls}/${part}/${rarity}: PNGs existem`, art.every((id) => existsSync(`${dir}item_${id}.png`)));
  }
}
check("Círculo de Mana sustenta aliados na área", (() => { const d = classAction("mage", "mg_circulo"); return d.kind === "resourceField" && (d.manaGain ?? 0) * (d.buffS ?? 0) > (d.cost ?? 0) && (d.radius ?? 0) >= 3; })());
if (falhas) process.exit(1);
console.log("Todas as peças têm duas skills comuns, terceira exclusiva e imagem própria.");
