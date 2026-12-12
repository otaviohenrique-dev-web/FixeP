import { lerLook, RARITIES, type CharClass } from "@frixep/shared";
import type { CamadaSpec } from "./sprites";

/**
 * Do `look` replicado pelo servidor (shared/look.ts) para as camadas do ActorView (M1/M2).
 * Só o Guerreiro tem arte de camadas por enquanto (assets/characters/layers); qualquer outro caso devolve null e o
 * personagem continua no desenho atual (atlas único por classe). Ids visuais sem arte simplesmente não desenham a peça.
 */

/** Liga o desenho em camadas (desligado por padrão: o grupo `combat` só chega no M5, então ataque/skill/morte ainda não existem em camadas). Ligar: ?camadas=1 ou localStorage frixep.camadas=1 */
export function camadasLigadas(): boolean {
  try { return new URLSearchParams(location.search).get("camadas") === "1" || localStorage.getItem("frixep.camadas") === "1"; } catch { return false; }
}

/** arte disponível: id visual -> arquivos (stem sem _loco/_combat) */
interface Arte { stem: string; acento?: string }
const ARMADURA: Record<string, Arte> = { warrior_armor: { stem: "couraca_ferro_warrior_m", acento: "couraca_acento_ferro_warrior_m" } };
const ARMA: Record<string, Arte> = {
  espada_1m: { stem: "espada_ferro_warrior_m", acento: "espada_acento_ferro_warrior_m" },
  espada_larga: { stem: "espada_ferro_warrior_m", acento: "espada_acento_ferro_warrior_m" }, // mesmo modelo até haver arte própria
};
const CORPOS_WARRIOR = ["corpo_base_warrior_m1"]; // índice do `look` -> arquivo
const CABELOS_WARRIOR = ["cabelo_curto_warrior_m1"];
const ROUPA_WARRIOR = "roupa_basica_warrior_m";

export interface CamadasDoLook { camadas: CamadaSpec[]; duasMaos: boolean }

export function camadasDoLook(look: unknown, cls: CharClass | string): CamadasDoLook | null {
  if (cls !== "warrior") return null;
  const l = lerLook(look);
  if (!l) return null;
  const corpo = CORPOS_WARRIOR[l.corpo] ?? CORPOS_WARRIOR[0];
  const camadas: CamadaSpec[] = [{ slot: "corpo", stem: corpo }, { slot: "roupa", stem: ROUPA_WARRIOR }]; // a roupa some sozinha sob a armadura
  const cabelo = CABELOS_WARRIOR[l.cabelo];
  if (cabelo) camadas.push({ slot: "cabelo", stem: cabelo });
  const arm = l.pecas.armor, arte = arm ? ARMADURA[arm.visual] : undefined;
  if (arm && arte) camadas.push({ slot: "armadura", stem: arte.stem, acento: arte.acento, raridade: RARITIES[arm.rar] });
  const w = l.pecas.weapon, aw = w ? ARMA[w.visual] : undefined;
  if (w && aw) camadas.push({ slot: "arma", stem: aw.stem, acento: aw.acento, raridade: RARITIES[w.rar] });
  return { camadas, duasMaos: w?.visual !== "espada_1m" && !!aw };
}

/** chave estável para saber se o desenho mudou (evita remontar camadas a cada tick) */
export const chaveCamadas = (c: CamadasDoLook | null): string => (c ? c.camadas.map((x) => `${x.slot}:${x.stem}:${x.raridade ?? ""}`).join("|") : "");
