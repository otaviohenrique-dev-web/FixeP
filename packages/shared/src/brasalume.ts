/** Edifícios visíveis e bloqueios da cidade 120×120. Cliente e servidor usam as mesmas pegadas. */
export type BrasalumeHouseKind = "inn" | "smith" | "shop" | "hall" | "cottage";
export interface BrasalumeHouse {
  id: string; kind: BrasalumeHouseKind; x: number; y: number; w: number; d: number;
  floors: 1 | 2; wall: string; roof: string; door: "L" | "R"; seed: number;
}
const house = (id: string, kind: BrasalumeHouseKind, x: number, y: number, w: number, d: number,
  floors: 1 | 2, wall: string, roof: string, door: "L" | "R", seed: number): BrasalumeHouse =>
  ({ id, kind, x, y, w, d, floors, wall, roof, door, seed });

export const BRASALUME_HOUSES: readonly BrasalumeHouse[] = [
  // Bairro antigo, junto à praça e aos serviços já existentes.
  house("hall", "hall", 14, 9, 4, 3, 2, "#e2d2b0", "#414c7c", "R", 1),
  house("shop", "shop", 14, 17, 3, 3, 1, "#e4cfa6", "#84333c", "R", 2),
  house("nw1", "cottage", 7, 4, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 3),
  house("nw2", "cottage", 7, 12, 3, 3, 2, "#e4cfa6", "#84333c", "R", 4),
  house("inn", "inn", 28, 16, 4, 3, 2, "#e4cfa6", "#84333c", "L", 5),
  house("smith", "smith", 33, 16, 3, 3, 1, "#8b867c", "#84333c", "L", 6),
  house("ne1", "cottage", 38, 16, 3, 3, 1, "#e4cfa6", "#414c7c", "L", 7),
  house("ne2", "cottage", 31, 8, 3, 3, 2, "#e4cfa6", "#414c7c", "L", 8),
  house("ne3", "cottage", 36, 8, 3, 3, 1, "#e4cfa6", "#84333c", "L", 9),
  house("sw1", "cottage", 7, 29, 3, 3, 1, "#e4cfa6", "#84333c", "R", 10),
  house("sw2", "cottage", 14, 32, 4, 3, 2, "#e4cfa6", "#414c7c", "R", 11),
  house("sw3", "cottage", 7, 36, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 12),
  house("se1", "cottage", 34, 28, 3, 3, 1, "#e4cfa6", "#84333c", "L", 13),
  house("se2", "cottage", 39, 28, 3, 3, 2, "#e4cfa6", "#414c7c", "L", 14),
  house("se3", "cottage", 34, 35, 3, 3, 2, "#e4cfa6", "#414c7c", "L", 15),
  house("se4", "cottage", 39, 35, 3, 3, 1, "#c8ae86", "#84333c", "L", 16),
  // Novas moradias distribuídas pelos caminhos do mapa completo.
  house("n1", "cottage", 50, 15, 3, 3, 2, "#e4cfa6", "#414c7c", "L", 17),
  house("n2", "cottage", 71, 15, 3, 3, 1, "#e4cfa6", "#84333c", "R", 18),
  house("n3", "cottage", 89, 20, 3, 3, 2, "#e4cfa6", "#414c7c", "L", 19),
  house("n4", "cottage", 105, 20, 3, 3, 1, "#e4cfa6", "#84333c", "R", 20),
  house("n5", "cottage", 48, 38, 3, 3, 1, "#e4cfa6", "#414c7c", "L", 21),
  house("n6", "cottage", 69, 38, 3, 3, 2, "#e2d2b0", "#414c7c", "R", 22),
  house("central1", "hall", 48, 49, 4, 3, 2, "#e4cfa6", "#84333c", "L", 23),
  house("central2", "cottage", 52, 43, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 24),
  house("central3", "inn", 67, 45, 4, 3, 2, "#e4cfa6", "#84333c", "L", 25),
  house("central4", "cottage", 70, 51, 3, 3, 1, "#e4cfa6", "#414c7c", "L", 26),
  house("w1", "cottage", 14, 50, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 27),
  house("w2", "cottage", 32, 50, 3, 3, 2, "#e4cfa6", "#84333c", "L", 28),
  house("w3", "cottage", 14, 70, 3, 3, 2, "#e4cfa6", "#414c7c", "R", 29),
  house("w4", "cottage", 33, 70, 3, 3, 1, "#e4cfa6", "#414c7c", "L", 30),
  house("s1", "cottage", 48, 83, 3, 3, 1, "#e4cfa6", "#84333c", "R", 31),
  house("s2", "cottage", 68, 84, 3, 3, 2, "#e2d2b0", "#414c7c", "L", 32),
  house("s3", "cottage", 48, 106, 3, 3, 2, "#e4cfa6", "#414c7c", "R", 33),
  house("s4", "cottage", 82, 100, 3, 3, 1, "#e4cfa6", "#84333c", "L", 34),
  house("s5", "cottage", 91, 109, 3, 3, 1, "#e4cfa6", "#414c7c", "L", 35),
  house("s6", "cottage", 21, 102, 3, 3, 2, "#e4cfa6", "#84333c", "R", 36),
  house("s7", "cottage", 17, 90, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 37),
  house("e1", "cottage", 67, 67, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 38),
  house("e2", "cottage", 83, 66, 3, 3, 2, "#e4cfa6", "#84333c", "L", 39),
  house("e3", "cottage", 104, 66, 3, 3, 1, "#e4cfa6", "#414c7c", "L", 40),
  house("e4", "cottage", 85, 72, 3, 3, 1, "#e4cfa6", "#414c7c", "R", 41),
  house("e5", "cottage", 104, 74, 3, 3, 2, "#e4cfa6", "#414c7c", "L", 42),
];

/** Moradores de ambientação, sem comércio ou quest até receberem ações no servidor. */
export const BRASALUME_CITIZENS = [
  { id: "cid_lia", name: "Lia", x: 12, y: 24, look: 0 },
  { id: "cid_eron", name: "Eron", x: 24, y: 42, look: 1 },
  { id: "cid_mara", name: "Mara", x: 36, y: 24, look: 2 },
  { id: "cid_ivo", name: "Ivo", x: 24, y: 55, look: 3 },
  { id: "cid_ada", name: "Ada", x: 34, y: 58, look: 0 },
  { id: "cid_tomas", name: "Tomás", x: 44, y: 60, look: 1 },
  { id: "cid_nora", name: "Nora", x: 55, y: 60, look: 2 },
  { id: "cid_breno", name: "Breno", x: 65, y: 60, look: 3 },
  { id: "cid_iris", name: "Íris", x: 60, y: 42, look: 0 },
  { id: "cid_dario", name: "Dário", x: 60, y: 75, look: 1 },
  { id: "cid_elda", name: "Elda", x: 96, y: 60, look: 2 },
  { id: "cid_cael", name: "Cael", x: 60, y: 96, look: 3 },
  { id: "cid_sara", name: "Sara", x: 85, y: 76, look: 0 },
  { id: "cid_lor", name: "Lor", x: 37, y: 96, look: 1 },
  { id: "cid_bela", name: "Bela", x: 94, y: 33, look: 2 },
  { id: "cid_nilo", name: "Nilo", x: 77, y: 29, look: 3 },
  { id: "cid_eva", name: "Eva", x: 80, y: 97, look: 0 },
  { id: "cid_otto", name: "Otto", x: 16, y: 60, look: 1 },
] as const;

/** Perímetro e arena: a mesma grade alimenta arte e colisão autoritativa. */
export const BRASALUME_BARRIERS = (() => {
  const out: {x:number;y:number;kind:"wall"|"fence"}[] = [];
  for (let i=0;i<120;i++) {
    if (i<22 || i>26) out.push({x:i,y:0,kind:"wall"});
    out.push({x:i,y:119,kind:"wall"});
    if(i>0&&i<119) out.push({x:0,y:i,kind:"wall"},{x:119,y:i,kind:"wall"});
  }
  for(let x=79;x<=106;x++) out.push({x,y:37,kind:"fence"},{x,y:56,kind:"fence"});
  for(let y=38;y<56;y++) {
    if(y<45||y>49) out.push({x:79,y,kind:"fence"});
    out.push({x:106,y,kind:"fence"});
  }
  return out;
})();
export const inBrasalumeArena = (x:number,y:number) => x>=78&&x<=107&&y>=36&&y<=57;

/** Bacia do chafariz no centro da praça (24, 24): 3×3 tiles que ninguém atravessa. */
export const BRASALUME_FOUNTAIN_BLOCKS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: 24 + dx, y: 24 + dy })));

export const BRASALUME_DUMMIES = Array.from({length:6},(_,i)=>({
 id:`training_${i}`,x:101,y:41+i*2,heal:i>=3
}));

/** Pausa entre combos; bonecos de cura reiniciam com o mesmo piso dos de dano. */
export const TRAINING_RESET_S = 5;
export const TRAINING_HP_FLOOR = 0.05;
