import { lerLook, RARITIES, type CharClass } from "@frixep/shared";
import type { CamadaSpec } from "./sprites";

/**
 * Do `look` replicado pelo servidor (shared/look.ts) para as camadas do ActorView (M1/M2).
 * Guerreiro (M2–M5) e Arqueiro (M6) têm arte de camadas (assets/characters/layers); qualquer outro caso devolve null e o
 * personagem continua no desenho atual (atlas único por classe). Ids visuais sem arte simplesmente não desenham a peça.
 */

/** Liga o desenho em camadas (desligado por padrão até o usuário aprovar; o grupo `combat` do Guerreiro já existe desde o M5). Ligar: ?camadas=1 ou localStorage frixep.camadas=1 */
export function camadasLigadas(): boolean {
  try { return new URLSearchParams(location.search).get("camadas") === "1" || localStorage.getItem("frixep.camadas") === "1"; } catch { return false; }
}

/** arte disponível: id visual -> arquivos (stem sem _loco/_combat) */
interface Arte { stem: string; acento?: string; cobreCabelo?: boolean /* capuz levantado: o cabelo não é desenhado */ }
interface ArteClasse {
  corpos: string[]; cabelos: string[]; roupa: string; // índice do `look` -> arquivo
  armadura: Record<string, Arte>; arma: Record<string, Arte>;
  /** elmo/capuz (slot helmet) e calçado (slot boots): camadas próprias, então a armadura nunca cobre cabeça nem pés */
  elmo?: Record<string, Arte>; botas?: Record<string, Arte>;
  /** ids de arma que ocupam as duas mãos (ocultam a mão secundária) */
  duasMaos?: (visual: string) => boolean;
}
const ARTE: Partial<Record<CharClass, ArteClasse>> = {
  warrior: {
    corpos: ["corpo_base_warrior_m1"], cabelos: ["cabelo_curto_warrior_m1"], roupa: "roupa_basica_warrior_m",
    armadura: { warrior_armor: { stem: "couraca_ferro_warrior_m", acento: "couraca_acento_ferro_warrior_m" } },
    arma: {
      espada_1m: { stem: "espada_ferro_warrior_m", acento: "espada_acento_ferro_warrior_m" },
      espada_larga: { stem: "espada_ferro_warrior_m", acento: "espada_acento_ferro_warrior_m" }, // mesmo modelo até haver arte própria
    },
    duasMaos: (v) => v !== "espada_1m",
  },
  // M6: Arqueiro (gibão de couro + arco). Besta e demais armas seguem sem camada de arma até haver arte própria.
  archer: {
    corpos: ["corpo_base_archer_m1"], cabelos: ["cabelo_longo_archer_m1"], roupa: "roupa_basica_archer_m",
    armadura: { archer_armor: { stem: "gibao_couro_archer_m", acento: "gibao_acento_couro_archer_m" } },
    elmo: { archer_helmet: { stem: "capuz_cacador_archer", cobreCabelo: true } }, // capuz sem acento
    botas: { archer_boots: { stem: "botas_sapato_couro_archer", acento: "botas_acento_sapato_couro_archer" } },
    arma: {
      arco_curto: { stem: "arco_cacador_archer", acento: "arco_acento_cacador_archer" },
      arco_longo: { stem: "arco_cacador_archer", acento: "arco_acento_cacador_archer" }, // mesmo modelo até haver arte própria
    },
  },
  // M6: Clérigo (vestes sagradas + maça). Cetro usa o mesmo modelo; cajado sagrado (duas mãos) segue sem camada de arma.
  cleric: {
    corpos: ["corpo_base_cleric_m1"], cabelos: ["cabelo_bob_cleric_m1"], roupa: "roupa_basica_cleric_m",
    armadura: { cleric_armor: { stem: "veste_linho_cleric_m", acento: "veste_acento_linho_cleric_m" } },
    arma: {
      maca: { stem: "maca_aco_cleric", acento: "maca_acento_aco_cleric" },
      cetro: { stem: "maca_aco_cleric", acento: "maca_acento_aco_cleric" }, // mesmo modelo até haver arte própria
    },
  },
  // M6: Mago (manto arcano + varinha). Cajado arcano e orbe (duas mãos) seguem sem camada de arma.
  mage: {
    corpos: ["corpo_base_mage_m1"], cabelos: ["cabelo_rabo_mage_m1"], roupa: "roupa_basica_mage_m",
    armadura: { mage_armor: { stem: "manto_arcano_mage_m", acento: "manto_acento_arcano_mage_m" } },
    elmo: { mage_helmet: { stem: "capuz_arcano_mage_m", cobreCabelo: true } }, // capuz do roupão, sem acento
    botas: { mage_boots: { stem: "botas_sandalias_arcanas_mage_m", acento: "botas_acento_sandalias_arcanas_mage_m" } },
    arma: {
      varinha: { stem: "varinha_carvalho_mage", acento: "varinha_acento_carvalho_mage" },
    },
  },
};

export interface CamadasDoLook { camadas: CamadaSpec[]; duasMaos: boolean }

export function camadasDoLook(look: unknown, cls: CharClass | string): CamadasDoLook | null {
  const arte = ARTE[cls as CharClass];
  if (!arte) return null;
  const l = lerLook(look);
  if (!l) return null;
  const corpo = arte.corpos[l.corpo] ?? arte.corpos[0];
  const camadas: CamadaSpec[] = [{ slot: "corpo", stem: corpo }, { slot: "roupa", stem: arte.roupa }]; // a roupa some sozinha sob a armadura
  const el = l.pecas.helmet, ae = el ? arte.elmo?.[el.visual] : undefined;
  const cabelo = arte.cabelos[l.cabelo];
  if (cabelo && !ae?.cobreCabelo) camadas.push({ slot: "cabelo", stem: cabelo });
  const arm = l.pecas.armor, aa = arm ? arte.armadura[arm.visual] : undefined;
  if (arm && aa) camadas.push({ slot: "armadura", stem: aa.stem, acento: aa.acento, raridade: RARITIES[arm.rar] });
  if (el && ae) camadas.push({ slot: "elmo", stem: ae.stem, acento: ae.acento, raridade: RARITIES[el.rar] });
  const bt = l.pecas.boots, ab = bt ? arte.botas?.[bt.visual] : undefined;
  if (bt && ab) camadas.push({ slot: "botas", stem: ab.stem, acento: ab.acento, raridade: RARITIES[bt.rar] });
  const w = l.pecas.weapon, aw = w ? arte.arma[w.visual] : undefined;
  if (w && aw) camadas.push({ slot: "arma", stem: aw.stem, acento: aw.acento, raridade: RARITIES[w.rar] });
  return { camadas, duasMaos: !!w && !!aw && !!arte.duasMaos?.(w.visual) };
}

/** chave estável para saber se o desenho mudou (evita remontar camadas a cada tick) */
export const chaveCamadas = (c: CamadasDoLook | null): string => (c ? c.camadas.map((x) => `${x.slot}:${x.stem}:${x.raridade ?? ""}`).join("|") : "");
