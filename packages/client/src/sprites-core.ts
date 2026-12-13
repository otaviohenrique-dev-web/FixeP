/**
 * Lógica PURA do carregador de sprites (sem Phaser): direções, espelhamento, tags do Aseprite e validação do atlas.
 * Fica separada para ser testada sem navegador. Convenção em docs/GUIA_ARTE_INICIAL.pdf.
 */

import { HX, HY } from "./iso";
import { RARITY_HEX } from "@frixep/shared";
export type Dir = "e" | "se" | "s" | "sw" | "w" | "nw" | "n" | "ne";
/** índice = setor de 45° na tela, começando em Leste e girando para baixo (sentido horário, y da tela cresce para baixo) */
export const DIRS: readonly Dir[] = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];
export const isDir = (s: string): s is Dir => (DIRS as readonly string[]).includes(s);

/**
 * Tamanho do personagem NO MUNDO (64 unidades) e o ponto dos pés nesse quadro. A arte pode vir em quadros de
 * 64x64 (antiga) ou 128x128 (padrão desde 27/11/2026, 32 cores): o quadro de 128 é desenhado em escala 0,5, então
 * ocupa o mesmo lugar na tela e fica mais nítido quando a câmera aproxima. O pé fica na mesma proporção (32/64, 52/64).
 */
export const FRAME = 64;
export const PIVOT_X = 32;
export const PIVOT_Y = 52;
/** tamanhos de quadro aceitos no atlas (quadrado) */
export const QUADROS_ACEITOS: readonly number[] = [64, 128];

/** Direção da tela a partir de um vetor da tela (vx, vy), com y para baixo. */
export function dirFromScreen(vx: number, vy: number): Dir {
  const ang = Math.atan2(vy, vx); // 0 = Leste, +90° = Sul
  const sector = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return DIRS[sector];
}

/** Direção da tela a partir do ângulo de olhar no espaço da GRADE (a simulação do servidor). */
export function gridAngleToDir(angle: number): Dir {
  const vx = (Math.cos(angle) - Math.sin(angle)) * HX; // projeção do chão (iso.ts)
  const vy = (Math.cos(angle) + Math.sin(angle)) * HY;
  return dirFromScreen(vx, vy);
}

export interface Pick { dir: Dir; flip: boolean }

/** Quais desenhos servem para cada direção, em ordem de preferência. flip = espelhar na horizontal. */
const CANDIDATES: Record<Dir, [Dir, boolean][]> = {
  se: [["se", false], ["sw", true]],
  sw: [["sw", false], ["se", true]],
  ne: [["ne", false], ["nw", true]],
  nw: [["nw", false], ["ne", true]],
  e: [["e", false], ["w", true], ["se", false], ["ne", false], ["sw", true], ["nw", true]],
  w: [["w", false], ["e", true], ["sw", false], ["nw", false], ["se", true], ["ne", true]],
  s: [["s", false], ["se", false], ["sw", false], ["e", false], ["w", false]],
  n: [["n", false], ["ne", false], ["nw", false], ["e", false], ["w", false]],
};

/** Escolhe o desenho (e se precisa espelhar) para a direção pedida, conforme as direções que o atlas tem. */
export function pickDirection(want: Dir, has: (d: Dir) => boolean): Pick | null {
  for (const [d, flip] of CANDIDATES[want]) if (has(d)) return { dir: d, flip };
  return null;
}

/** Nome da animação pedida -> alternativas, caso o artista ainda não tenha desenhado aquela. */
export function animFallbacks(anim: string): string[] {
  switch (anim) {
    case "skill": return ["skill", "attack"];
    case "windup": return ["windup", "idle"];
    case "dodge": return ["dodge", "walk"];
    case "hit": return ["hit", "idle"];
    case "death": return ["death", "hit", "idle"];
    case "attack": return ["attack", "skill"];
    default: return [anim, "idle"];
  }
}

export const LOOP_ANIMS: ReadonlySet<string> = new Set(["idle", "walk"]);

/** "walk_se" -> { anim: "walk", dir: "se" } */
export function parseTag(name: string): { anim: string; dir: Dir } | null {
  const i = name.lastIndexOf("_");
  if (i <= 0) return null;
  const dir = name.slice(i + 1).toLowerCase();
  const anim = name.slice(0, i).toLowerCase();
  if (!isDir(dir) || !/^[a-z0-9]+$/.test(anim)) return null;
  return { anim, dir };
}

export interface AtlasFrame { filename: string; duration: number }
export interface AtlasTag { name: string; from: number; to: number }
export type AtlasCheck = { ok: true; frames: AtlasFrame[]; tags: AtlasTag[]; size: { w: number; h: number }; quadro: number } | { ok: false; reason: string };

/** Confere um JSON exportado pelo Aseprite (json-array, com --list-tags). */
export interface ValidateOpts {
  /** aceita quadros trimados (atlas de camada): `frame` menor que `sourceSize`, desde que caiba dentro dele e do atlas */
  permitirTrim?: boolean;
}
export function validateAtlasJson(json: unknown, opts: ValidateOpts = {}): AtlasCheck {
  const j = json as any;
  if (!j || typeof j !== "object") return { ok: false, reason: "JSON inválido" };
  if (!Array.isArray(j.frames)) return { ok: false, reason: "falta 'frames' como lista: exporte com --format json-array" };
  if (!Array.isArray(j.meta?.frameTags) || j.meta.frameTags.length === 0) return { ok: false, reason: "sem tags de animação: exporte com --list-tags" };
  const frames: AtlasFrame[] = [];
  let quadro = 0; // tamanho do quadro deste atlas (todos iguais): 64 ou 128
  for (const [i, f] of j.frames.entries()) {
    if (typeof f?.filename !== "string") return { ok: false, reason: `quadro ${i} sem 'filename'` };
    const w = Number(f.sourceSize?.w ?? f.frame?.w ?? FRAME), h = Number(f.sourceSize?.h ?? f.frame?.h ?? FRAME);
    if (w !== h || !QUADROS_ACEITOS.includes(w)) return { ok: false, reason: `quadro ${i} tem ${w}x${h}; o padrão é 128x128 (ou 64x64 na arte antiga), sem trim` };
    if (quadro && w !== quadro) return { ok: false, reason: `quadro ${i} tem ${w}x${h}, diferente dos outros (${quadro}x${quadro}): use um tamanho só por atlas` };
    quadro = w;
    if (opts.permitirTrim) {
      const r = checarRecorte(f, w, Number(j.meta?.size?.w) || 0, Number(j.meta?.size?.h) || 0);
      if (r) return { ok: false, reason: `quadro ${i} (${f.filename}): ${r}` };
    }
    const duration = Number.isFinite(f.duration) && f.duration > 0 ? f.duration : 100;
    frames.push({ filename: f.filename, duration });
  }
  const tags: AtlasTag[] = [];
  for (const t of j.meta.frameTags) {
    if (typeof t?.name !== "string" || !Number.isInteger(t.from) || !Number.isInteger(t.to)) continue;
    if (t.from < 0 || t.to >= frames.length || t.from > t.to) return { ok: false, reason: `tag '${t.name}' aponta para quadros que não existem` };
    if (parseTag(t.name)) tags.push({ name: t.name, from: t.from, to: t.to });
  }
  if (tags.length === 0) return { ok: false, reason: "nenhuma tag no formato <animacao>_<direcao> (ex.: walk_se)" };
  return { ok: true, frames, tags, size: { w: Number(j.meta?.size?.w) || 0, h: Number(j.meta?.size?.h) || 0 }, quadro: quadro || FRAME };
}

/** Confere o recorte (trim) de um quadro: devolve o motivo da recusa ou null se estiver coerente. */
function checarRecorte(f: any, src: number, atlasW: number, atlasH: number): string | null {
  const fr = f.frame, ss = f.spriteSourceSize;
  if (!fr || typeof fr !== "object") return "falta 'frame'";
  if (f.rotated) return "quadro rotacionado não é aceito";
  const n = (v: unknown) => typeof v === "number" && Number.isInteger(v);
  if (![fr.x, fr.y, fr.w, fr.h].every(n) || fr.x < 0 || fr.y < 0 || fr.w < 1 || fr.h < 1) return "'frame' inválido";
  if (atlasW && fr.x + fr.w > atlasW) return "'frame' passa da largura do atlas";
  if (atlasH && fr.y + fr.h > atlasH) return "'frame' passa da altura do atlas";
  if (fr.w === src && fr.h === src && !ss) return null; // quadro cheio sem recorte
  if (!ss || typeof ss !== "object") return "quadro recortado sem 'spriteSourceSize'";
  if (![ss.x, ss.y, ss.w, ss.h].every(n) || ss.x < 0 || ss.y < 0) return "'spriteSourceSize' inválido";
  if (ss.w !== fr.w || ss.h !== fr.h) return "'spriteSourceSize' com tamanho diferente do 'frame'";
  if (ss.x + ss.w > src || ss.y + ss.h > src) return "o recorte sai do quadro de origem";
  return null;
}

export const totalDuration = (frames: { duration: number }[]) => frames.reduce((n, f) => n + f.duration, 0);


// ============================================================================ CAMADAS (personagem modular, M1)
// Convenções em docs/PERSONAGENS_MODULARES.md (§1 z-order, §2 formato, §3 raridade).

export type Slot = "capa" | "corpo" | "roupa" | "botas" | "armadura" | "cabelo" | "elmo" | "mao2" | "arma";
export const SLOTS: readonly Slot[] = ["capa", "corpo", "roupa", "botas", "armadura", "cabelo", "elmo", "mao2", "arma"];
/** peças que NÃO espelham em SW/NW quando têm as 4 diagonais desenhadas (decisão 3 do doc) */
export const SLOTS_ASSIMETRICOS: ReadonlySet<Slot> = new Set<Slot>(["arma", "mao2", "capa"]);
export type Diag = "se" | "sw" | "ne" | "nw";
export const DIAGS: readonly Diag[] = ["se", "sw", "ne", "nw"];

/**
 * Ordem de empilhamento (maior = mais à frente) por slot e diagonal. É DADO: se um caso real falhar, muda-se uma célula.
 * SE/SW (de frente): capa, corpo, roupa, botas, armadura, cabelo, elmo, mao2, arma. NE/NW (de costas): a capa sobe
 * para depois da armadura. A mão secundária fica 1 abaixo da arma. `_acento` usa a posição da peça + ACENTO_Z.
 */
const frente: Record<Slot, number> = { capa: 1, corpo: 2, roupa: 3, botas: 4, armadura: 5, cabelo: 6, elmo: 7, mao2: 8, arma: 9 };
const costas: Record<Slot, number> = { corpo: 2, roupa: 3, botas: 4, armadura: 5, capa: 6, cabelo: 7, elmo: 8, mao2: 9, arma: 10 };
export const Z_POR_DIRECAO: Record<Slot, Record<Diag, number>> = Object.fromEntries(
  SLOTS.map((sl) => [sl, { se: frente[sl], sw: frente[sl], ne: costas[sl], nw: costas[sl] }]),
) as Record<Slot, Record<Diag, number>>;
export const ACENTO_Z = 0.5;

/** diagonal "de frente" (SE/SW) ou "de costas" (NE/NW) para qualquer direção da tela */
export function diagonalDe(d: Dir): Diag {
  switch (d) {
    case "se": case "e": case "s": return "se";
    case "sw": case "w": return "sw";
    case "ne": case "n": return "ne";
    default: return "nw";
  }
}
/** posição z de uma camada (peça ou acento) para a direção em que o personagem está desenhado */
export function zDaCamada(slot: Slot, dir: Dir, acento = false): number {
  return Z_POR_DIRECAO[slot][diagonalDe(dir)] + (acento ? ACENTO_Z : 0);
}
/** índice fracionário de profundidade somado ao depth do ator (mantém as camadas coladas ao corpo) */
export const PASSO_DEPTH = 0.001;
export function depthDaCamada(depthAtor: number, slot: Slot, dir: Dir, acento = false): number {
  return depthAtor + zDaCamada(slot, dir, acento) * PASSO_DEPTH;
}
/** ordena camadas de baixo para cima para a direção dada (estável) */
export function ordenarCamadas<T extends { slot: Slot; acento?: boolean }>(camadas: readonly T[], dir: Dir): T[] {
  return camadas.map((c, i) => ({ c, i, z: zDaCamada(c.slot, dir, !!c.acento) })).sort((a, b) => a.z - b.z || a.i - b.i).map((x) => x.c);
}

export interface EstadoVisual { armadura?: boolean; elmoCobreCabelo?: boolean; armaDuasMaos?: boolean }
/** quais slots realmente desenham: roupa some sob armadura, cabelo sob elmo que cobre, mao2 com arma de duas mãos */
export function slotsVisiveis(presentes: Iterable<Slot>, e: EstadoVisual = {}): Set<Slot> {
  const out = new Set<Slot>(presentes);
  if (e.armadura || out.has("armadura")) out.delete("roupa");
  if (e.elmoCobreCabelo && out.has("elmo")) out.delete("cabelo");
  if (e.armaDuasMaos && out.has("arma")) out.delete("mao2");
  return out;
}

/**
 * Direção de uma camada. Peças que espelham seguem pickDirection. Peças que NÃO espelham (assimétricas) nunca usam
 * flip: sem o desenho próprio da direção, devolve a diagonal desenhada mais próxima do mesmo lado, ou null (some).
 */
export function pickCamada(want: Dir, has: (d: Dir) => boolean, espelha: boolean): Pick | null {
  if (espelha) return pickDirection(want, has);
  for (const [d, flip] of CANDIDATES[want]) if (!flip && has(d)) return { dir: d, flip: false };
  return null;
}

/** "walk_se_03" -> { anim: "walk", dir: "se", idx: 3, largura: 2 } (quadros das camadas: <anim>_<dir>_<NN>) */
export function parseFrameName(name: string): { anim: string; dir: Dir; idx: number; largura: number } | null {
  const m = /^([a-z0-9]+)_([a-z]+)_(\d+)$/.exec(name.toLowerCase());
  if (!m || !isDir(m[2])) return null;
  return { anim: m[1], dir: m[2], idx: parseInt(m[3], 10), largura: m[3].length };
}
export function frameName(anim: string, dir: Dir, idx: number, largura = 2): string {
  return `${anim}_${dir}_${String(idx).padStart(largura, "0")}`;
}

/** O que um atlas de camada sabe dizer: quantos quadros tem em "<anim>_<dir>" (0 = não tem). */
export type ContagemCamada = (anim: string, dir: Dir) => number;
export interface QuadroResolvido { atlas: number; frame: string; dir: Dir; flip: boolean; anim: string }

/**
 * Quadro que uma camada deve mostrar para ficar sincronizada com o corpo (mestre): mesma animação e mesmo índice,
 * na direção própria da camada (`pickCamada`, sem espelho nas assimétricas). `atlases` em ordem de preferência
 * (ex.: [combat, loco]). Se a camada não tem a animação, usa as alternativas (`animFallbacks`) e por fim idle;
 * se tem menos quadros que o mestre, limita ao último. Nulo = a camada não desenha neste quadro.
 */
export function resolverQuadroCamada(
  mestre: string, dirDesejada: Dir, atlases: readonly ContagemCamada[], espelha: boolean,
): QuadroResolvido | null {
  const p = parseFrameName(mestre);
  if (!p) return null;
  for (const anim of [...animFallbacks(p.anim), "idle"]) {
    for (let a = 0; a < atlases.length; a++) {
      const pick = pickCamada(dirDesejada, (d) => atlases[a](anim, d) > 0, espelha);
      if (!pick) continue;
      const n = atlases[a](anim, pick.dir);
      return { atlas: a, frame: frameName(anim, pick.dir, Math.min(p.idx, n - 1), p.largura), dir: pick.dir, flip: pick.flip, anim };
    }
  }
  return null;
}

// ---------------------------------------------------------------- raridade (tint, brilho)
const ORDEM_RARIDADE = ["junk", "common", "uncommon", "rare", "epic", "legendary", "mythic", "ancestral"] as const;
export const indiceRaridade = (r: string | undefined): number => ORDEM_RARIDADE.indexOf((r ?? "common") as (typeof ORDEM_RARIDADE)[number]);
/** cor do tint do acento (RARITY_HEX); raridade desconhecida = Normal */
export function tintDaRaridade(r: string | undefined): number {
  const i = indiceRaridade(r);
  return RARITY_HEX[ORDEM_RARIDADE[i < 0 ? 1 : i]];
}
/** Épico em diante pulsa; Lendário em diante ganha a cópia aditiva (limitada aos mais próximos) */
export const brilhaPulso = (r: string | undefined) => indiceRaridade(r) >= 4;
export const brilhaAditivo = (r: string | undefined) => indiceRaridade(r) >= 5;
/** mistura a cor com branco: k 0 = cor, 1 = branco */
export function misturarBranco(cor: number, k: number): number {
  const m = (c: number) => Math.round(c + (255 - c) * Math.max(0, Math.min(1, k)));
  return (m((cor >> 16) & 255) << 16) | (m((cor >> 8) & 255) << 8) | m(cor & 255);
}
/** pulso suave 0..1 (ms, fase por ator para não pulsarem juntos) */
export const pulsoBrilho = (tempo: number, fase = 0) => 0.5 + 0.5 * Math.sin(tempo / 380 + fase);
/** ids dos N atores mais próximos (menor distância; empate pela ordem de entrada) */
export function maisProximos(atores: readonly { id: string; dist: number }[], n = 8): Set<string> {
  return new Set([...atores].map((a, i) => ({ a, i })).sort((x, y) => x.a.dist - y.a.dist || x.i - y.i).slice(0, Math.max(0, n)).map((x) => x.a.id));
}

// ---------------------------------------------------------------- nomes de arquivos das camadas
export type GrupoAnim = "loco" | "combat";
/** grupo de carregamento de uma animação: idle/walk/hit/dodge = loco; attack/skill/death = combat */
export function grupoDaAnim(anim: string): GrupoAnim {
  return anim === "attack" || anim === "skill" || anim === "death" || anim === "windup" ? "combat" : "loco";
}
export const caminhoCamada = (stem: string, grupo: GrupoAnim, ext: "png" | "json") => `assets/characters/layers/${stem}_${grupo}.${ext}`;
