import { ITEMS, RARITIES, RARIDADES_CRAFT, SUFIXO_RARIDADE, WEAPON_TYPES, rarityIndex, idPecaSet, idCapa, SET_KEYS, CAPE_FAMILIAS, type CapeFamilia, type SetKey, type ItemDef, type Rarity } from "./items";
import type { CharClass } from "./index";
import { COIN_IRON, COIN_OBOL } from "./economy";

/**
 * CRAFT (Ferreira, aba "Craftar"). Itens épicos, lendários e míticos NÃO dropam: só saem por craft.
 * Toda receita sai DESTE arquivo (funções puras, sem sorteio): o servidor cobra e gera o item; o cliente só mostra.
 *
 *  - ARMA: uma receita padrão para TODAS as armas (qualquer família, qualquer raridade): 3 ingredientes + Tostões,
 *    e Óbolos de Sangue a partir do épico.
 *  - PEÇA DE SET (armadura, elmo, botas), CAPA e SECUNDÁRIA (escudo, adaga, aljava, relicário, tomo, orbe): outra
 *    receita padrão, igual para todas. Um set = as 3 peças de um conjunto da classe na mesma raridade (= 3 × peça).
 *
 * Quantidade de ingrediente = base × MULT[raridade] (a mesma fórmula para todos os itens do mesmo tipo).
 * Óbolos vêm de uma tabela por raridade (épico poucos, mítico muitos).
 */

// ------------------------------------------------------------ ingredientes
export const MAT_FERRO = "mat_ferro_bruto";
export const MAT_COURO = "mat_couro_curtido";
export const MAT_ESSENCIA = "mat_essencia_arcana";
export const CRAFT_MATERIAIS: readonly string[] = [MAT_FERRO, MAT_COURO, MAT_ESSENCIA];

// Se a outra frente (drops/economia) já declarou os ingredientes em items.ts, vale a definição de lá (não duplica).
const MATERIAL_DEFS: Record<string, { name: string; desc: string }> = {
  [MAT_FERRO]: { name: "Ferro Bruto", desc: "Minério de ferro sem lavar. Ingrediente de craft." },
  [MAT_COURO]: { name: "Couro Curtido", desc: "Couro tratado com sal e casca. Ingrediente de craft." },
  [MAT_ESSENCIA]: { name: "Essência Arcana", desc: "Brilho frio colhido de runas quebradas. Ingrediente de craft." },
};
for (const [id, m] of Object.entries(MATERIAL_DEFS)) {
  if (!ITEMS[id]) ITEMS[id] = { id, name: m.name, kind: "material", rarity: "common", minLevel: 1, stack: 50, desc: m.desc } as ItemDef;
}

// ------------------------------------------------------------ tabelas (uma fórmula para cada tipo)
/** multiplicador por raridade (na ordem de RARITIES: lixo, comum, incomum, raro, épico, lendário, mítico, ancestral). Também pesa no custo do refino */
export const CRAFT_MULT = [1, 1, 2, 4, 7, 11, 16, 24];

/** base da receita de ARMA (multiplicada pela raridade) e Óbolos por raridade (fixos, não multiplicam) */
export const ARMA_BASE = { ferro: 3, couro: 2, essencia: 2, tostoes: 40 };
export const ARMA_OBOLOS = [0, 0, 0, 0, 2, 4, 8, 16];

/** base da receita de PEÇA (vale para armadura, elmo, botas, capa e secundária) e Óbolos por raridade */
export const PECA_BASE = { ferro: 2, couro: 2, essencia: 1, tostoes: 25 };
export const PECA_OBOLOS = [0, 0, 0, 0, 1, 2, 4, 8];

/** peças que formam um set (uma por slot de corpo); a capa é universal e tem receita própria ("capa", `familia` = a capa) */
export const PECAS_SET = ["armor", "helmet", "boots"] as const;
export type PecaSet = (typeof PECAS_SET)[number];
export type PecaCraft = PecaSet | "secundaria" | "capa";
export const PECA_NOME: Record<PecaCraft, string> = { armor: "Armadura", helmet: "Elmo", boots: "Botas", capa: "Capa", secundaria: "Secundária" };
export const PECAS_CRAFT: readonly PecaCraft[] = [...PECAS_SET, "capa", "secundaria"];
export const isSetKey = (v: unknown): v is SetKey => typeof v === "string" && (SET_KEYS as readonly string[]).includes(v);
export const isCapeFamilia = (v: unknown): v is CapeFamilia => typeof v === "string" && (CAPE_FAMILIAS as readonly string[]).includes(v);

// ------------------------------------------------------------ receitas
export interface Receita {
  item: string; // id do item que sai
  raridade: Rarity;
  minLevel: number; // nível mínimo do item
  mats: Record<string, number>; // ingrediente -> quantidade
  tostoes: number;
  obolos: number;
}

const multiplicador = (r: Rarity) => CRAFT_MULT[rarityIndex(r)];

function montar(item: string, r: Rarity, base: { ferro: number; couro: number; essencia: number; tostoes: number }, obolos: number[]): Receita {
  const m = multiplicador(r);
  return {
    item, raridade: r, minLevel: ITEMS[item].minLevel,
    mats: { [MAT_FERRO]: base.ferro * m, [MAT_COURO]: base.couro * m, [MAT_ESSENCIA]: base.essencia * m },
    tostoes: base.tostoes * m,
    obolos: obolos[rarityIndex(r)],
  };
}

export const isRaridadeCraft = (r: unknown): r is Rarity => typeof r === "string" && (RARIDADES_CRAFT as readonly string[]).includes(r);

/** Familias de arma de uma classe (ids de WEAPON_TYPES). */
export const familiasArma = (cls: CharClass): string[] => Object.values(WEAPON_TYPES).filter((t) => t.cls === cls).map((t) => t.id);

/** Familias de mão secundária de uma classe (derivadas dos itens: o id sem o sufixo de raridade). */
export function familiasSecundaria(cls: CharClass): string[] {
  const out = new Set<string>();
  for (const d of Object.values(ITEMS)) if (d.kind === "offhand" && d.cls === cls) out.add(familiaDoItem(d));
  return [...out];
}
const familiaDoItem = (d: ItemDef) => d.id.slice(0, d.id.length - d.rarity.length - 1);

/** Nome da família sem o sufixo de raridade ("Espada de Uma Mão Simples" -> "Espada de Uma Mão"). */
export function nomeFamilia(familia: string): string {
  const d = ITEMS[`${familia}_${RARITIES[0]}`];
  if (WEAPON_TYPES[familia]) return WEAPON_TYPES[familia].name;
  return d ? d.name.replace(new RegExp(` (${SUFIXO_RARIDADE.join("|")})$`), "") : familia;
}

/** Receita de UMA arma (qualquer família e raridade). null se a família ou a raridade não existem. */
export function receitaArma(familia: string, raridade: Rarity): Receita | null {
  if (!WEAPON_TYPES[familia] || !isRaridadeCraft(raridade)) return null;
  const item = `${familia}_${raridade}`;
  if (!ITEMS[item]) return null;
  return montar(item, raridade, ARMA_BASE, ARMA_OBOLOS);
}

/**
 * Receita de UMA peça de set (armadura, elmo, botas), capa ou secundária. `familia`: secundária = a família; capa = a capa
 * ("andarilho"...); peça de set = o conjunto ("s0", "s1", "s2"; ausente = "s0", o conjunto de ids antigos).
 * Peças de set são do próprio `cls`; a secundária usa a família da classe; a capa serve a todos.
 */
export function receitaPeca(peca: PecaCraft, raridade: Rarity, cls: CharClass, familia?: string): Receita | null {
  if (!isRaridadeCraft(raridade)) return null;
  let item: string;
  if (peca === "capa") {
    if (!isCapeFamilia(familia)) return null;
    item = idCapa(familia, raridade);
  } else if (peca === "secundaria") {
    if (!familia || !familiasSecundaria(cls).includes(familia)) return null;
    item = `${familia}_${raridade}`;
  } else {
    if (!(PECAS_SET as readonly string[]).includes(peca)) return null;
    const key = familia ?? "s0";
    if (!isSetKey(key)) return null;
    item = idPecaSet(cls, key, peca, raridade);
  }
  if (!ITEMS[item]) return null;
  return montar(item, raridade, PECA_BASE, PECA_OBOLOS);
}

// ------------------------------------------------------------ coleta: ferramentas e conjuntos feitos com materiais coletados
const mats = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).map(([id, n]) => [`mat_${id}`, n]));
/** Ferramentas: grau 1 com materiais de mãos vazias, grau 2 com materiais Profanos, grau 3 com Amaldiçoados. */
const FERRAMENTA_RECEITAS: Record<string, { tostoes: number; mats: Record<string, number> }> = {
  ferr_picareta_t1: { tostoes: 15, mats: mats({ pedra_solta: 6, galho_caido: 4, fibra_silvestre: 2 }) },
  ferr_machado_t1: { tostoes: 15, mats: mats({ galho_caido: 4, pedra_solta: 4, resto_carcaca: 2 }) },
  ferr_foice_t1: { tostoes: 15, mats: mats({ galho_caido: 4, pedra_solta: 3, fibra_silvestre: 4 }) },
  ferr_faca_esfola_t1: { tostoes: 15, mats: mats({ pedra_solta: 4, resto_carcaca: 4, galho_caido: 2 }) },
  ferr_picareta_t2: { tostoes: 120, mats: mats({ ferro_bruto: 20, tronco_cinzento: 10, couro_rasgado: 6 }) },
  ferr_machado_t2: { tostoes: 120, mats: mats({ ferro_bruto: 14, madeira_podre: 16, pedra_negra: 6 }) },
  ferr_foice_t2: { tostoes: 120, mats: mats({ ferro_bruto: 12, tronco_cinzento: 8, musgo_cinzento: 12 }) },
  ferr_faca_esfola_t2: { tostoes: 120, mats: mats({ ferro_bruto: 12, osso_fendido: 12, couro_rasgado: 8 }) },
  ferr_picareta_t3: { tostoes: 600, mats: mats({ prata_palida: 16, ebano_retorcido: 8, escama_quimera: 6 }) },
  ferr_machado_t3: { tostoes: 600, mats: mats({ prata_palida: 12, madeira_sangue: 14, obsidiana_sangrenta: 6 }) },
  ferr_foice_t3: { tostoes: 600, mats: mats({ prata_palida: 10, ebano_retorcido: 8, flor_cadaver: 12 }) },
  ferr_faca_esfola_t3: { tostoes: 600, mats: mats({ obsidiana_sangrenta: 12, glandula_acida: 8, escama_quimera: 8 }) },
};
export function receitaFerramenta(item: string): Receita | null {
  const f = Object.prototype.hasOwnProperty.call(FERRAMENTA_RECEITAS, item) ? FERRAMENTA_RECEITAS[item] : undefined;
  return f ? { item, raridade: ITEMS[item].rarity, minLevel: ITEMS[item].minLevel, mats: { ...f.mats }, tostoes: f.tostoes, obolos: 0 } : null;
}

/** Conjunto de coleta: as 3 peças COMUNS da classe feitas só com materiais coletados (as receitas de forja acima continuam valendo). */
const OFICIO_RECEITAS: Record<PecaSet, { tostoes: number; mats: Record<string, number> }> = {
  armor: { tostoes: 15, mats: mats({ couro_rasgado: 8, ferro_bruto: 6, musgo_cinzento: 4 }) },
  helmet: { tostoes: 10, mats: mats({ ferro_bruto: 4, couro_rasgado: 3, osso_fendido: 3 }) },
  boots: { tostoes: 10, mats: mats({ couro_rasgado: 5, tronco_cinzento: 3, pedra_negra: 2 }) },
};
export function receitaOficio(peca: PecaSet, cls: CharClass): Receita | null {
  if (!(PECAS_SET as readonly string[]).includes(peca)) return null;
  const item = idPecaSet(cls, "s0", peca, "common"), o = OFICIO_RECEITAS[peca];
  return ITEMS[item] ? { item, raridade: "common", minLevel: ITEMS[item].minLevel, mats: { ...o.mats }, tostoes: o.tostoes, obolos: 0 } : null;
}

/** Um set completo (as 3 peças do conjunto `key` da classe, na mesma raridade). A soma das peças. */
export function receitaSet(cls: CharClass, raridade: Rarity, key: SetKey = "s0"): Receita[] {
  return PECAS_SET.map((p) => receitaPeca(p, raridade, cls, key)).filter((r): r is Receita => !!r);
}

// ------------------------------------------------------------ validações
/** Uma falta: o que a receita pede, o que o jogador tem. `id` é ingrediente ou moeda. */
export interface Falta { id: string; tem: number; precisa: number }

/**
 * Confere a receita contra o que o jogador tem. `tem(id)` devolve a quantidade de ingrediente na mochila.
 * Devolve só o que falta (lista vazia = pode craftar, falta só espaço, que o servidor confere).
 */
export function faltasReceita(r: Receita, tem: (id: string) => number, tostoes: number, obolos: number): Falta[] {
  const out: Falta[] = [];
  for (const [id, precisa] of Object.entries(r.mats)) {
    const t = tem(id);
    if (t < precisa) out.push({ id, tem: t, precisa });
  }
  if (tostoes < r.tostoes) out.push({ id: COIN_IRON.id, tem: tostoes, precisa: r.tostoes });
  if (obolos < r.obolos) out.push({ id: COIN_OBOL.id, tem: obolos, precisa: r.obolos });
  return out;
}

/** Progresso de um set: quantas das 3 peças o jogador já tem (na mochila ou equipadas). */
export function progressoSet(cls: CharClass, raridade: Rarity, possui: (itemId: string) => boolean, key: SetKey = "s0") {
  const pecas = receitaSet(cls, raridade, key).map((r) => ({ item: r.item, nome: ITEMS[r.item].name, tem: possui(r.item) }));
  return { total: pecas.length, tem: pecas.filter((p) => p.tem).length, pecas };
}

/** Texto curto da receita para a mensagem de erro (PT-BR). */
export function nomeIngrediente(id: string): string {
  if (id === COIN_IRON.id) return "Tostões";
  if (id === COIN_OBOL.id) return "Óbolos de Sangue";
  return ITEMS[id]?.name ?? id;
}
