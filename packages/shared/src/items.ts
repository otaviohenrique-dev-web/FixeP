import type { TipoFerramenta } from "./coleta";
import { GRAUS, type Grau, PROFISSOES_LISTA } from "./profissoes";
import type { ActionDef, ActionId, CharClass, SkillKey } from "./index";
import { afixoStats, afixosValidos, emptyAfixoStats, type AfixoStats } from "./afixos";
import { bonusRefino } from "./refino_stats"; // módulo folha (sem ciclo com items.ts)
import { duValido } from "./durabilidade"; // módulo folha
import { bonusGemas } from "./engaste"; // só funções puras; engaste.ts usa apenas tipos de items.ts

/**
 * Itens do jogo. Definições compartilhadas: o servidor decide tudo; o cliente só exibe.
 *
 * Qualquer classe pode DROPAR item de qualquer classe, mas só a classe do item pode EQUIPAR (e só então valem os bônus).
 * Quase tudo é gerado por tabelas (famílias x raridades): o id de um item é `<familia>_<raridade>` (ex.: "montante_epic").
 */
/** "material": ingrediente de craft (mat_*): empilhável, não equipável, vendável. Não é equipamento nem poção. */
export type ItemKind = "weapon" | "offhand" | "helmet" | "armor" | "boots" | "cape" | "potion" | "material";
/**
 * Os 8 níveis de raridade (lista definitiva, 2026-11-21):
 * inferior/lixo (cinza), comum (branco), incomum (verde), raro (azul), épico (roxo), lendário (laranja/dourado),
 * mítico (vermelho/rosa-choque), ancestral (ciano). Os ids internos ficam os mesmos de antes (não mexe nos itens salvos).
 * Desde 27/11/2026 o catálogo gera equipamento nas 8 (Lixo e Ancestral inclusive): `RARITIES` e `RARITIES_ALL` são iguais.
 * `rarityIndex` vai de 0 (Lixo) a 7 (Ancestral). Para efeitos visuais que antes começavam no comum, use `tierVisual`.
 */
export type Rarity = "junk" | "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic" | "ancestral";
export const RARITIES_ALL: readonly Rarity[] = ["junk", "common", "uncommon", "rare", "epic", "legendary", "mythic", "ancestral"];
export const RARITIES: readonly Rarity[] = RARITIES_ALL;
export const rarityIndex = (r: Rarity) => RARITIES.indexOf(r);
/** intensidade de efeitos visuais (brilho, revelação): Lixo e Comum = 0, Incomum = 1 ... Mítico = 5, Ancestral = 6 */
export const tierVisual = (r: Rarity) => Math.max(0, RARITIES.indexOf(r) - 1);
/** raridades que a forja cria (craft): de Comum a Mítico. Lixo não se cria; Ancestral só sai de chefe, fusão ou Modo Deus */
export const RARIDADES_CRAFT: readonly Rarity[] = ["common", "uncommon", "rare", "epic", "legendary", "mythic"];

export type EquipSlot = "weapon" | "offhand" | "helmet" | "armor" | "boots" | "cape";
export const EQUIP_SLOTS: readonly EquipSlot[] = ["weapon", "offhand", "helmet", "armor", "boots", "cape"];
export const EQUIP_SLOT_NAME: Record<EquipSlot, string> = { weapon: "Arma", offhand: "Mão secundária", helmet: "Elmo", armor: "Armadura", boots: "Botas", cape: "Capa" };

/** Modificadores de um tipo de arma (o "kit"): multiplicadores (1 = igual) e pontos de crítico. Valem para o personagem enquanto a arma está equipada. */
export interface ActionMod { dmg?: number; cd?: number; radius?: number; range?: number; cost?: number; heal?: number }
export interface WeaponKit extends ActionMod {
  crit?: number; // pontos percentuais de chance de crítico
  act?: Partial<Record<ActionId, ActionMod>>; // ajustes só de uma ação
}
export interface WeaponTypeDef {
  id: string; cls: CharClass; name: string; hands: 1 | 2;
  focus: string; // frase curta para a mochila
  minLevelAdd: number; // tipos mais exigentes pedem mais nível
  kit: WeaponKit;
}

export const WEAPON_TYPES: Record<string, WeaponTypeDef> = {};
const wt = (d: WeaponTypeDef) => { WEAPON_TYPES[d.id] = d; return d; };
// Guerreiro: 3 espadas de duas mãos OU a espada de uma mão com mão secundária (escudo ou adaga)
wt({ id: "montante", cls: "warrior", name: "Montante", hands: 2, focus: "Golpes lentos e devastadores; Queda do Colosso maior e mais forte.", minLevelAdd: 2, kit: { dmg: 1.15, cd: 1.2, act: { ultimate: { dmg: 1.25, radius: 1.15 } } } });
wt({ id: "espada_larga", cls: "warrior", name: "Espada Larga", hands: 2, focus: "Equilíbrio: golpes mais rápidos e chance de crítico.", minLevelAdd: 1, kit: { dmg: 1.05, cd: 0.9, crit: 4 } });
wt({ id: "lamina_runica", cls: "warrior", name: "Lâmina Rúnica", hands: 2, focus: "Investida e Correntes mais fortes, e habilidades gastam menos Fúria.", minLevelAdd: 3, kit: { cost: 0.8, act: { skill1: { dmg: 1.2, radius: 1.15 }, skill2: { dmg: 1.2 } } } });
wt({ id: "espada_1m", cls: "warrior", name: "Espada de Uma Mão", hands: 1, focus: "Rápida; libera a mão secundária (escudo ou adaga).", minLevelAdd: 0, kit: { cd: 0.85, crit: 3 } });
// Arqueiro
wt({ id: "arco_longo", cls: "archer", name: "Arco Longo", hands: 2, focus: "Alcance maior e tiros mais fortes, porém mais lentos.", minLevelAdd: 2, kit: { dmg: 1.05, cd: 1.1, range: 1.3 } });
wt({ id: "arco_curto", cls: "archer", name: "Arco Curto", hands: 1, focus: "Disparos rápidos de curto alcance; aceita aljava.", minLevelAdd: 0, kit: { dmg: 0.95, cd: 0.8, range: 0.85 } });
wt({ id: "besta", cls: "archer", name: "Besta", hands: 1, focus: "Virotes pesados e críticos; Perfurar mais forte; aceita aljava.", minLevelAdd: 3, kit: { dmg: 1.15, cd: 1.35, crit: 6, act: { skill1: { dmg: 1.1 } } } });
// Clérigo
wt({ id: "cajado_sagrado", cls: "cleric", name: "Cajado Sagrado", hands: 2, focus: "Curas mais fortes e habilidades mais baratas.", minLevelAdd: 1, kit: { heal: 1.25, cost: 0.9 } });
wt({ id: "cetro", cls: "cleric", name: "Cetro", hands: 1, focus: "Mais dano e mais velocidade; aceita escudo ou relicário.", minLevelAdd: 0, kit: { dmg: 1.2, cd: 0.9 } });
wt({ id: "maca", cls: "cleric", name: "Maça", hands: 1, focus: "Misto de dano e cura; aceita escudo ou relicário.", minLevelAdd: 2, kit: { dmg: 1.1, heal: 1.1 } });
// Mago
wt({ id: "cajado_arcano", cls: "mage", name: "Cajado Arcano", hands: 2, focus: "Explosões maiores e mais fortes, em troca de recarga.", minLevelAdd: 2, kit: { dmg: 1.1, cd: 1.1, radius: 1.15 } });
wt({ id: "varinha", cls: "mage", name: "Varinha", hands: 1, focus: "Conjuração rápida e barata; aceita tomo ou orbe.", minLevelAdd: 0, kit: { dmg: 0.95, cd: 0.8, cost: 0.9 } });
wt({ id: "orbe_instavel", cls: "mage", name: "Orbe Instável", hands: 2, focus: "Bola de Fogo e Meteoro devastadores; o resto mais lento.", minLevelAdd: 3, kit: { cd: 1.15, act: { skill1: { dmg: 1.2, radius: 1.2 }, ultimate: { dmg: 1.15 } } } });

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  minLevel: number; // nível mínimo para equipar
  cls?: CharClass; // equipamento exclusivo de uma classe (poções servem a todas)
  visual?: string; // família visual (modelo do personagem modular): variantes de raridade/refino partilham o mesmo modelo; padrão = o próprio id
  wtype?: string; // arma: tipo (WEAPON_TYPES)
  hands?: 1 | 2; // arma: 2 = ocupa a mão secundária também
  dmgPct?: number; // bônus de dano e cura (%)
  hp?: number; // bônus de vida
  crit?: number; // pontos de chance de crítico
  dr?: number; // redução de dano (%)
  cdr?: number; // redução de recarga das habilidades (%)
  mana?: number; // máximo do recurso da classe
  regen?: number; // regeneração do recurso (por segundo)
  heal?: number; // poção: cura
  set?: string; // peça de conjunto: id do conjunto (sets.ts); capas e o resto não têm
  moveFora?: number; // capa do Andarilho: % de velocidade de movimento fora de combate
  hpRegen?: number; // capa do Sobrevivente: vida regenerada por segundo (o tempo todo, como o afixo Vitalidade)
  profXp?: number; // capa do Estudioso: % a mais de XP de proficiência
  tool?: { tipo: TipoFerramenta; tier: number }; // ferramenta de coleta: basta estar na mochila
  stack: number; // quantidade máxima por espaço
  desc: string;
}

export const RARITY_COLOR: Record<Rarity, string> = { junk: "#8a8f98", common: "#f2f2f2", uncommon: "#5fd17a", rare: "#2f8bff", epic: "#a855f7", legendary: "#ff9d2e", mythic: "#ff2e63", ancestral: "#2de2e6" };
export const RARITY_NAME: Record<Rarity, string> = { junk: "Inferior", common: "Comum", uncommon: "Incomum", rare: "Raro", epic: "Épico", legendary: "Lendário", mythic: "Mítico", ancestral: "Ancestral" };
export const RARITY_HEX: Record<Rarity, number> = { junk: 0x8a8f98, common: 0xf2f2f2, uncommon: 0x5fd17a, rare: 0x2f8bff, epic: 0xa855f7, legendary: 0xff9d2e, mythic: 0xff2e63, ancestral: 0x2de2e6 };

// ------------------------------------------------------------ geração das tabelas
// tabelas por raridade, na ordem de RARITIES: Lixo, Comum, Incomum, Raro, Épico, Lendário, Mítico, Ancestral
export const SUFIXO_RARIDADE = ["de Sucata", "Simples", "de Ferro", "da Geada", "Solar", "Carmesim", "do Abismo", "Ancestral"]; // sem gênero: servem a qualquer nome
const SUFFIX = SUFIXO_RARIDADE;
const LEVEL_BY_RARITY = [1, 1, 3, 6, 14, 26, 40, 48];
const WEAPON_PCT = [5, 10, 20, 35, 55, 80, 115, 160];
const ARMOR_HP = [8, 15, 30, 55, 90, 140, 210, 300];
const ARMOR_DR = [0, 0, 1, 2, 3, 5, 7, 10];
const BOOT_CDR = [0, 0, 0, 2, 4, 6, 9, 12];
const HELM_MANA = [0, 0, 0, 5, 10, 18, 30, 45];
const OFF_PCT = [0, 1, 2, 3, 5, 7, 10, 14];
/** Quanto do bônus percentual de arma cada classe recebe: as de dano em área (Arqueiro e Mago) ganham menos, para não passarem dos outros. */
const WEAPON_PCT_SCALE: Record<CharClass, number> = { warrior: 1, cleric: 1, archer: 0.75, mage: 0.7 };

export const ITEMS: Record<string, ItemDef> = {};
const add = (d: Omit<ItemDef, "stack"> & { stack?: number }) => { ITEMS[d.id] = { stack: 1, ...d }; };

for (const t of Object.values(WEAPON_TYPES)) {
  RARITIES.forEach((rarity, r) => add({
    id: `${t.id}_${rarity}`, name: `${t.name} ${SUFFIX[r]}`, kind: "weapon", rarity, minLevel: LEVEL_BY_RARITY[r] + t.minLevelAdd, cls: t.cls, wtype: t.id, visual: t.id, hands: t.hands,
    dmgPct: Math.round(WEAPON_PCT[r] * WEAPON_PCT_SCALE[t.cls]), desc: t.focus,
  }));
}

/** Mãos secundárias: escudo (vida e defesa), adaga (crítico), aljava (crítico e dano), relicário/tomo (dano e mana), orbe (dano e crítico). */
interface OffFamily { id: string; cls: CharClass; name: string; desc: string; stats: (r: number) => Partial<ItemDef> }
const OFFHANDS: OffFamily[] = [
  { id: "escudo_guerra", cls: "warrior", name: "Escudo de Guerra", desc: "Mão secundária: vida e defesa.", stats: (r) => ({ hp: Math.round(ARMOR_HP[r] * 0.6), dr: OFF_PCT[r] }) },
  { id: "adaga_sombria", cls: "warrior", name: "Adaga", desc: "Mão secundária: golpes críticos.", stats: (r) => ({ crit: OFF_PCT[r], dmgPct: Math.round(WEAPON_PCT[r] * 0.2) }) },
  { id: "aljava", cls: "archer", name: "Aljava", desc: "Mão secundária: pontaria e dano.", stats: (r) => ({ crit: OFF_PCT[r], dmgPct: Math.round(WEAPON_PCT[r] * 0.18) }) },
  { id: "escudo_sagrado", cls: "cleric", name: "Escudo Sagrado", desc: "Mão secundária: vida e defesa.", stats: (r) => ({ hp: Math.round(ARMOR_HP[r] * 0.5), dr: OFF_PCT[r] }) },
  { id: "relicario", cls: "cleric", name: "Relicário", desc: "Mão secundária: poder e mana.", stats: (r) => ({ dmgPct: Math.round(WEAPON_PCT[r] * 0.35), mana: HELM_MANA[r] + 4 * Math.max(0, r - 1) }) },
  { id: "tomo_arcano", cls: "mage", name: "Tomo Arcano", desc: "Mão secundária: poder e mana.", stats: (r) => ({ dmgPct: Math.round(WEAPON_PCT[r] * 0.28), mana: HELM_MANA[r] + 4 * Math.max(0, r - 1) }) },
  { id: "orbe_flutuante", cls: "mage", name: "Orbe Flutuante", desc: "Mão secundária: poder explosivo (crítico).", stats: (r) => ({ dmgPct: Math.round(WEAPON_PCT[r] * 0.2), crit: OFF_PCT[r] }) },
];
for (const f of OFFHANDS) {
  RARITIES.forEach((rarity, r) => add({ id: `${f.id}_${rarity}`, name: `${f.name} ${SUFFIX[r]}`, kind: "offhand", rarity, minLevel: LEVEL_BY_RARITY[r] + 1, cls: f.cls, visual: f.id, desc: f.desc, ...f.stats(r) }));
}

/** Armadura, elmo e botas de cada classe, em 3 conjuntos (fase 2C). A capa agora é universal (abaixo). */
const GEAR_NAMES: Record<CharClass, Record<"armor" | "helmet" | "boots", string>> = {
  warrior: { armor: "Couraça", helmet: "Elmo", boots: "Grevas" },
  archer: { armor: "Gibão", helmet: "Capuz", boots: "Sapatos de Mata" },
  cleric: { armor: "Vestes Sagradas", helmet: "Mitra", boots: "Sandálias" },
  mage: { armor: "Túnica Arcana", helmet: "Chapéu Arcano", boots: "Sandálias Arcanas" },
};
export const GEAR_CLASSES: readonly CharClass[] = ["warrior", "archer", "cleric", "mage"];
export const SET_KEYS = ["s0", "s1", "s2"] as const;
export type SetKey = (typeof SET_KEYS)[number];
/** Nome (com artigo) dos 3 conjuntos de cada classe. O conjunto s0 mantém os ids antigos das peças (`<classe>_<peça>_<raridade>`): nada se perde nas mochilas. */
export const SET_NOMES: Record<CharClass, readonly { id: string; nome: string; art: string }[]> = {
  warrior: [{ id: "set_bastiao", nome: "Bastião", art: "do" }, { id: "set_carrasco", nome: "Carrasco", art: "do" }, { id: "set_vigia", nome: "Vigia", art: "do" }],
  archer: [{ id: "set_cacador", nome: "Caçador", art: "do" }, { id: "set_franco_atirador", nome: "Franco-atirador", art: "do" }, { id: "set_sombra", nome: "Sombra", art: "da" }],
  cleric: [{ id: "set_sacro", nome: "Sacro", art: "do" }, { id: "set_penitente", nome: "Penitente", art: "do" }, { id: "set_oraculo", nome: "Oráculo", art: "do" }],
  mage: [{ id: "set_piromante", nome: "Piromante", art: "do" }, { id: "set_arcanista", nome: "Arcanista", art: "do" }, { id: "set_gelido", nome: "Gélido", art: "do" }],
};
/** id de uma peça de conjunto (`peca` = armor, helmet ou boots). */
export const idPecaSet = (cls: CharClass, key: SetKey, peca: "armor" | "helmet" | "boots", rarity: Rarity): string => (key === "s0" ? `${cls}_${peca}_${rarity}` : `${cls}_${key}_${peca}_${rarity}`);
for (const cls of GEAR_CLASSES) {
  SET_KEYS.forEach((key, k) => {
    const sn = SET_NOMES[cls][k];
    RARITIES.forEach((rarity, r) => {
      const base = { rarity, minLevel: LEVEL_BY_RARITY[r], cls, set: sn.id };
      const nm = (p: "armor" | "helmet" | "boots") => `${GEAR_NAMES[cls][p]} ${sn.art} ${sn.nome} ${SUFFIX[r]}`;
      add({ ...base, id: idPecaSet(cls, key, "armor", rarity), visual: idPecaSet(cls, key, "armor", "common").replace(/_common$/, ""), name: nm("armor"), kind: "armor", hp: ARMOR_HP[r], dr: ARMOR_DR[r], desc: "Proteção para o corpo." });
      add({ ...base, id: idPecaSet(cls, key, "helmet", rarity), visual: idPecaSet(cls, key, "helmet", "common").replace(/_common$/, ""), name: nm("helmet"), kind: "helmet", hp: Math.round(ARMOR_HP[r] * 0.5), mana: HELM_MANA[r], desc: "Proteção para a cabeça." });
      add({ ...base, id: idPecaSet(cls, key, "boots", rarity), visual: idPecaSet(cls, key, "boots", "common").replace(/_common$/, ""), name: nm("boots"), kind: "boots", hp: Math.round(ARMOR_HP[r] * 0.4), cdr: BOOT_CDR[r], desc: "Passos leves: habilidades voltam mais cedo." });
    });
  });
}

/**
 * CAPAS UNIVERSAIS (fase 2C): servem a todas as classes, só dão passivas (sem skill, sem conjunto).
 * Andarilho: velocidade de movimento fora de combate. Sobrevivente: regeneração de vida. Estudioso: XP de proficiência.
 */
export const CAPE_FAMILIAS = ["andarilho", "sobrevivente", "estudioso"] as const;
export type CapeFamilia = (typeof CAPE_FAMILIAS)[number];
export const idCapa = (fam: CapeFamilia, rarity: Rarity): string => `cape_${fam}_${rarity}`;
const CAPE_MOVE = [2, 3, 4, 6, 8, 10, 13, 16]; // % de velocidade fora de combate
const CAPE_HPREGEN = [0.5, 1, 1.5, 2.5, 4, 6, 9, 13]; // vida por segundo
const CAPE_PROFXP = [2, 3, 4, 5, 6, 7, 8.5, 10]; // % de XP de proficiência
const CAPES: Record<CapeFamilia, { name: string; stats: (r: number) => Partial<ItemDef>; desc: (r: number) => string }> = {
  andarilho: { name: "Capa do Andarilho", stats: (r) => ({ moveFora: CAPE_MOVE[r] }), desc: (r) => `Passiva: +${CAPE_MOVE[r]}% de velocidade de movimento fora de combate.` },
  sobrevivente: { name: "Capa do Sobrevivente", stats: (r) => ({ hpRegen: CAPE_HPREGEN[r] }), desc: (r) => `Passiva: regenera ${CAPE_HPREGEN[r]} de vida por segundo.` },
  estudioso: { name: "Capa do Estudioso", stats: (r) => ({ profXp: CAPE_PROFXP[r] }), desc: (r) => `Passiva: +${CAPE_PROFXP[r]}% de XP de proficiência.` },
};
for (const fam of CAPE_FAMILIAS) {
  RARITIES.forEach((rarity, r) => add({ id: idCapa(fam, rarity), name: `${CAPES[fam].name} ${SUFFIX[r]}`, kind: "cape", rarity, minLevel: LEVEL_BY_RARITY[r], visual: `cape_${fam}`, ...CAPES[fam].stats(r), desc: CAPES[fam].desc(r) }));
}

add({ id: "pocao_de_vida", name: "Poção de Vida", kind: "potion", rarity: "common", minLevel: 1, heal: 40, stack: 10, desc: "Recupera 40 de vida." });

// ------------------------------------------------------------ materiais de craft (o craft é de outra frente; aqui ficam só os itens e as tabelas de drop)
// Não são equipamento (nunca vão ao slot), empilham e se vendem. Raridade "common" só para o sistema de raridade não tratá-los como verdes/raros.
export const MATERIAL_IDS = ["mat_ferro_bruto", "mat_couro_curtido", "mat_essencia_arcana"] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];
export const isMaterial = (id: string) => ITEMS[id]?.kind === "material";
add({ id: "mat_ferro_bruto", name: "Ferro Bruto", kind: "material", rarity: "common", minLevel: 1, stack: 99, desc: "Ferro sem forja. Ingrediente de craft." });
add({ id: "mat_couro_curtido", name: "Couro Curtido", kind: "material", rarity: "common", minLevel: 1, stack: 99, desc: "Couro tratado de lobo e bicho. Ingrediente de craft." });
add({ id: "mat_essencia_arcana", name: "Essência Arcana", kind: "material", rarity: "common", minLevel: 1, stack: 99, desc: "Resíduo mágico de espectros e mortos-vivos. Ingrediente de craft." });
// ---------------- coleta: materiais antigos (saíram dos nós, mas ficam definidos para não sumir de mochilas salvas) e as ferramentas
add({ id: "minerio_cobre", name: "Minério de Cobre", kind: "material", rarity: "common", minLevel: 1, stack: 99, desc: "Tirado dos veios de cobre da Orla de Cinzas." });
add({ id: "tora_pinheiro", name: "Tora de Pinheiro", kind: "material", rarity: "common", minLevel: 1, stack: 99, desc: "Madeira comum, cortada de pinheiros jovens." });
add({ id: "folha_sangue", name: "Folha de Sangue-folha", kind: "material", rarity: "common", minLevel: 1, stack: 99, desc: "Folha rubra usada por boticários." });
// Ferramentas em 3 graus (ids ferr_<tipo>_t<grau>; as já salvas em mochilas são as de grau 1). São feitas na Ferreira.
const FERRAMENTAS: Record<TipoFerramenta, { desc: string; nomes: readonly [string, string, string] }> = {
  picareta: { desc: "Extrai pedras e minérios.", nomes: ["Picareta de Ferro", "Picareta de Prata Pálida", "Picareta do Eclipse"] },
  machado: { desc: "Derruba árvores.", nomes: ["Machado de Lenhador", "Machado de Sangue", "Machado da Árvore-Forca"] },
  foice: { desc: "Colhe ervas e fibras.", nomes: ["Foice Curta", "Foice de Prata Pálida", "Foice do Vazio"] },
  faca_esfola: { desc: "Esfola carcaças.", nomes: ["Faca de Esfola", "Faca de Obsidiana", "Faca de Demônio"] },
};
export const ferramentaId = (tipo: TipoFerramenta, grau: Grau): string => `ferr_${tipo}_t${grau}`;
export const TOOL_IDS: readonly string[] = (Object.keys(FERRAMENTAS) as TipoFerramenta[]).flatMap((tipo) => FERRAMENTAS[tipo].nomes.map((name, i) => {
  const grau = (i + 1) as Grau, id = ferramentaId(tipo, grau);
  add({ id, name, kind: "material", rarity: GRAUS[grau].raridade, minLevel: 1, stack: 1, tool: { tipo, tier: grau }, desc: `${FERRAMENTAS[tipo].desc} Ferramenta de grau ${GRAUS[grau].nome}. Basta levar na mochila.` });
  return id;
}));
// materiais das profissões (profissoes.ts); o Ferro Bruto já existe acima e é reaproveitado
const USO_MATERIAL = { mineracao: "construções", herborismo: "roupas", esfolamento: "roupas", lenhador: "armas" } as const;
for (const p of PROFISSOES_LISTA) for (const mat of [p.aMao, ...p.materiais]) {
  const origem = mat === p.aMao ? "recolhido à mão" : GRAUS[mat.grau].nome;
  const uso = mat === p.aMao ? "ferramentas" : USO_MATERIAL[p.id];
  if (!ITEMS[mat.itemId]) add({ id: mat.itemId, name: mat.nome, kind: "material", rarity: GRAUS[mat.grau].raridade, minLevel: 1, stack: 99, desc: `Material ${origem} de ${p.area}. Ingrediente de ${uso}.` });
}

/**
 * Id do arquivo de arte (item_<id>.png) de um item. Sem arte própria ainda: os conjuntos 2 e 3 usam a arte do conjunto base da classe
 * e as capas universais usam a arte da capa do Guerreiro da mesma raridade (o cliente cai no ícone genérico do tipo se o arquivo não existir).
 */
export function arteDoItem(id: string): string {
  const d = ITEMS[id];
  if (!d) return id;
  if (d.set) return id.replace(/^(warrior|archer|cleric|mage)_s[12]_/, "$1_");
  if (d.kind === "cape" && !d.cls) return `warrior_cape_${d.rarity}`;
  return id;
}

// ------------------------------------------------------------ itens antigos (migração)
// Os itens da primeira versão viram o equivalente nas novas tabelas (mesma raridade e classe) quando o inventário é carregado.
const LEGACY_WEAPON: Record<string, string> = {
  espada_enferrujada: "espada_1m_common", espada_de_ferro: "espada_1m_uncommon", lamina_da_geada: "espada_1m_rare",
  arco_curto: "arco_curto_common", arco_composto: "arco_longo_uncommon", arco_da_geada: "arco_longo_rare",
  cajado_de_galho: "cajado_sagrado_common", cajado_de_cinzas: "cajado_sagrado_uncommon", cajado_da_brasa: "cajado_sagrado_rare",
  cajado_de_aprendiz: "cajado_arcano_common", cajado_de_cristal: "cajado_arcano_uncommon", cajado_do_vazio: "cajado_arcano_rare",
};
const LEGACY_ARMOR: Record<string, Rarity> = { gibao_surrado: "common", cota_de_malha: "uncommon", armadura_de_brasa: "rare" };
/** id atual de um item (itens antigos são traduzidos; a armadura antiga servia a todos e vira a da classe do personagem). */
export function migrateItemId(id: string, cls: CharClass): string {
  if (LEGACY_WEAPON[id]) return LEGACY_WEAPON[id];
  if (LEGACY_ARMOR[id]) return `${cls}_armor_${LEGACY_ARMOR[id]}`;
  // capas de classe (antes da fase 2C) viram a Capa do Sobrevivente (a mais próxima: regeneração) da mesma raridade
  const capa = /^(warrior|archer|cleric|mage)_cape_(junk|common|uncommon|rare|epic|legendary|mythic|ancestral)$/.exec(id);
  if (capa) return idCapa("sobrevivente", capa[2] as Rarity);
  return id;
}

// ------------------------------------------------------------ inventário
export const INV_SLOTS = 20;
export const POTION_COOLDOWN_S = 6;
/** auto-poção: a partir de que % de vida a poção é bebida sozinha (0 = desligada). Passo 5, máximo 90. */
export const AUTO_POT_STEP = 5;
export const AUTO_POT_MAX = 90;
/** limpa o valor vindo do cliente ou do banco: inteiro, múltiplo do passo, entre 0 e o máximo */
export function clampAutoPot(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(AUTO_POT_MAX, Math.max(0, Math.round(n / AUTO_POT_STEP) * AUTO_POT_STEP));
}
/** a auto-poção dispara? (vida em `at`% do máximo ou abaixo; `at` 0 = desligada) */
export const autoPotDispara = (hp: number, maxHp: number, at: number): boolean => at > 0 && maxHp > 0 && hp * 100 <= maxHp * at;

/** Uma pilha da mochila. `af` = afixos do item (só equipamento de drop; itens antigos não têm). */
export interface InvStack { id: string; qty: number; af?: string[]; rf?: number; gm?: string[]; gmv?: boolean; du?: number } // du: durabilidade % (durabilidade.ts; ausente = 100) // gm: gemas engastadas (ver engaste.ts; ausente = sem gema) // rf: nível de refino (+N, ver refino.ts; ausente = +0)
export interface InventorySnapshot {
  inv: (InvStack | null)[];
  equip: Record<EquipSlot, string | null>;
  equipAf?: Partial<Record<EquipSlot, string[]>>; // afixos do que está equipado (ver afixos.ts)
  equipRf?: Partial<Record<EquipSlot, number>>; // nível de refino do que está equipado (ausente = +0)
  equipGm?: Partial<Record<EquipSlot, string[]>>; // gemas engastadas no que está equipado (ver engaste.ts)
  equipGmv?: Partial<Record<EquipSlot, boolean>>; // equipamento vestido vinculado ao GM
  equipDu?: Partial<Record<EquipSlot, number>>; // durabilidade % do que está vestido (ausente = 100; ver durabilidade.ts)
  iron: number; // saldo de Tostões de Ferro
  obols: number; // saldo de Óbolos de Sangue
}
export interface LootEvent { id: string; qty: number; af?: string[] }
export interface NoticeEvent { text: string; ok?: boolean } // ok: aviso de sucesso (o cliente mostra em verde)

// ------------------------------------------------------------ bônus e kit do equipamento
/** `af`: soma dos afixos de todo o equipamento (ver afixos.ts). Os campos de status (hp, dmgPct, dr...) já incluem os afixos. */
export interface GearBonuses { dmgPct: number; hp: number; crit: number; dr: number; cdr: number; mana: number; regen: number; moveFora: number; profXp: number; kit: WeaponKit; af: AfixoStats }
export const NO_KIT: WeaponKit = {};
export const emptyBonuses = (): GearBonuses => ({ dmgPct: 0, hp: 0, crit: 0, dr: 0, cdr: 0, mana: 0, regen: 0, moveFora: 0, profXp: 0, kit: NO_KIT, af: emptyAfixoStats() });
export const MAX_CDR = 30; // redução de recarga: teto (%)
export const MAX_DR = 60; // redução de dano de equipamento: teto (%)

/**
 * Soma os bônus do que está equipado e escolhe o kit da arma. Item de outra classe NÃO conta (equipar já recusa; isto protege dados antigos).
 * `equipAf` (opcional): afixos de cada slot. Itens sem afixo (dados antigos) funcionam como antes.
 */
export function gearBonuses(equip: Record<EquipSlot, string | null>, cls: CharClass, equipAf: Partial<Record<EquipSlot, string[]>> = {}, equipRf: Partial<Record<EquipSlot, number>> = {}, equipGm: Partial<Record<EquipSlot, string[]>> = {}, equipDu: Partial<Record<EquipSlot, number>> = {}): GearBonuses {
  const b = emptyBonuses();
  for (const s of EQUIP_SLOTS) {
    const d = equip[s] ? ITEMS[equip[s]!] : undefined;
    if (!d || (d.cls && d.cls !== cls)) continue;
    if (equipDu[s] !== undefined && duValido(equipDu[s]) <= 0) continue; // peça quebrada: nenhum bônus até consertar
    b.dmgPct += d.dmgPct ?? 0; b.hp += d.hp ?? 0; b.crit += d.crit ?? 0; b.dr += d.dr ?? 0; b.cdr += d.cdr ?? 0; b.mana += d.mana ?? 0; b.regen += d.regen ?? 0;
    b.moveFora += d.moveFora ?? 0; b.profXp += d.profXp ?? 0; b.af.hpRegen += d.hpRegen ?? 0; // passivas das capas universais
    const rf = bonusRefino(equipRf[s] ?? 0, d.kind, d.rarity); // refino (+N): soma no ataque (arma) ou na vida (defesa)
    b.dmgPct += rf.dmgPct; b.hp += rf.hp;
    const gm = bonusGemas(equipGm[s], d.kind); // gemas engastadas (C3.3): somam no mesmo stat
    b.dmgPct += gm.dmgPct; b.hp += gm.hp;
    if (s === "weapon" && d.wtype) b.kit = WEAPON_TYPES[d.wtype]?.kit ?? NO_KIT;
    const af = afixoStats(afixosValidos(equipAf[s] ?? [], d.kind, d.rarity), d.rarity);
    for (const k of Object.keys(af) as (keyof AfixoStats)[]) b.af[k] += af[k];
    b.hp += af.hp; b.dmgPct += af.dmgPct; b.crit += af.crit; b.dr += af.dr; b.cdr += af.cdr; b.mana += af.mana; b.regen += af.regen;
  }
  b.dr = Math.min(MAX_DR, b.dr);
  b.cdr = Math.min(MAX_CDR, b.cdr);
  return b;
}

/** A ação como o personagem a executa de fato: o kit da arma e a redução de recarga ajustam a definição da classe. */
export function effectiveAction(def: ActionDef, a: SkillKey, kit: WeaponKit, cdr = 0): ActionDef {
  const m = (k: keyof ActionMod) => (kit[k] ?? 1) * (kit.act?.[a as ActionId]?.[k] ?? 1);
  const out: ActionDef = { ...def, cd: def.cd * m("cd") * (1 - cdr / 100) };
  if (def.cost) out.cost = Math.round(def.cost * m("cost"));
  if (def.dmg) out.dmg = def.dmg * m("dmg");
  if (def.zoneDmg) out.zoneDmg = def.zoneDmg * m("dmg"); // o dano da zona de fogo acompanha o do impacto (kit da arma)
  if (def.heal) out.heal = def.heal * m("heal");
  if (def.radius) out.radius = def.radius * m("radius");
  if (def.blast) out.blast = def.blast * m("radius");
  if (def.range) out.range = def.range * m("range");
  if (def.placeRange) out.placeRange = def.placeRange * m("range");
  return out;
}

const ACTION_LABEL: Record<string, string> = { attack: "Ataque", skill1: "Q", skill2: "W", skill3: "E", ultimate: "R" };
const FIELD_LABEL: Record<string, string> = { dmg: "dano", radius: "área", cost: "custo", cd: "recarga", range: "alcance", heal: "cura" };
/** Linhas de texto do kit de um tipo de arma (para a mochila). */
export function kitLines(k: WeaponKit): string[] {
  const out: string[] = [];
  const pct = (v: number) => `${v >= 1 ? "+" : "−"}${Math.round(Math.abs(v - 1) * 100)}%`;
  const labels: [keyof ActionMod, string][] = [["dmg", "Dano"], ["cd", "Recarga"], ["cost", "Custo"], ["radius", "Área"], ["range", "Alcance"], ["heal", "Cura"]];
  for (const [f, name] of labels) if (k[f] && k[f] !== 1) out.push(`${name} ${pct(k[f]!)}`);
  if (k.crit) out.push(`Crítico +${k.crit}%`);
  for (const [a, mod] of Object.entries(k.act ?? {})) {
    out.push(`${ACTION_LABEL[a as ActionId] ?? a}: ${Object.entries(mod ?? {}).map(([f, v]) => `${FIELD_LABEL[f] ?? f} ${pct(v as number)}`).join(", ")}`);
  }
  return out;
}
