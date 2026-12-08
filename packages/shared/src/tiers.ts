/**
 * Sub-chefes de mundo aberto: o chefe de cada zona aparece em quatro tamanhos, em lugares aleatórios.
 * TODO o balanceamento dos tiers está nesta tabela. Os multiplicadores valem sobre o chefe original da zona (o tier 3).
 */
export type TierChefe = 1 | 2 | 3 | 4;

export interface TierDef {
  cor: number; // cor do anel no chão
  vida: number; // x vida do chefe original
  dano: number; // x dano
  grupo: number; // jogadores esperados: com menos gente o chefe bate mais forte
  mecanicas: boolean; // pulso em área que ignora esquiva e mecânicas de fase (servos, caçada, etc.)
  premio: number; // x XP e tostões
  itens: number; // equipamentos a mais (ou a menos) no baú, sobre o da zona
  minimoIncomum: boolean; // o 1º item é no mínimo incomum, em vez do mínimo da zona
}

export const TIERS: Record<TierChefe, TierDef> = {
  1: { cor: 0x4fd8ff, vida: 0.25, dano: 0.55, grupo: 1, mecanicas: false, premio: 0.35, itens: -1, minimoIncomum: true },
  2: { cor: 0x9be83a, vida: 0.5, dano: 0.75, grupo: 2, mecanicas: false, premio: 0.6, itens: 0, minimoIncomum: true },
  3: { cor: 0xffd83d, vida: 1, dano: 1, grupo: 3, mecanicas: true, premio: 1, itens: 0, minimoIncomum: false },
  4: { cor: 0xff2a55, vida: 2, dano: 1.25, grupo: 5, mecanicas: true, premio: 2, itens: 2, minimoIncomum: false },
};

export const tierDe = (t: number): TierDef => TIERS[t as TierChefe] ?? TIERS[3];

/**
 * Frequência: cada zona tem `vagas` de sub-chefe, e cada vaga sorteia o que aparece (peso; 0 = ninguém).
 * Azul e verde são comuns, amarelo é raro e vermelho muito raro. Depois de morto (ou vazia), a vaga espera de 0,5 a 1,5 x o tempo do chefe da zona.
 */
export const TIER_SORTEIO = { vagas: 4, pesos: [35, 30, 22, 9, 4] };

export function sortearTier(rng: () => number = Math.random): TierChefe | 0 {
  let r = rng() * TIER_SORTEIO.pesos.reduce((a, b) => a + b, 0);
  const i = TIER_SORTEIO.pesos.findIndex((p) => (r -= p) < 0);
  return (i < 0 ? 0 : i) as TierChefe | 0;
}

/** Distâncias mínimas (em tiles) para um sub-chefe nascer. */
export const TIER_LOCAL = { daChegada: 45, dePortal: 30, entreChefes: 35, folga: 3 };

/**
 * Sorteia um tile para o sub-chefe: alcançável a pé a partir de `chegada`, com espaço livre em volta e longe dos pontos a evitar.
 * Devolve null se o mapa não tiver lugar assim.
 */
export function sortearLocal(
  w: number, h: number, bloqueado: (x: number, y: number) => boolean, chegada: { x: number; y: number },
  evitar: { x: number; y: number; r: number }[], rng: () => number = Math.random,
): [number, number] | null {
  const ini = Math.floor(chegada.y) * w + Math.floor(chegada.x);
  const visto = new Uint8Array(w * h);
  const fila = [ini];
  visto[ini] = 1;
  const bons: [number, number][] = [];
  const F = TIER_LOCAL.folga;
  for (let n = 0; n < fila.length; n++) {
    const x = fila[n] % w, y = Math.floor(fila[n] / w);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || visto[ny * w + nx] || bloqueado(nx, ny)) continue;
      visto[ny * w + nx] = 1;
      fila.push(ny * w + nx);
    }
    if (x % 2 || y % 2 || x < F || y < F || x >= w - F || y >= h - F) continue;
    if (evitar.some((p) => Math.hypot(x - p.x, y - p.y) < p.r)) continue;
    let aberto = true;
    for (let dy = -F; dy <= F && aberto; dy++) for (let dx = -F; dx <= F; dx++) if (bloqueado(x + dx, y + dy)) { aberto = false; break; }
    if (aberto) bons.push([x, y]);
  }
  return bons.length ? bons[Math.floor(rng() * bons.length)] : null;
}
