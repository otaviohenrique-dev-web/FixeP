import { CLASS_DEFS, classAction, type CharClass, type Variacao, type VariacaoSlot, type SkillKey } from "@frixep/shared";
import { skillIconeSvg, skillImage } from "./skill-art";

/**
 * Mapeamento CENTRAL dos ícones da tela de Variações. O jogo ainda não tem arte própria por variação:
 * - Base: o ícone da própria habilidade (arte final se existir, senão o desenho provisório de skill-art.ts);
 * - Variação: um glifo SIMPLES (PROVISÓRIO) escolhido pelo tipo de efeito (o 1º campo do modificador).
 * Para trocar o ícone de uma variação: ICONE_VARIACAO (por id) tem prioridade; senão vale GLIFO_EFEITO (por efeito).
 */

const svg = (corpo: string, cor: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corpo}</svg>`;

/** Desenhos provisórios por tipo de efeito (campo do modificador). Sem entrada: losango neutro. */
export const GLIFO_EFEITO: Record<string, { corpo: string; cor: string }> = {
  dmg: { corpo: `<path d="M5 19L17 7l2-2v3L7 20z"/><path d="M4 16l4 4"/>`, cor: "#8e2a1c" },
  cd: { corpo: `<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M10 3h4"/>`, cor: "#2f5f8a" },
  stunS: { corpo: `<path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6L3.4 9.3l6-.7z"/>`, cor: "#a8741a" },
  rootS: { corpo: `<path d="M12 3v9M12 12c-3 1-5 3-5 6M12 12c3 1 5 3 5 6M12 12c0 3 0 6 0 9"/>`, cor: "#4d6b35" },
  slowPct: { corpo: `<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>`, cor: "#2f7a9a" },
  slowS: { corpo: `<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>`, cor: "#2f7a9a" },
  radius: { corpo: `<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>`, cor: "#7a4a9a" },
  range: { corpo: `<path d="M4 12h14M14 7l5 5-5 5"/>`, cor: "#3a2614" },
  shieldPct: { corpo: `<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>`, cor: "#2f5f8a" },
  healPct: { corpo: `<path d="M12 5v14M5 12h14"/>`, cor: "#3f7a3a" },
  heal: { corpo: `<path d="M12 5v14M5 12h14"/>`, cor: "#3f7a3a" },
};
const GLIFO_NEUTRO = { corpo: `<path d="M12 3l8 9-8 9-8-9z"/>`, cor: "#6b5a40" };

/** Troca fina por id (prioridade sobre o glifo do efeito). Ex.: ICONE_VARIACAO["w_inv_pesada"] = "<svg…>". */
export const ICONE_VARIACAO: Record<string, string> = {};

/** Lista de efeitos de uma variação: a primeira chave do modificador com glifo conhecido decide o desenho. */
function glifoDe(v: Variacao) {
  for (const m of v.mods) for (const k of [...Object.keys(m.add ?? {}), ...Object.keys(m.set ?? {})]) if (GLIFO_EFEITO[k]) return GLIFO_EFEITO[k];
  return GLIFO_NEUTRO;
}

/** HTML do ícone da variação (PROVISÓRIO, ver acima). */
export function iconeVariacao(v: Variacao): string {
  return ICONE_VARIACAO[v.id] ?? svg(glifoDe(v).corpo, glifoDe(v).cor);
}

/** true quando a variação ainda usa glifo provisório por efeito (nenhuma tem arte própria hoje). */
export const variacaoProvisoria = (v: Variacao): boolean => !ICONE_VARIACAO[v.id];

/** HTML do ícone da habilidade base de um slot (Q/W: a skill da classe; E: a skill da arma equipada, se houver). */
export function iconeBase(cls: CharClass, slot: VariacaoSlot, acaoE: SkillKey | null): string {
  const nome = nomeBase(cls, slot, acaoE);
  if (!nome) return svg(`<path d="M5 19L17 7l2-2v3L7 20z"/><path d="M4 16l4 4"/>`, "#7a5a36");
  const img = skillImage(nome);
  return img ? `<img src="${img}" alt="" draggable="false">` : skillIconeSvg(nome);
}

/** Nome da habilidade que o slot controla (E depende da arma; null sem arma). */
export function nomeBase(cls: CharClass, slot: VariacaoSlot, acaoE: SkillKey | null): string | null {
  if (slot === "e") return acaoE ? classAction(cls, acaoE).name : null;
  return CLASS_DEFS[cls].actions[slot]?.name ?? null;
}
