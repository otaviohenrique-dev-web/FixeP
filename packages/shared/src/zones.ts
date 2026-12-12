import { ARRIVAL_SAFE_RADIUS } from "./index";
// Zonas do mundo: cada uma é uma sala própria no servidor. Os dados ficam aqui para servidor e cliente concordarem.
// Não há faixa de nível: qualquer jogador pode atravessar quando quiser; as zonas mais fundas são MUITO mais punitivas
// (inimigos de nível alto) e, em troca, concentram mais recursos (`lootMult` maior = mais itens e raridades melhores).

import type { MaterialId, Rarity } from "./items";

export type EnemyKind = "skeleton" | "wolf" | "wraith" | "bone_king" | "frost_alpha" | "crypt_lord";
export type ZoneTheme = "ash" | "frost" | "crypt" | "town";

export interface PortalDef { x: number; y: number; r: number; to: number }
/** Ponto de caça (estilo MU): `count` inimigos espalhados num círculo de raio `spread` em volta de (x, y). Sem `count` é um inimigo só, exatamente em (x, y).
 *  `levelMax` faz o nível subir ao longo do grupo, de `level` até `levelMax`. A ordem da lista define os ids (e1, e2...): pontos novos vão sempre no FIM. */
export interface EnemySpawn { kind: EnemyKind; x: number; y: number; level: number; count?: number; spread?: number; levelMax?: number }
/** Um inimigo já posicionado (resultado de `expandSpawns`). */
export interface EnemyPlacement { kind: EnemyKind; x: number; y: number; level: number }
/** Grau de risco das zonas de coleta: azul (sem PvP), amarela (PvP opcional) e preta (PvP obrigatório). */
export type Risco = "azul" | "amarela" | "preta";
export const RISCOS: Record<Risco, { nivel: number; nome: string; cor: string; simbolo: string; resumo: string; aviso: string }> = {
  azul: { nivel: 1, nome: "Zona azul", cor: "#4aa8ff", simbolo: "🔵", resumo: "Sem PvP e sem perda · coleta Profana", aviso: "" },
  amarela: {
    nivel: 2, nome: "Zona amarela", cor: "#ffd23f", simbolo: "🟡", resumo: "PvP opcional · coleta Amaldiçoada",
    aviso: "O PvP é opcional: só há dano entre dois jogadores que ligaram o modo PvP. Se você ligar e for abatido por outro jogador em PvP, os itens da MOCHILA caem no chão e qualquer um pode pegar. Equipamento vestido e moedas ficam com você.",
  },
  preta: {
    nivel: 3, nome: "Zona preta", cor: "#e5484d", simbolo: "☠", resumo: "PvP o tempo todo, mochila em jogo · coleta Abissal",
    aviso: "Todos fora do seu grupo são inimigos o tempo todo e NÃO há como desligar o PvP. Se outro jogador abater você, os itens da MOCHILA caem no chão e qualquer um pode pegar. Equipamento vestido e moedas ficam com você.",
  },
};

export interface ZoneDef {
  id: number;
  name: string;
  theme: ZoneTheme;
  w: number;
  h: number;
  spawn: { x: number; y: number }; // ponto de nascimento padrão (entrada, reconexão e renascimento)
  arrive: Record<number, { x: number; y: number }>; // onde se chega vindo de cada zona (fora do raio dos portais)
  portals: readonly PortalDef[]; // basta pisar neles: o servidor decide a travessia
  enemies: readonly EnemySpawn[]; // pontos de caça; use `expandSpawns(zone)` para a lista final de inimigos
  lootMult: number; // dificuldade relativa da zona (informativo; os números reais ficam em `drops` e `boss`)
  drops: ZoneDrops; // o que os inimigos comuns soltam
  boss?: ZoneBoss; // o chefe da zona (um por zona) e o baú que ele solta; a cidade não tem
  map?: string; // arquivo .tmj (data/mapas): colisão no servidor e chão desenhado em blocos no cliente
  pacifica?: boolean; // zona de coleta sem PvP (diferente de `safe`, que é a cidade)
  safe?: boolean; // zona segura (cidade): sem inimigos, sem dano e sem PvP, nem por habilidade de área ou armadilha
  risco?: Risco; // zonas de coleta em cadeia (azul, amarela, preta)
  pelaZona?: number; // não aparece como destino do portão da cidade: chega-se andando, pelos portais desta zona
  pvp?: boolean; // arena: o PvP vale SÓ aqui (jogadores ferem uns aos outros, sem fogo amigo de grupo); morrer renasce na arena, sem perda
  vault?: { x: number; y: number }; // baú de armazenamento fixo (só na cidade)
}

/** Drops de inimigos comuns: chance de equipamento/poção/material por abate e pesos das raridades e dos materiais.
 *  Raridade que não está na tabela NUNCA cai aqui (teto da zona). `material` é a chance de sair UM material de craft (escolhido por `materials`). */
export interface ZoneDrops {
  gear: number; potion: number; weights: Partial<Record<Rarity, number>>;
  material: number; materials: Partial<Record<MaterialId, number>>;
}

/** Lixo (cinza) cai de inimigo comum em todas as zonas de caça (vende barato, desmonta em Ferro Bruto e 3 viram 1 Comum na fusão).
 *  o dev mudou a regra (design definitivo): épico, lendário, mítico e ANCESTRAL NÃO caem em zona nenhuma hoje (nem inimigos, nem baús).
 *  Eles ficam reservados para chefes de nível alto (futuros, a partir deste nível): o sorteio (`rarityLiberada`, em loot.ts) consulta isto.
 *  Hoje nenhum chefe chega a este nível, então nada épico+ sai de drop. */
export const EPIC_PLUS_MIN_BOSS_LEVEL = 45;
const EPIC_PLUS: readonly Rarity[] = ["epic", "legendary", "mythic", "ancestral"];
/** Pode sair esta raridade? Verde e abaixo: sempre. Épico+: só de baú de chefe com nível >= EPIC_PLUS_MIN_BOSS_LEVEL (`origem.chefe` = nível do chefe). Inimigo comum nunca. */
export function rarityLiberada(r: Rarity, origem: { chefe?: number } = {}): boolean {
  if (!EPIC_PLUS.includes(r)) return true;
  return origem.chefe !== undefined && origem.chefe >= EPIC_PLUS_MIN_BOSS_LEVEL;
}

/** Chefe: aparece sempre; ao cair, volta depois de `respawnS`. O baú dá `count` itens (o primeiro, no mínimo `min`) e a tabela é o teto da zona. */
export interface ZoneBoss {
  kind: EnemyKind; x: number; y: number; level: number; respawnS: number; name: string;
  chest: { count: number; min: Rarity; weights: Partial<Record<Rarity, number>> };
}

export const PORTAL_RADIUS = 1.6; // tamanho da passagem (desenho do portão)
/** Gatilho da travessia (tiles do centro do portão): só atravessa quem encosta na passagem, não alguns tiles antes. */
export const PORTAL_TRIGGER_RADIUS = 0.6;

/** A cidade segura: onde todo personagem novo nasce, onde se renasce depois de morrer e onde ficam os NPCs de ofício e o baú. */
export const HUB_ZONE = 4;

export const ZONES: Record<number, ZoneDef> = {
  4: {
    id: 4, name: "Cidade de Brasalume", theme: "town", w: 120, h: 120,
    spawn: { x: 24, y: 30 },
    // a cidade tem o portão norte (leva direto à Orla de Cinzas) e o portal provisório da Arena.
    // chegando de qualquer zona de combate o jogador aparece logo dentro do portão (fora do raio dele)
    arrive: { 5: { x: 9, y: 58 }, 6: { x: 24, y: 3 } },
    // portal 0: o portão norte leva DIRETO à Orla de Cinzas (sem menu); y 0 = borda andável (o mapa prende em 0): o arco pintado fica na muralha logo acima
    // portal 1: Arena Sangrenta, PROVISÓRIO (sai depois): disco rúnico no NO do minimapa (x pequeno, meio da muralha oeste). Para remover: apague este item, `arrive[5]` e o marcador em portalprev.ts
    portals: [{ x: 24, y: 0, r: PORTAL_RADIUS, to: 6 }, { x: 6, y: 58, r: PORTAL_RADIUS, to: 5 }],
    enemies: [],
    lootMult: 0,
    drops: { gear: 0, potion: 0, weights: {}, material: 0, materials: {} },
    safe: true,
    vault: { x: 31, y: 30 },
  },
  5: {
    // Arena Sangrenta: o único lugar com PvP. Sem monstros comuns nem chefe; sai-se pelo portal sul, de volta à cidade.
    // Acesso: pelo mapa-mundo do portão de Brasalume (a arena entra na lista como qualquer zona de combate).
    id: 5, name: "Arena Sangrenta", theme: "ash", w: 36, h: 36,
    spawn: { x: 30, y: 18 }, // renascer depois de morrer (dentro da arena, sem perda)
    arrive: { 4: { x: 18, y: 30 } }, // chegando de Brasalume: junto do portão sul que leva de volta (a 3 tiles, como nas outras zonas)
    portals: [{ x: 18, y: 33, r: PORTAL_RADIUS, to: 4 }],
    enemies: [],
    lootMult: 0,
    drops: { gear: 0, potion: 0, weights: {}, material: 0, materials: {} },
    pvp: true,
  },
  6: {
    // Orla de Cinzas (zona azul): primeira zona grande (240x240, mapa .tmj), sem PvP e sem inimigos; coleta só de grau 1.
    // Chega-se pelo mapa-mundo do portão de Brasalume; o portal sul volta à cidade e o norte leva ao Bosque Retorcido.
    id: 6, name: "Orla de Cinzas", theme: "ash", w: 240, h: 240, map: "orla_de_cinzas.tmj", pacifica: true, risco: "azul",
    spawn: { x: 120, y: 235 },
    arrive: { 4: { x: 120, y: 235 }, 7: { x: 120, y: 16 } },
    portals: [{ x: 120, y: 238, r: PORTAL_RADIUS, to: 4 }, { x: 120, y: 13, r: PORTAL_RADIUS, to: 7 }],
    // Esqueletos (nível 1 a 7), mais fortes quanto mais longe da entrada. Pontos de grupo: o servidor desloca para o tile livre mais próximo se cair numa árvore ou parede.
    enemies: [
      { kind: "skeleton", x: 100, y: 200, level: 1, levelMax: 2, count: 5, spread: 7 },
      { kind: "skeleton", x: 145, y: 205, level: 1, levelMax: 2, count: 5, spread: 7 },
      { kind: "skeleton", x: 75, y: 200, level: 2, levelMax: 3, count: 6, spread: 9 },   // aldeia queimada
      { kind: "skeleton", x: 150, y: 165, level: 3, levelMax: 3, count: 5, spread: 8 },
      { kind: "skeleton", x: 55, y: 130, level: 3, levelMax: 4, count: 5, spread: 8 },   // naufrágios
      { kind: "skeleton", x: 85, y: 120, level: 3, levelMax: 4, count: 5, spread: 10 },  // mata morta
      { kind: "skeleton", x: 165, y: 125, level: 4, levelMax: 5, count: 7, spread: 12 }, // campo de ossadas
      { kind: "skeleton", x: 198, y: 150, level: 4, levelMax: 5, count: 4, spread: 8 },  // mina
      { kind: "skeleton", x: 85, y: 70, level: 5, levelMax: 5, count: 5, spread: 10 },
      { kind: "skeleton", x: 50, y: 60, level: 5, levelMax: 6, count: 4, spread: 6 },    // farol
      { kind: "skeleton", x: 200, y: 70, level: 5, levelMax: 6, count: 5, spread: 8 },   // arredores do forte
      { kind: "skeleton", x: 130, y: 40, level: 6, levelMax: 7, count: 5, spread: 10 },
    ],
    lootMult: 1,
    drops: { gear: 0.12, potion: 0.08, weights: { junk: 25, common: 30, uncommon: 70 }, material: 0.25, materials: { mat_ferro_bruto: 70, mat_couro_curtido: 20, mat_essencia_arcana: 10 } },
    boss: { kind: "bone_king", name: "Rei Ossudo", x: 188, y: 56, level: 6, respawnS: 300, chest: { count: 2, min: "rare", weights: { uncommon: 40, rare: 60 } } }, // forte em ruínas
  },
  7: {
    // Bosque Retorcido (zona amarela): PvP opcional, coleta só de grau 2. Entre a Orla (sul) e a Fenda (norte).
    id: 7, name: "Bosque Retorcido", theme: "ash", w: 240, h: 240, map: "bosque_retorcido.tmj", risco: "amarela", pelaZona: 6,
    spawn: { x: 120, y: 235 },
    arrive: { 6: { x: 120, y: 235 }, 8: { x: 120, y: 16 } },
    portals: [{ x: 120, y: 238, r: PORTAL_RADIUS, to: 6 }, { x: 120, y: 13, r: PORTAL_RADIUS, to: 8 }],
    // Lobos do bosque (nível 8 a 15, mais fortes ao norte) e esqueletos na pedreira.
    enemies: [
      { kind: "wolf", x: 95, y: 205, level: 8, levelMax: 9, count: 5, spread: 9 },
      { kind: "wolf", x: 150, y: 205, level: 8, levelMax: 9, count: 5, spread: 9 },
      { kind: "wolf", x: 55, y: 185, level: 9, levelMax: 10, count: 6, spread: 12 },   // pântano
      { kind: "wolf", x: 190, y: 190, level: 9, levelMax: 10, count: 5, spread: 10 },  // clareira
      { kind: "wolf", x: 120, y: 160, level: 10, levelMax: 10, count: 4, spread: 8 },
      { kind: "wolf", x: 45, y: 140, level: 10, levelMax: 11, count: 5, spread: 10 },
      { kind: "wolf", x: 195, y: 140, level: 10, levelMax: 11, count: 5, spread: 10 },
      { kind: "wolf", x: 80, y: 95, level: 12, levelMax: 13, count: 5, spread: 10 },
      { kind: "wolf", x: 160, y: 95, level: 12, levelMax: 13, count: 5, spread: 10 },
      { kind: "skeleton", x: 55, y: 55, level: 9, levelMax: 10, count: 6, spread: 12 }, // pedreira
      { kind: "wolf", x: 110, y: 60, level: 13, levelMax: 14, count: 5, spread: 10 },
      { kind: "wolf", x: 175, y: 65, level: 14, levelMax: 15, count: 5, spread: 10 },  // perto do covil
      { kind: "wolf", x: 120, y: 48, level: 14, levelMax: 15, count: 4, spread: 8 },
    ],
    lootMult: 1.6,
    drops: { gear: 0.14, potion: 0.1, weights: { junk: 20, common: 20, uncommon: 80 }, material: 0.25, materials: { mat_couro_curtido: 60, mat_ferro_bruto: 25, mat_essencia_arcana: 15 } },
    boss: { kind: "frost_alpha", name: "Lobo Alfa", x: 192, y: 30, level: 11, respawnS: 420, chest: { count: 3, min: "rare", weights: { uncommon: 30, rare: 70 } } }, // covil (anel de rocha)
  },
  8: {
    // Fenda do Eclipse (zona preta): todos contra todos (menos o grupo), coleta só de grau 3. Só o portal sul.
    id: 8, name: "Fenda do Eclipse", theme: "crypt", w: 240, h: 240, map: "fenda_do_eclipse.tmj", risco: "preta", pelaZona: 7,
    spawn: { x: 120, y: 235 },
    arrive: { 7: { x: 120, y: 235 } },
    portals: [{ x: 120, y: 238, r: PORTAL_RADIUS, to: 7 }],
    // Espectros (nível 16 a 21) e esqueletos no ossário; a ilha de chegada e o altar central ficam sem inimigos.
    enemies: [
      { kind: "wraith", x: 58, y: 168, level: 16, levelMax: 17, count: 5, spread: 10 },
      { kind: "wraith", x: 182, y: 168, level: 17, levelMax: 18, count: 5, spread: 10 },
      { kind: "wraith", x: 44, y: 104, level: 18, levelMax: 19, count: 5, spread: 10 },
      { kind: "skeleton", x: 196, y: 104, level: 18, levelMax: 19, count: 5, spread: 10 }, // ossário
      { kind: "wraith", x: 66, y: 44, level: 20, levelMax: 21, count: 4, spread: 8 },
      { kind: "wraith", x: 174, y: 44, level: 20, levelMax: 21, count: 4, spread: 8 },
    ],
    lootMult: 2.4,
    drops: { gear: 0.16, potion: 0.12, weights: { junk: 15, common: 20, uncommon: 80 }, material: 0.25, materials: { mat_essencia_arcana: 60, mat_ferro_bruto: 20, mat_couro_curtido: 20 } },
    boss: { kind: "crypt_lord", name: "Soberano das Catacumbas", x: 120, y: 30, level: 21, respawnS: 600, chest: { count: 3, min: "rare", weights: { uncommon: 25, rare: 75 } } }, // ilha do norte
  },
};

/** Ir de `de` para `para` é descer para um risco maior (amarela ou preta)? Só nesse sentido há aviso e confirmação: fugir é imediato. */
export function entradaPerigosa(de: number, para: number): boolean {
  const n = (z: number) => { const r = ZONES[z]?.risco; return r ? RISCOS[r].nivel : 0; };
  return n(para) >= 2 && n(para) > n(de);
}

/** Lista final de inimigos da zona: cada ponto de caça vira `count` inimigos espalhados (posições determinísticas: servidor e cliente concordam, sem sorteio).
 *  Os pontos de 1 inimigo ficam exatamente onde estão, então os ids antigos (e1, e2...) não mudam. */
export function expandSpawns(zone: Pick<ZoneDef, "enemies" | "w" | "h">, mult: (kind: EnemyKind) => number = () => 1): EnemyPlacement[] {
  const out: EnemyPlacement[] = [];
  for (const s of zone.enemies) {
    // `mult` é o balanceamento ao vivo do tamanho do grupo (1 = padrão); só mexe em pontos de grupo
    const n = s.count ? Math.max(1, Math.round(Math.floor(s.count) * mult(s.kind))) : 1;
    for (let i = 0; i < n; i++) {
      if (n === 1) { out.push({ kind: s.kind, x: s.x, y: s.y, level: s.level }); continue; }
      const ang = i * 2.399963; // ângulo áureo: espalha sem formar fileira
      const rad = (s.spread ?? 3) * Math.sqrt((i + 0.5) / n); // raio crescente: preenche o círculo por igual
      const x = Math.min(zone.w - 2, Math.max(1, s.x + Math.cos(ang) * rad));
      const y = Math.min(zone.h - 2, Math.max(1, s.y + Math.sin(ang) * rad));
      const level = s.levelMax && n > 1 ? Math.round(s.level + ((s.levelMax - s.level) * i) / (n - 1)) : s.level;
      out.push({ kind: s.kind, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, level });
    }
  }
  return out;
}

/** Passo (tiles) da grade dos mobs soltos pelo mapa. */
export const PASSO_ESPALHADOS = 22;

/** Mobs soltos pelo mapa todo (1 a 3 por ponto de uma grade), além dos grupos de caça: sem trecho vazio para atravessar sem atenção.
 *  Determinístico. Tipo e nível vêm do grupo de caça mais próximo. `valido` descarta tile bloqueado; longe de chegadas, portais e chefe. */
export function mobsEspalhados(zone: ZoneDef, valido: (x: number, y: number) => boolean): EnemyPlacement[] {
  if (!zone.enemies.length) return [];
  const out: EnemyPlacement[] = [];
  const livres = [zone.spawn, ...Object.values(zone.arrive), ...zone.portals];
  const ruido = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let gy = PASSO_ESPALHADOS / 2; gy < zone.h; gy += PASSO_ESPALHADOS) for (let gx = PASSO_ESPALHADOS / 2; gx < zone.w; gx += PASSO_ESPALHADOS) {
    const cx = gx + (ruido(gx, gy) - 0.5) * 12, cy = gy + (ruido(gy, gx) - 0.5) * 12;
    let perto = zone.enemies[0], dPerto = Infinity;
    for (const g of zone.enemies) { const d = Math.hypot(g.x - cx, g.y - cy); if (d < dPerto) { dPerto = d; perto = g; } }
    const n = 1 + Math.floor(ruido(gx + 7, gy + 3) * 3);
    for (let i = 0; i < n; i++) {
      const x = Math.round((cx + Math.cos(i * 2.4) * i * 1.6) * 100) / 100, y = Math.round((cy + Math.sin(i * 2.4) * i * 1.6) * 100) / 100;
      if (x < 2 || y < 2 || x > zone.w - 3 || y > zone.h - 3 || !valido(x, y)) continue;
      if (livres.some((q) => Math.hypot(x - q.x, y - q.y) <= ARRIVAL_SAFE_RADIUS + 2)) continue;
      if (zone.boss && Math.hypot(x - zone.boss.x, y - zone.boss.y) <= 12) continue;
      out.push({ kind: perto.kind, x, y, level: perto.level });
    }
  }
  return out;
}

export const ZONE_IDS: readonly number[] = Object.keys(ZONES).map(Number);
/** A zona inicial dos personagens novos é HUB_ZONE. */
export const START_ZONE = HUB_ZONE;
export const isZoneId = (z: unknown): z is number => typeof z === "number" && Number.isInteger(z) && z in ZONES;
/** Zona gravada no banco que não existe mais (ex.: as antigas 1 a 3): o personagem cai na cidade em vez de quebrar. */
export const zonaValidaOuCidade = (z: unknown): number => (isZoneId(z) ? z : HUB_ZONE);
/** Nome da sala do Colyseus de cada zona. */
export const zoneRoomName = (id: number) => `zone${id}`;
