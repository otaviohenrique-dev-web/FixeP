// Testes da regra pura do preço por unidade do mercado (sem banco): mínimo e máximo por unidade, total, taxa, líquido,
// proteção contra estouro, mensagens, preço sugerido e a faixa da barra deslizante.
// Uso (na raiz): npx tsx packages/shared/src/mercado_unitario.unit.ts   (ou npm run test:market:unitario:unit -w @frixep/server)
import "./index"; // ordem de carga normal do pacote
import { ITEMS } from "./items";
import { itemValue } from "./economy";
import {
  MARKET_DAYS, MARKET_PRICE, MARKET_MIN_PRICE, MARKET_MAX_PRICE, MARKET_FEE_PCT, MARKET_CURRENCY_NAME, listingFee, minListingPrice,
  minUnitPrice, maxUnitPrice, checkUnitPrice, unitPriceMessage, suggestedUnitPrice, priceSliderPlan, priceRefLabel, PRICE_SLIDER_POSITIONS,
  type MarketCurrency, type UnitPriceCheck,
} from "./market";

let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`);
  if (!ok) fails++;
};
const CURS: MarketCurrency[] = ["iron", "obols"];
const POCAO = "pocao_de_vida", MAT = "mat_couro_curtido", ARMADURA = "warrior_armor_rare";
for (const id of [POCAO, MAT, ARMADURA]) if (!ITEMS[id]) throw new Error("item de teste ausente: " + id);

console.log("\n== Constantes ==");
check("a listagem nova dura 30 dias", MARKET_DAYS === 30);
check("o teto do total cabe no inteiro do banco (2.147.483.647) com folga", MARKET_PRICE.iron.max === MARKET_MAX_PRICE && MARKET_MAX_PRICE < 2_147_483_647 && MARKET_PRICE.obols.max === 99_999);

console.log("\n== Mínimo e máximo por unidade (derivam dos limites do TOTAL do lote) ==");
{
  check("quantidade 1: o mínimo por unidade é o mínimo do lote (poção = piso de 25)", minUnitPrice(POCAO, 1) === 25 && minUnitPrice(POCAO, 1) === minListingPrice(POCAO, 1) && minUnitPrice(ARMADURA, 1) === minListingPrice(ARMADURA, 1));
  let okMin = true, okMax = true, falha = "";
  for (const cur of CURS) for (const id of [POCAO, MAT, ARMADURA]) for (const q of [1, 2, 3, 7, 24, 99, 999]) {
    const mn = minUnitPrice(id, q, cur), mx = maxUnitPrice(q, cur);
    // o menor inteiro cujo total cobre o mínimo do lote
    if (!(mn >= 1 && mn * q >= minListingPrice(id, q, cur) && (mn === 1 || (mn - 1) * q < minListingPrice(id, q, cur)))) { okMin = false; falha ||= `min ${id} x${q} ${cur}=${mn}`; }
    // o maior inteiro cujo total não passa do teto
    if (!(mx * q <= MARKET_PRICE[cur].max && (mx + 1) * q > MARKET_PRICE[cur].max)) { okMax = false; falha ||= `max x${q} ${cur}=${mx}`; }
  }
  check("o mínimo é o menor inteiro cujo total (x qtd.) cobre o mínimo do lote", okMin, falha);
  check("o máximo é o maior inteiro cujo total (x qtd.) não passa do teto da moeda", okMax, falha);
  check("o piso de 25 vale para o TOTAL: 24 unidades de material a 1 não passam (total 24 < 25)", minUnitPrice(MAT, 24) * 24 >= MARKET_MIN_PRICE && checkUnitPrice(MAT, 24, 1).ok === false);
  check("quantidade inválida (0, negativa, fração, NaN) é tratada como 1 (nunca divide por zero)", [0, -3, 0.4, NaN].every((q) => minUnitPrice(POCAO, q) === minUnitPrice(POCAO, 1) && maxUnitPrice(q) === maxUnitPrice(1)));
}

console.log("\n== checkUnitPrice: total, taxa e líquido ==");
{
  const c = checkUnitPrice(MAT, 24, 41);
  check("24 a 41 cada = total 984, taxa 4% sobre o total (39), líquido 945", c.ok && c.total === 984 && c.fee === listingFee(984) && c.fee === 39 && c.net === 945 && c.unit === 41, JSON.stringify(c));
  check("o total é sempre unidade x quantidade, inteiro", [1, 2, 24, 999].every((q) => { const r = checkUnitPrice(MAT, q, 500); return r.ok && r.total === 500 * q && Number.isInteger(r.total); }));
  check("a taxa é calculada sobre o total (nunca sobre a unidade)", (() => { const r = checkUnitPrice(MAT, 100, 1000); return r.ok && r.fee === Math.round((100_000 * MARKET_FEE_PCT) / 100); })());
  check("quantidade 1: total = unidade (como o preço total de antes)", (() => { const r = checkUnitPrice(ARMADURA, 1, 1000); return r.ok && r.total === 1000 && r.fee === listingFee(1000); })());
  const recusas: [string, unknown][] = [["zero", 0], ["negativo", -5], ["fração", 40.5], ["NaN", NaN], ["Infinity", Infinity], ["-Infinity", -Infinity], ["MAX_SAFE_INTEGER", Number.MAX_SAFE_INTEGER], ["2^53", 2 ** 53], ["1e300", 1e300], ["texto", "41"], ["null", null], ["undefined", undefined], ["objeto", {}], ["lista", [41]], ["booleano", true]];
  for (const [nome, v] of recusas) check(`recusa preço por unidade inválido: ${nome}`, !checkUnitPrice(MAT, 24, v).ok);
  const mn = minUnitPrice(MAT, 24), mx = maxUnitPrice(24);
  const baixo = checkUnitPrice(MAT, 24, mn - 1), alto = checkUnitPrice(MAT, 24, mx + 1);
  check("abaixo do mínimo = low e acima do máximo = high (com os limites na resposta)", !baixo.ok && baixo.why === "low" && baixo.min === mn && !alto.ok && alto.why === "high" && alto.max === mx);
  check("exatamente o mínimo e exatamente o máximo são aceitos", checkUnitPrice(MAT, 24, mn).ok && checkUnitPrice(MAT, 24, mx).ok);
  check("proteção contra estouro: o total aceito nunca passa do teto (nem em 999 unidades no preço máximo)", CURS.every((cur) => [1, 2, 24, 999].every((q) => { const r = checkUnitPrice(MAT, q, maxUnitPrice(q, cur), cur); return r.ok && r.total <= MARKET_PRICE[cur].max && !checkUnitPrice(MAT, q, maxUnitPrice(q, cur) + 1, cur).ok; })));
  check("unidade igual ao teto do total com 2 ou mais unidades é recusada (o total estouraria)", !checkUnitPrice(MAT, 2, MARKET_MAX_PRICE).ok && !checkUnitPrice(MAT, 999, MARKET_MAX_PRICE).ok && checkUnitPrice(ARMADURA, 1, MARKET_MAX_PRICE).ok);
  check("Óbolos têm o teto de 99.999 no lote", !checkUnitPrice(MAT, 2, 50_000, "obols").ok && checkUnitPrice(MAT, 2, 49_999, "obols").ok);
  const rico = Object.keys(ITEMS).find((id) => itemValue(id) >= 4000);
  const impossivel = rico ? checkUnitPrice(rico, 100_000, 5000) : null;
  check("lote que vale mais que o teto do mercado (mínimo > máximo) não pode ser listado: why = none", !!rico && !!impossivel && !impossivel.ok && impossivel.why === "none", rico ?? "sem item caro");
}

console.log("\n== Mensagens (as mesmas no servidor e no formulário) ==");
{
  const msg = (r: UnitPriceCheck, cur: MarketCurrency = "iron") => (r.ok ? "" : unitPriceMessage(r, cur));
  const mn = minUnitPrice(MAT, 24);
  check("mínimo: cita 'mínimo por unidade' e o valor", /mínimo por unidade/i.test(msg(checkUnitPrice(MAT, 24, mn - 1))) && msg(checkUnitPrice(MAT, 24, mn - 1)).includes(String(mn)));
  check("máximo: cita 'máximo por unidade' e o teto do lote", /máximo por unidade/i.test(msg(checkUnitPrice(MAT, 24, maxUnitPrice(24) + 1))) && /99\.999\.999/.test(msg(checkUnitPrice(MAT, 24, maxUnitPrice(24) + 1))));
  check("inválido: pede o preço por unidade com a faixa", /preço por unidade/i.test(msg(checkUnitPrice(MAT, 24, 1.5))) && /Tostões/.test(msg(checkUnitPrice(MAT, 24, 1.5))));
  check("a moeda aparece pelo nome (Óbolos)", /Óbolos/.test(msg(checkUnitPrice(MAT, 24, 1.5, "obols"), "obols")));
}

console.log("\n== Preço sugerido ao abrir o formulário ==");
{
  check("Tostões: o valor médio do item por unidade (nunca abaixo do mínimo)", suggestedUnitPrice(ARMADURA, 1) === Math.max(minUnitPrice(ARMADURA, 1), itemValue(ARMADURA)) && suggestedUnitPrice(MAT, 24) === Math.max(minUnitPrice(MAT, 24), itemValue(MAT)));
  check("Óbolos: o mínimo aceito (não existe valor médio em Óbolos)", suggestedUnitPrice(ARMADURA, 1, "obols") === minUnitPrice(ARMADURA, 1, "obols"));
  check("o sugerido sempre passa na validação", CURS.every((cur) => [POCAO, MAT, ARMADURA].every((id) => [1, 5, 24, 999].every((q) => checkUnitPrice(id, q, suggestedUnitPrice(id, q, cur), cur).ok))));
}

console.log("\n== Barra deslizante: faixa em torno da referência ==");
{
  // deterministico
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const mercado = priceSliderPlan(MAT, 24, "iron", 41);
  check("com listagens: a referência é o menor preço por unidade à venda (market)", mercado.ref === 41 && mercado.refKind === "market");
  check("a faixa vai de metade ao dobro da referência (respeitando o mínimo) e contém a referência", mercado.min <= 41 && mercado.max >= 41 && mercado.min >= minUnitPrice(MAT, 24) && mercado.min >= 20 && mercado.max <= 82, `${mercado.min}..${mercado.max} passo ${mercado.step}`);
  const base = priceSliderPlan(ARMADURA, 1, "iron", null);
  check("sem listagens em Tostões: a referência é o valor-base do item (base)", base.refKind === "base" && base.ref === Math.max(1, itemValue(ARMADURA)), JSON.stringify(base));
  const ob = priceSliderPlan(ARMADURA, 1, "obols", null);
  check("sem listagens em Óbolos: sem referência (none) e a faixa vai do mínimo a 20x o mínimo", ob.refKind === "none" && ob.ref === null && ob.min === minUnitPrice(ARMADURA, 1, "obols") && ob.max <= ob.min * 20 && ob.max > ob.min, JSON.stringify(ob));
  const obMercado = priceSliderPlan(ARMADURA, 1, "obols", 400);
  check("com listagens em Óbolos: referência do mercado", obMercado.refKind === "market" && obMercado.ref === 400 && obMercado.min <= 400 && obMercado.max >= 400);
  const longe = priceSliderPlan(MAT, 999, "iron", 5_000_000); // referência acima do máximo possível para 999 unidades
  check("referência fora dos limites: a faixa gruda na ponta permitida, sem inverter", longe.min <= longe.max && longe.max <= maxUnitPrice(999) && longe.min >= minUnitPrice(MAT, 999), `${longe.min}..${longe.max}`);

  let inv = "";
  const pontos: number[] = [];
  for (let i = 0; i < 3000; i++) {
    const id = [POCAO, MAT, ARMADURA][Math.floor(rnd() * 3)];
    const cur = CURS[Math.floor(rnd() * 2)];
    const q = 1 + Math.floor(rnd() * 999);
    const ch = rnd() < 0.3 ? null : Math.max(1, Math.floor(10 ** (rnd() * 8)));
    const p = priceSliderPlan(id, q, cur, ch);
    const lo = minUnitPrice(id, q, cur), hi = Math.max(lo, maxUnitPrice(q, cur));
    const alinhado = p.step === 1 || (p.min % p.step === 0 && p.max % p.step === 0);
    if (!(p.min <= p.max && p.min >= lo && p.max <= hi && Number.isInteger(p.step) && p.step >= 1 && alinhado)) { inv ||= `${id} x${q} ${cur} ref=${ch}: ${JSON.stringify(p)} lo=${lo} hi=${hi}`; }
    pontos.push((p.max - p.min) / p.step);
  }
  check("3000 casos aleatórios: min <= max, dentro dos limites do mercado, passo inteiro e pontas alinhadas ao passo", inv === "", inv);
  check("a barra tem no máximo ~200 posições em qualquer escala (passo redondo)", Math.max(...pontos) <= PRICE_SLIDER_POSITIONS * 1.6, String(Math.max(...pontos)));
  const passos = new Set<number>();
  for (let i = 0; i < 400; i++) passos.add(priceSliderPlan(MAT, 1 + Math.floor(rnd() * 999), "iron", Math.floor(10 ** (rnd() * 8)) || 1).step);
  const redondo = (n: number) => [1, 2, 5].includes(n / 10 ** Math.floor(Math.log10(n)));
  check("os passos são redondos (1, 2, 5, 10, 20, 50, 100...)", [...passos].every(redondo), [...passos].sort((a, b) => a - b).join(","));
}

console.log("\n== Texto curto da referência ==");
{
  check("com mercado: 'Ref.: 41 Tostões/un · menor preço à venda'", priceRefLabel({ ref: 41, refKind: "market" }, "iron") === "Ref.: 41 Tostões/un · menor preço à venda", priceRefLabel({ ref: 41, refKind: "market" }, "iron"));
  check("valor-base: 'Ref.: 6 Tostões/un · valor-base do item'", priceRefLabel({ ref: 6, refKind: "base" }, "iron") === "Ref.: 6 Tostões/un · valor-base do item");
  check("em Óbolos usa o nome da moeda", priceRefLabel({ ref: 1200, refKind: "market" }, "obols") === `Ref.: 1.200 ${MARKET_CURRENCY_NAME.obols}/un · menor preço à venda`);
  check("sem referência: manda usar o campo", /campo/.test(priceRefLabel({ ref: null, refKind: "none" }, "obols")));
}

if (fails) { console.log(`\n${fails} verificação(ões) falharam`); process.exit(1); }
console.log("\nTodas as verificações passaram.");
