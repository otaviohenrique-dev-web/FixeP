import { ITEMS, EQUIP_SLOTS, custoReparo, duValido, duAposQueda, estadoDu, temDurabilidade, type EquipSlot } from "@frixep/shared";
import { validSlot, setEquipDu, setEquipAf, setEquipRf, setEquipGm, setEquipGmv, type Inventory } from "./inventory.js";

export type ReparoResult = { ok: true; msg: string } | { ok: false; error: string };

/** a peça vestida tem durabilidade? (equipamento comum; item do GM é vinculado e nunca gasta) */
const gasta = (inv: Inventory, s: EquipSlot): boolean => { const id = inv.equip[s]; return !!id && temDurabilidade(ITEMS[id]?.kind) && !inv.equipGmv?.[s]; };

/**
 * Queda no PvE: cada peça vestida perde PERDA_QUEDA pontos (para em 0). Devolve as peças que gastaram, as que
 * acabaram de quebrar e as que estão em alerta (amarelo/vermelho) depois da queda.
 * Peça que chega a 0 SOME do slot (é destruída, com afixos, refino e gemas); `perdidas` traz os ids para o aviso.
 */
export function perderDurabilidadeQueda(inv: Inventory): { gastas: EquipSlot[]; quebradas: EquipSlot[]; alerta: EquipSlot[]; perdidas: string[] } {
  const gastas: EquipSlot[] = [], quebradas: EquipSlot[] = [], alerta: EquipSlot[] = [], perdidas: string[] = [];
  for (const s of EQUIP_SLOTS) {
    if (!gasta(inv, s)) continue;
    const antes = duValido(inv.equipDu?.[s]);
    if (antes <= 0) { alerta.push(s); continue; } // já quebrada: nada a perder
    const depois = duAposQueda(antes);
    setEquipDu(inv, s, depois);
    gastas.push(s);
    if (depois <= 0) {
      quebradas.push(s); perdidas.push(inv.equip[s]!);
      inv.equip[s] = null;
      setEquipAf(inv, s, undefined); setEquipRf(inv, s, undefined); setEquipGm(inv, s, undefined); setEquipGmv(inv, s, false); setEquipDu(inv, s, undefined);
    } else if (estadoDu(depois) !== "ok") alerta.push(s);
  }
  return { gastas, quebradas, alerta, perdidas };
}


/**
 * Reparo na Ferreira (autoritativo). `{ origem: "mochila" | "equip", slot }` conserta uma peça; `{ todos: true }` conserta tudo
 * o que o personagem veste e carrega, se o saldo de Tostões pagar o total (tudo ou nada). Só gasta Tostões de Ferro.
 */
export function repararItens(inv: Inventory, pedido: { origem?: unknown; slot?: unknown; todos?: unknown }): ReparoResult {
  type Alvo = { custo: number; nome: string; aplica: () => void };
  const alvos: Alvo[] = [];
  const add = (id: string, du: unknown, gmv: boolean, aplica: () => void) => {
    const def = ITEMS[id];
    if (!def || gmv) return;
    const c = custoReparo(du, def.kind, def.rarity);
    if (c) alvos.push({ custo: c, nome: def.name, aplica });
  };
  const doEquip = (s: EquipSlot) => { const id = inv.equip[s]; if (id) add(id, inv.equipDu?.[s], !!inv.equipGmv?.[s], () => setEquipDu(inv, s, undefined)); };
  const doSlot = (i: number) => { const st = inv.slots[i]; if (st) add(st.id, st.du, !!st.gmv, () => { delete st.du; }); };

  if (pedido?.todos === true) {
    for (const s of EQUIP_SLOTS) doEquip(s);
    inv.slots.forEach((_, i) => doSlot(i));
  } else if (pedido?.origem === "mochila") {
    if (!validSlot(pedido.slot)) return { ok: false, error: "Espaço inválido." };
    if (!inv.slots[pedido.slot]) return { ok: false, error: "Espaço vazio." };
    doSlot(pedido.slot);
  } else if (pedido?.origem === "equip") {
    if (typeof pedido.slot !== "string" || !(EQUIP_SLOTS as readonly string[]).includes(pedido.slot)) return { ok: false, error: "Espaço inválido." };
    if (!inv.equip[pedido.slot as EquipSlot]) return { ok: false, error: "Nada vestido nesse espaço." };
    doEquip(pedido.slot as EquipSlot);
  } else return { ok: false, error: "Escolha um equipamento para consertar." };

  if (!alvos.length) return { ok: false, error: "Nada precisa de conserto." };
  const total = alvos.reduce((n, a) => n + a.custo, 0);
  if (inv.iron < total) return { ok: false, error: `Faltam Tostões: o conserto custa ${total} e você tem ${inv.iron}.` };
  inv.iron -= total; // conferido acima: daqui para baixo nada falha
  for (const a of alvos) a.aplica();
  return { ok: true, msg: alvos.length === 1 ? `${alvos[0].nome} consertado por ${total} Tostões.` : `${alvos.length} peças consertadas por ${total} Tostões.` };
}
