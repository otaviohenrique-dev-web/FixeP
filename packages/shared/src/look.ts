import { ITEMS, RARITIES, type EquipSlot } from "./items";

/**
 * `look` (personagem modular, M3): aparência pública que o SERVIDOR deriva do que está equipado e replica a todos.
 * Formato posicional e fixo: `m<corpo>.h<cabelo>|weapon|offhand|helmet|armor|boots|cape`; cada slot é `visual:indiceRaridade` ou `-`.
 * Só ids visuais e raridade: nunca refino, afixos, gemas nem nível (isso só vai por Evt.Inspect, sob pedido).
 */
export const LOOK_SLOTS: readonly EquipSlot[] = ["weapon", "offhand", "helmet", "armor", "boots", "cape"];
export interface LookPeca { visual: string; rar: number }
export interface Look { corpo: number; cabelo: number; pecas: Record<EquipSlot, LookPeca | null> }

/** família visual de um item (ItemDef.visual, padrão = o próprio id); desconhecido = null */
export const visualDoItem = (id: string | null | undefined): string | null => {
  const d = id ? ITEMS[id] : undefined;
  return d ? (d.visual ?? d.id) : null;
};

export function montarLook(equip: Partial<Record<EquipSlot, string | null>>, corpo = 0, cabelo = 0): string {
  const c = Math.max(0, Math.floor(corpo)) || 0, h = Math.max(0, Math.floor(cabelo)) || 0;
  const partes = LOOK_SLOTS.map((slot) => {
    const id = equip[slot];
    const d = id ? ITEMS[id] : undefined;
    if (!d) return "-";
    return `${d.visual ?? d.id}:${Math.max(0, RARITIES.indexOf(d.rarity))}`;
  });
  return [`m${c}.h${h}`, ...partes].join("|");
}

/** lê um `look`; texto malformado = null; peça mal formada vira vazia (tolerante) */
export function lerLook(s: unknown): Look | null {
  if (typeof s !== "string" || !s) return null;
  const partes = s.split("|");
  const m = /^m(\d+)\.h(\d+)$/.exec(partes[0] ?? "");
  if (!m) return null;
  const pecas = {} as Record<EquipSlot, LookPeca | null>;
  LOOK_SLOTS.forEach((slot, i) => {
    const t = partes[i + 1];
    const k = t ? t.lastIndexOf(":") : -1;
    const rar = k > 0 ? Number(t!.slice(k + 1)) : NaN;
    pecas[slot] = k > 0 && Number.isInteger(rar) && rar >= 0 && rar < RARITIES.length ? { visual: t!.slice(0, k), rar } : null;
  });
  return { corpo: Number(m[1]), cabelo: Number(m[2]), pecas };
}
