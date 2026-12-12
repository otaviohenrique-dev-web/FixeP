import { CLASS_DEFS, ITEMS, classAction, variacaoPorId, type CharClass, type EquipSlot, type VariacaoSlot } from "@frixep/shared";
import { skillIconeSvg, skillImage, SILHUETA_SLOT } from "./skill-art";
import { icon, ICONS } from "./inventory";

/**
 * Mapeamento CENTRAL dos ícones da tela de Builds. Só junta o que o cliente já tem (skill-art.ts para habilidades,
 * inventory.ts para itens); onde falta arte, devolve um desenho simples. Para trocar um ícone, troque aqui.
 */

/** Ramos dos talentos: cor da ficha (mesma ordem de TALENTO_RAMOS: ramo 0, 1 e 2). */
export const COR_RAMO = ["#3f5f7f", "#9a2f1f", "#4d6b35"] as const;

/** Tecla de cada habilidade guardada no build. */
export const TECLA_BUILD: Record<VariacaoSlot, string> = { skill1: "Q", skill2: "W", e: "E" };

/** Peças mostradas na ficha, na ordem do boneco. A mão secundária só aparece quando o build a salvou. */
export const PECAS_FICHA: readonly EquipSlot[] = ["weapon", "helmet", "armor", "boots", "cape"];

const svg = (corpo: string, cor = "currentColor") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corpo}</svg>`;

/** Nome da habilidade que o slot Q/W/E representa no build, ou null quando é a E sem variação (depende da arma equipada). */
export function nomeHabilidadeBuild(cls: CharClass, slot: VariacaoSlot, variacaoId?: string): string | null {
  if (slot === "e") {
    const v = variacaoId ? variacaoPorId(variacaoId) : undefined;
    return v ? classAction(cls, v.acao).name : null;
  }
  return CLASS_DEFS[cls].actions[slot]?.name ?? null;
}

/** HTML do ícone da habilidade (arte final se existir, senão o desenho provisório; E sem variação: espada genérica). */
export function iconeHabilidadeBuild(cls: CharClass, slot: VariacaoSlot, variacaoId?: string): string {
  const nome = nomeHabilidadeBuild(cls, slot, variacaoId);
  if (!nome) return svg(SILHUETA_SLOT.e, "#7a5a36");
  const img = skillImage(nome);
  return img ? `<img src="${img}" alt="" draggable="false">` : skillIconeSvg(nome);
}

/** HTML do ícone de uma peça salva (arte do item; sem arte, o desenho do tipo, ver inventory.ts). */
export function iconePecaBuild(itemId: string): string {
  const def = ITEMS[itemId];
  return def ? icon(def) : svg(`<path d="M6 6l12 12M18 6L6 18"/>`, "#8e2a1c");
}

/** HTML do contorno apagado de uma peça não salva. */
export function iconePecaVazia(slot: EquipSlot): string {
  return (ICONS[slot as keyof typeof ICONS] ?? ICONS.material).replace("currentColor", "#8a6a3e");
}
