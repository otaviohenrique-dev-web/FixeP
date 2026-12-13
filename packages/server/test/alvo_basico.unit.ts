// Teste unitário da máquina de estados do ataque básico com alvo (shared/src/alvo_basico.ts).
// Uso: npx tsx test/alvo_basico.unit.ts  (a partir de packages/server)
import { passoAtaqueBasico, podeAtacarBasico, escolherFocoAuto, FOCO_AUTO_RAIO, ALVO_ALCANCE, ATAQUE_ALVO_FOLGA, type EntradaBasico } from "@frixep/shared";

let falhas = 0;
const check = (nome: string, ok: boolean) => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}`); };
const base: EntradaBasico = { estado: "perseguindo", alvoExiste: true, distancia: 10, alcanceGolpe: 3.25, alcanceSelecao: ALVO_ALCANCE, recargaPronta: true, moveuAMao: false };
const passo = (o: Partial<EntradaBasico>) => passoAtaqueBasico({ ...base, ...o });

check("sem alvo: Espaço não faz nada", !podeAtacarBasico("sem_alvo", false) && !podeAtacarBasico("sem_alvo", true));
check("alvo selecionado e existente: Espaço vale", podeAtacarBasico("selecionado", true) && podeAtacarBasico("perseguindo", true));
check("alvo que não existe mais: Espaço não vale", !podeAtacarBasico("selecionado", false));
check("sem alvo o passo é 'nada'", passo({ estado: "sem_alvo" }) === "nada");
check("perseguindo longe: anda até o alcance do golpe", passo({}) === "andar");
check("perseguindo no alcance com recarga pronta: bate", passo({ distancia: 3 }) === "bater");
check("perseguindo no alcance sem recarga: espera (loop respeita a arma)", passo({ distancia: 3, recargaPronta: false }) === "esperar_recarga");
check("o loop continua batendo enquanto o estado seguir perseguindo", passo({ distancia: 3 }) === "bater" && passo({ distancia: 3 }) === "bater");
check("mover à mão para a perseguição (e o estado seguinte mantém a seleção)", passo({ moveuAMao: true }) === "parar_perseguicao" && passo({ estado: "selecionado", distancia: 3 }) === "nada");
check("só selecionado: não anda nem bate sozinho", passo({ estado: "selecionado" }) === "nada" && passo({ estado: "selecionado", distancia: 2 }) === "nada");
check("alvo morto / outra zona: a seleção cai", passo({ alvoExiste: false }) === "soltar_alvo" && passo({ estado: "selecionado", alvoExiste: false }) === "soltar_alvo");
check("passou do alcance de seleção: a seleção cai", passo({ distancia: ALVO_ALCANCE + 0.1 }) === "soltar_alvo" && passo({ estado: "selecionado", distancia: ALVO_ALCANCE + 1 }) === "soltar_alvo");
check("alcance de seleção bem maior que o golpe corpo a corpo", ALVO_ALCANCE > 3.25 * 3 && ATAQUE_ALVO_FOLGA > 0);
const eu = { x: 0, y: 0 };
const foco = (c: { key: string; x: number; y: number }[], atual = "", golpe = 3) => escolherFocoAuto(eu, c, atual, golpe, ALVO_ALCANCE);
check("foco auto: escolhe o inimigo mais próximo dentro do raio", foco([{ key: "e:a", x: 5, y: 0 }, { key: "e:b", x: 2, y: 0 }]) === "e:b");
check("foco auto: ninguém perto não escolhe nada", foco([{ key: "e:a", x: FOCO_AUTO_RAIO + 3, y: 0 }]) === "");
check("foco auto: não rouba um alvo válido já escolhido", foco([{ key: "e:a", x: 10, y: 0 }, { key: "e:b", x: 1, y: 0 }], "e:a") === "e:a");
check("foco auto: alvo morto/fora do alcance passa para o próximo", foco([{ key: "e:b", x: 1, y: 0 }], "e:a") === "e:b" && foco([{ key: "e:a", x: ALVO_ALCANCE + 1, y: 0 }, { key: "e:b", x: 1, y: 0 }], "e:a") === "e:b");
check("foco auto: alcance do golpe maior que o raio vale", foco([{ key: "e:a", x: 8, y: 0 }], "", 9) === "e:a");
if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log("\nTodos passaram");
