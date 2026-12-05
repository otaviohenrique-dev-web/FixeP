// Regras de coleta: ferramenta na mochila, cargas por personagem, retorno do nó e loja.
import { ITEMS, RECURSOS_COLETA, TOOL_IDS, buyPrice, shopStock } from "@frixep/shared";
import { cargasDe, esgotados, gastarCarga, temFerramenta } from "../src/game/coleta.js";
import { addItem, emptyInventory } from "../src/game/inventory.js";

let ok = 0, falhas = 0;
const check = (nome: string, v: boolean) => { if (v) ok++; else { falhas++; console.log(`FALHOU  ${nome}`); } };
const cobre = RECURSOS_COLETA.cobre_bruto;

for (const id of ["cobre_bruto", "madeira_comum", "erva_simples"]) {
  const r = RECURSOS_COLETA[id];
  check(`${id}: o material existe e empilha`, ITEMS[r.itemDropId]?.kind === "material" && ITEMS[r.itemDropId].stack === 99);
  check(`${id}: há ferramenta à venda`, TOOL_IDS.some((t) => ITEMS[t].tool?.tipo === r.ferramentaNecessaria && shopStock("archer").includes(t) && buyPrice(t) > 0));
}
const inv = emptyInventory();
check("sem ferramenta não coleta", !temFerramenta(inv, cobre));
addItem(inv, "ferr_machado_t1", 1);
check("ferramenta errada não serve", !temFerramenta(inv, cobre));
addItem(inv, "ferr_picareta_t1", 1);
check("picareta na mochila serve", temFerramenta(inv, cobre));
check("picareta T1 não serve para minério T2", !temFerramenta(inv, RECURSOS_COLETA.ferro_refinado ?? { ...cobre, tierMinimoFerramenta: 2 }));

const t0 = 1_000_000;
for (let i = cobre.cargasMaximas - 1; i >= 0; i--) check(`sobram ${i} cargas`, gastarCarga("a", "6:3", cobre, t0) === i);
check("esgotado para quem coletou", cargasDe("a", "6:3", cobre, t0) === 0 && esgotados("a", 6, t0)[0]?.[0] === 3);
check("outro personagem tem o nó cheio", cargasDe("b", "6:3", cobre, t0) === cobre.cargasMaximas);
const volta = t0 + cobre.respawnSegundos * 1000;
check("volta cheio depois do tempo", cargasDe("a", "6:3", cobre, volta) === cobre.cargasMaximas && esgotados("a", 6, volta).length === 0);
console.log(`${ok}/${ok + falhas} verificações passaram`);
process.exit(falhas ? 1 : 0);
