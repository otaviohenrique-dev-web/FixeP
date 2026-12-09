import type { CharClass } from "./index";
import { ITEMS, MAX_CDR, MAX_DR, SET_NOMES, type EquipSlot, type GearBonuses } from "./items";

/**
 * CONJUNTOS (fase 2C). Cada classe tem 3 conjuntos de 3 peças de corpo (armadura, elmo e botas), misturáveis entre si.
 * A capa saiu do conjunto: é universal e só dá passivas (items.ts). Bônus por CONJUNTO (não por classe):
 * 2 peças do mesmo conjunto ligam o bônus de 2; as 3 ligam o completo (`b3`, já é o total, não soma com o de 2).
 * (As peças vêm da tabela de items.ts; o campo `set` de cada peça aponta o conjunto.)
 *
 * Regras:
 *  - conta-se só peças do MESMO conjunto equipadas agora (um slot = no máximo uma peça); como são 3 slots, só um conjunto liga por vez;
 *  - tirar uma peça desliga o bônus na hora (o recálculo é a partir do equipado, nada fica guardado).
 * Função pura, compartilhada: o servidor soma ao status (ZoneRoom); o cliente só mostra (tooltip e painel).
 */

/** Stats que um conjunto pode dar: os mesmos campos de GearBonuses (crit em pontos; dr e cdr em %; regen por segundo). */
export type SetStat = "dmgPct" | "hp" | "crit" | "dr" | "cdr" | "mana" | "regen";
export type SetBonus = Partial<Record<SetStat, number>>;

export interface SetDef {
  id: string;
  classe: CharClass;
  nome: string;
  tema: string; // papel do conjunto em uma palavra
  descricao: string;
  pecas: EquipSlot[]; // peças de corpo do conjunto
  b2: SetBonus; // bônus com 2 peças
  b3: SetBonus; // bônus com as 3 peças (total do conjunto)
}

export const SET_PECAS: EquipSlot[] = ["armor", "helmet", "boots"];
export const SET_TAMANHO = SET_PECAS.length;
export const SET_STAT_LABEL: Record<SetStat, string> = {
  dmgPct: "% de poder", hp: "de vida máxima", crit: "de chance de crítico", dr: "% de redução de dano", cdr: "% de redução de recarga", mana: "de recurso máximo", regen: "de recurso por segundo",
};

type Linha = [tema: string, descricao: string, b2: SetBonus, b3: SetBonus];
const LINHAS: Record<CharClass, [Linha, Linha, Linha]> = {
  warrior: [
    ["tanque", "Couraça de guerra: aguenta mais golpes.", { hp: 25, dr: 3 }, { hp: 55, dr: 7 }],
    ["dano", "Lâminas sedentas: golpes mais pesados e críticos.", { dmgPct: 4, crit: 2 }, { dmgPct: 10, crit: 4 }],
    ["utilidade", "Atenção de sentinela: habilidades mais cedo e fôlego.", { cdr: 3, hp: 12 }, { cdr: 6, hp: 25, regen: 0.5 }],
  ],
  archer: [
    ["dano contínuo", "Couro e mata: tiros constantes e rápidos.", { dmgPct: 4, cdr: 2 }, { dmgPct: 9, cdr: 4 }],
    ["crítico e alcance", "Pontaria letal: um tiro, um crítico.", { crit: 3 }, { crit: 7, dmgPct: 4 }],
    ["mobilidade", "Passos de sombra: some e reaparece mais cedo.", { cdr: 3 }, { cdr: 6, dr: 3 }],
  ],
  cleric: [
    ["cura", "Fé costurada: curas mais fortes e recurso que volta.", { dmgPct: 4, mana: 8 }, { dmgPct: 9, mana: 16, regen: 0.4 }],
    ["dano sagrado", "Luz que queima: mais poder e crítico sagrado.", { dmgPct: 5, crit: 2 }, { dmgPct: 11, crit: 4 }],
    ["suporte", "Visões do que virá: auras e bênçãos mais cedo.", { cdr: 3, mana: 8 }, { cdr: 6, mana: 18, hp: 25 }],
  ],
  mage: [
    ["fogo", "Brasa nas vestes: mais poder e críticos de fogo.", { dmgPct: 5 }, { dmgPct: 12, crit: 3 }],
    ["recurso e recarga", "Runas de fluxo: mais mana e feitiços mais cedo.", { mana: 10, cdr: 2 }, { mana: 24, cdr: 5, regen: 0.5 }],
    ["controle", "Frio que prende: recarga curta e vestes que aguentam.", { cdr: 3, mana: 8 }, { cdr: 6, mana: 14, dr: 4 }],
  ],
};

export const SETS: SetDef[] = (Object.keys(LINHAS) as CharClass[]).flatMap((classe) => SET_NOMES[classe].map((n, i): SetDef => {
  const [tema, descricao, b2, b3] = LINHAS[classe][i];
  return { id: n.id, classe, nome: `Conjunto ${n.art} ${n.nome}`, tema, descricao, pecas: SET_PECAS, b2, b3 };
}));

export const setPorId = (id: string): SetDef | undefined => SETS.find((s) => s.id === id);
export const setsDaClasse = (cls: CharClass): SetDef[] => SETS.filter((s) => s.classe === cls);

/** Conjunto a que uma peça pertence (campo `set` do item), ou null se não é peça de conjunto (arma, capa, poção...). */
export function setDaPeca(itemId: string | null | undefined): SetDef | null {
  const d = itemId ? ITEMS[itemId] : undefined;
  return d?.set ? setPorId(d.set) ?? null : null;
}

/** Quantas peças do conjunto estão equipadas (0 a 3). Cada slot conta no máximo uma vez. */
export function contarSet(equip: Partial<Record<EquipSlot, string | null>>, set: SetDef): number {
  let n = 0;
  for (const s of set.pecas) if (setDaPeca(equip[s]) === set) n++;
  return n;
}

/**
 * Conjunto em foco da classe: o que tem mais peças equipadas (empate: o primeiro) e o bônus que está ligado.
 * 3 peças => b3; 2 => b2; menos => nenhum. Peça de outra classe não conta. null só se a classe não tem conjuntos.
 */
export function setAtivo(equip: Partial<Record<EquipSlot, string | null>>, cls: CharClass): { set: SetDef; n: number; bonus: SetBonus | null } | null {
  let melhor: { set: SetDef; n: number } | null = null;
  for (const set of setsDaClasse(cls)) {
    const n = contarSet(equip, set);
    if (!melhor || n > melhor.n) melhor = { set, n };
  }
  if (!melhor) return null;
  return { ...melhor, bonus: melhor.n >= SET_TAMANHO ? melhor.set.b3 : melhor.n >= 2 ? melhor.set.b2 : null };
}

/** Soma o bônus ativo do conjunto aos bônus de equipamento (sem mutar o original). Os tetos de dr e cdr continuam valendo. */
export function aplicarSets(gear: GearBonuses, equip: Partial<Record<EquipSlot, string | null>>, cls: CharClass): GearBonuses {
  const a = setAtivo(equip, cls);
  const g: GearBonuses = { ...gear, af: { ...gear.af } };
  if (!a || !a.bonus) return g;
  for (const k of Object.keys(a.bonus) as SetStat[]) g[k] += a.bonus[k] ?? 0;
  g.dr = Math.min(MAX_DR, g.dr);
  g.cdr = Math.min(MAX_CDR, g.cdr);
  return g;
}

/** Linhas de texto do bônus (para tooltip e painel), ex.: "+20 de vida máxima". */
export function setBonusLinhas(bonus: SetBonus): string[] {
  return (Object.keys(bonus) as SetStat[]).map((k) => {
    const v = bonus[k] ?? 0;
    return `+${v} ${SET_STAT_LABEL[k]}`;
  });
}
