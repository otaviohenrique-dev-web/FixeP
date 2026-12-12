// Golpes dos inimigos comuns: escolha por distância e geometria das áreas (a mesma que o cliente desenha).
import { GOLPES, escolherGolpe, golpeAcerta } from "@frixep/shared";

let ok = 0, falhas = 0;
const check = (nome: string, v: boolean) => { if (v) ok++; else { falhas++; console.log(`FALHOU  ${nome}`); } };
const [corte, investida] = GOLPES.skeleton;

check("perto, o esqueleto corta; a média distância, investe", escolherGolpe("skeleton", 1.5, 0)?.golpe.id === "corte" && escolherGolpe("skeleton", 4, 0)?.golpe.id === "investida");
check("longe demais não há golpe", escolherGolpe("skeleton", 9, 0) === null);
check("o lobo alterna entre bote e uivo", (() => { const a = escolherGolpe("wolf", 3, 0)!, b = escolherGolpe("wolf", 3, a.prox)!; return a.golpe.id !== b.golpe.id; })());
check("cone acerta quem está à frente", golpeAcerta(corte, 0, 0, 0, 2, 0, 0.4));
check("cone não acerta quem está atrás", !golpeAcerta(corte, 0, 0, 0, -2, 0, 0.4));
check("linha acerta no meio do caminho", golpeAcerta(investida, 0, 0, 0, 3, 0.5, 0.4));
check("linha não acerta quem saiu de lado", !golpeAcerta(investida, 0, 0, 0, 3, 2, 0.4));
console.log(`${ok}/${ok + falhas} verificações passaram`);
process.exit(falhas ? 1 : 0);
