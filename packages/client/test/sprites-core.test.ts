// Testes da lógica pura do carregador de sprites. Uso (em packages/client): npm run test:sprites
import { dirFromScreen, gridAngleToDir, pickDirection, animFallbacks, parseTag, validateAtlasJson, totalDuration, DIRS, type Dir,
  Z_POR_DIRECAO, SLOTS, zDaCamada, ordenarCamadas, depthDaCamada, slotsVisiveis, pickCamada, parseFrameName, frameName, resolverQuadroCamada,
  tintDaRaridade, brilhaPulso, brilhaAditivo, misturarBranco, maisProximos, grupoDaAnim, diagonalDe, type Slot } from "../src/sprites-core";
import { RARITY_HEX } from "@frixep/shared";

const results: boolean[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`);
};
const deg = (d: number) => (d * Math.PI) / 180;

console.log("\n== Direção na tela a partir do ângulo da grade ==");
// tabela do guia: +x da grade = SE, +y = SW, -x = NW, -y = NE; E da tela = grade (+x,-y)
check("grade +x (0°) vira SE", gridAngleToDir(0) === "se");
check("grade +y (90°) vira SW", gridAngleToDir(deg(90)) === "sw");
check("grade -x (180°) vira NW", gridAngleToDir(deg(180)) === "nw");
check("grade -y (270°) vira NE", gridAngleToDir(deg(270)) === "ne");
check("grade -45° vira E (direita pura na tela)", gridAngleToDir(deg(-45)) === "e");
check("grade 45° vira S (baixo puro na tela)", gridAngleToDir(deg(45)) === "s");
check("grade 135° vira W", gridAngleToDir(deg(135)) === "w");
check("grade 225° vira N", gridAngleToDir(deg(225)) === "n");
check("ângulos negativos e acima de 360° funcionam", gridAngleToDir(deg(-360)) === "se" && gridAngleToDir(deg(720)) === "se");
check("vetores da tela: direita, baixo, esquerda, cima", dirFromScreen(1, 0) === "e" && dirFromScreen(0, 1) === "s" && dirFromScreen(-1, 0) === "w" && dirFromScreen(0, -1) === "n");
check("todas as 8 direções são alcançáveis", new Set(Array.from({ length: 360 }, (_, i) => gridAngleToDir(deg(i)))).size === 8);

console.log("\n== Espelhamento (Fase A: só SE e NE desenhados) ==");
const faseA = (d: Dir) => d === "se" || d === "ne";
const pick = (d: Dir) => pickDirection(d, faseA);
check("SE usa o desenho de SE, sem espelho", JSON.stringify(pick("se")) === JSON.stringify({ dir: "se", flip: false }));
check("SW usa SE espelhado", JSON.stringify(pick("sw")) === JSON.stringify({ dir: "se", flip: true }));
check("NE usa o desenho de NE, sem espelho", JSON.stringify(pick("ne")) === JSON.stringify({ dir: "ne", flip: false }));
check("NW usa NE espelhado", JSON.stringify(pick("nw")) === JSON.stringify({ dir: "ne", flip: true }));
check("E usa a diagonal mais próxima (SE)", pick("e")?.dir === "se" && pick("e")?.flip === false);
check("S usa SE", pick("s")?.dir === "se");
check("W usa SE espelhado", pick("w")?.dir === "se" && pick("w")?.flip === true);
check("N usa NE", pick("n")?.dir === "ne");
check("toda direção encontra um desenho na Fase A", DIRS.every((d) => pick(d) !== null));
const faseB = (d: Dir) => ["s", "se", "e", "ne", "n"].includes(d);
check("Fase B: SW espelha SE e W espelha E", pickDirection("sw", faseB)?.flip === true && pickDirection("sw", faseB)?.dir === "se" && pickDirection("w", faseB)?.dir === "e" && pickDirection("w", faseB)?.flip === true);
check("Fase B: S, E e N usam desenho próprio, sem espelho", ["s", "e", "n"].every((d) => { const r = pickDirection(d as Dir, faseB); return r?.dir === d && !r.flip; }));
check("atlas sem nenhuma direção devolve nulo", pickDirection("se", () => false) === null);
check("atlas só com SW (sem SE): SE usa SW espelhado", JSON.stringify(pickDirection("se", (d) => d === "sw")) === JSON.stringify({ dir: "sw", flip: true }));

console.log("\n== Tags e animações ==");
check("walk_se vira animação walk, direção se", JSON.stringify(parseTag("walk_se")) === JSON.stringify({ anim: "walk", dir: "se" }));
check("maiúsculas são aceitas (Attack_NE)", JSON.stringify(parseTag("Attack_NE")) === JSON.stringify({ anim: "attack", dir: "ne" }));
check("tag sem direção é ignorada", parseTag("walk") === null && parseTag("walk_") === null && parseTag("_se") === null);
check("direção inexistente é ignorada", parseTag("walk_norte") === null);
check("nome com caracteres estranhos é ignorado", parseTag("wa lk_se") === null && parseTag("../x_se") === null);
check("skill sem desenho cai em attack", animFallbacks("skill")[1] === "attack");
check("windup sem desenho cai em idle", animFallbacks("windup")[1] === "idle");

console.log("\n== Validação do JSON do Aseprite ==");
const frame = (n: number, ms = 100, w = 64, h = 64) => ({ filename: `warrior ${n}.aseprite`, frame: { x: n * 64, y: 0, w: 64, h: 64 }, sourceSize: { w, h }, duration: ms });
const good = { frames: [0, 1, 2, 3, 4, 5].map((n) => frame(n, 100)), meta: { size: { w: 384, h: 64 }, frameTags: [{ name: "idle_se", from: 0, to: 3, direction: "forward" }, { name: "walk_se", from: 4, to: 5, direction: "forward" }] } };
const g = validateAtlasJson(good);
check("atlas correto é aceito", g.ok && g.tags.length === 2 && g.frames.length === 6);
check("duração total de 4 quadros de 100 ms = 400", g.ok && totalDuration(g.frames.slice(0, 4)) === 400);
check("JSON em formato de hash (sem lista) é recusado com dica", !validateAtlasJson({ frames: {}, meta: { frameTags: [] } }).ok);
check("sem tags é recusado e pede --list-tags", (() => { const r = validateAtlasJson({ frames: good.frames, meta: { frameTags: [] } }); return !r.ok && r.reason.includes("--list-tags"); })());
check("quadro cortado (trim) é recusado", (() => { const r = validateAtlasJson({ frames: [frame(0, 100, 40, 50)], meta: { frameTags: [{ name: "idle_se", from: 0, to: 0 }] } }); return !r.ok && r.reason.includes("trim"); })());
check("tag apontando para fora é recusada", !validateAtlasJson({ frames: good.frames, meta: { frameTags: [{ name: "idle_se", from: 0, to: 99 }] } }).ok);
check("só tags inválidas é recusado", !validateAtlasJson({ frames: good.frames, meta: { frameTags: [{ name: "lixo", from: 0, to: 1 }] } }).ok);
check("duração ausente vira 100 ms", (() => { const r = validateAtlasJson({ frames: [{ filename: "a", sourceSize: { w: 64, h: 64 } }], meta: { frameTags: [{ name: "idle_se", from: 0, to: 0 }] } }); return r.ok && r.frames[0].duration === 100; })());
check("atlas de 64x64 informa o quadro 64 (arte antiga continua valendo)", g.ok && g.quadro === 64);
check("atlas de 128x128 é aceito e informa o quadro 128 (padrão novo, desenhado em escala 0,5)", (() => { const r = validateAtlasJson({ frames: [0, 1].map((n) => frame(n, 100, 128, 128)), meta: { frameTags: [{ name: "idle_se", from: 0, to: 1 }] } }); return r.ok && r.quadro === 128; })());
check("atlas misturando 64 e 128 é recusado", (() => { const r = validateAtlasJson({ frames: [frame(0, 100, 128, 128), frame(1, 100, 64, 64)], meta: { frameTags: [{ name: "idle_se", from: 0, to: 1 }] } }); return !r.ok && r.reason.includes("tamanho só"); })());
check("quadro fora do padrão (96x96 ou 128x64) é recusado", [[96, 96], [128, 64]].every(([w, h]) => !validateAtlasJson({ frames: [frame(0, 100, w, h)], meta: { frameTags: [{ name: "idle_se", from: 0, to: 0 }] } }).ok));
check("entradas absurdas não quebram (null, texto, número, lista)", [null, undefined, "x", 5, [], {}].every((v) => !validateAtlasJson(v).ok));

console.log("\n== Camadas: z-order por direção ==");
const todas: Slot[] = [...SLOTS];
const nomes = (d: Dir) => ordenarCamadas(todas.map((slot) => ({ slot })), d).map((c) => c.slot).join(",");
check("de frente (SE/SW): capa, corpo, roupa, botas, armadura, cabelo, elmo, mao2, arma", nomes("se") === "capa,corpo,roupa,botas,armadura,cabelo,elmo,mao2,arma" && nomes("sw") === nomes("se"));
check("de costas (NE/NW): a capa sobe para depois da armadura", nomes("ne") === "corpo,roupa,botas,armadura,capa,cabelo,elmo,mao2,arma" && nomes("nw") === nomes("ne"));
check("só a capa muda de lugar entre frente e costas (relativo ao corpo)", zDaCamada("capa", "se") < zDaCamada("corpo", "se") && zDaCamada("capa", "ne") > zDaCamada("armadura", "ne"));
check("acento fica logo acima da própria peça e abaixo da seguinte", zDaCamada("armadura", "se", true) > zDaCamada("armadura", "se") && zDaCamada("armadura", "se", true) < zDaCamada("cabelo", "se"));
check("direções não diagonais usam a diagonal do mesmo lado", diagonalDe("e") === "se" && diagonalDe("s") === "se" && diagonalDe("w") === "sw" && diagonalDe("n") === "ne");
check("a tabela tem as 4 diagonais para todos os slots", SLOTS.every((s) => (["se", "sw", "ne", "nw"] as const).every((d) => Number.isFinite(Z_POR_DIRECAO[s][d]))));
check("ordenar é estável com z igual (mesmo slot)", ordenarCamadas([{ slot: "arma" as Slot, n: 1 }, { slot: "arma" as Slot, n: 2 }], "se").map((c) => c.n).join() === "1,2");
check("depth das camadas cola ao depth do ator (diferença < 0,02)", Math.abs(depthDaCamada(500, "arma", "se") - 500) < 0.02 && depthDaCamada(500, "arma", "se") > depthDaCamada(500, "corpo", "se"));

console.log("\n== Camadas: visibilidade dos slots ==");
check("armadura esconde a roupa", !slotsVisiveis(["corpo", "roupa", "armadura"]).has("roupa") && slotsVisiveis(["corpo", "roupa"]).has("roupa"));
check("elmo que cobre esconde o cabelo; elmo aberto não", !slotsVisiveis(["corpo", "cabelo", "elmo"], { elmoCobreCabelo: true }).has("cabelo") && slotsVisiveis(["corpo", "cabelo", "elmo"]).has("cabelo"));
check("arma de duas mãos esconde a mão secundária", !slotsVisiveis(["corpo", "arma", "mao2"], { armaDuasMaos: true }).has("mao2") && slotsVisiveis(["corpo", "arma", "mao2"]).has("mao2"));

console.log("\n== Camadas: espelhamento (assimétricas não espelham) ==");
const so2 = (d: Dir) => d === "se" || d === "ne";
const quatro = (d: Dir) => ["se", "sw", "ne", "nw"].includes(d);
check("simétrica espelha em SW/NW como o corpo", JSON.stringify(pickCamada("sw", so2, true)) === JSON.stringify({ dir: "se", flip: true }) && pickCamada("nw", so2, true)?.flip === true);
check("assimétrica com 4 diagonais usa o desenho próprio, sem flip", ["se", "sw", "ne", "nw"].every((d) => { const r = pickCamada(d as Dir, quatro, false); return r?.dir === d && !r.flip; }));
check("assimétrica sem o desenho de SW/NW NÃO espelha: some (null)", pickCamada("sw", so2, false) === null && pickCamada("nw", so2, false) === null);
check("assimétrica de SE/NE continua desenhando", pickCamada("se", so2, false)?.flip === false && pickCamada("ne", so2, false)?.flip === false);
check("assimétrica em W usa SW próprio, nunca flip", (() => { const r = pickCamada("w", quatro, false); return r?.dir === "sw" && !r.flip; })());
check("simétrica e corpo concordam no flip quando só há SE/NE", (["se", "sw", "ne", "nw", "e", "w", "s", "n"] as Dir[]).every((d) => JSON.stringify(pickCamada(d, so2, true)) === JSON.stringify(pickDirection(d, so2))));

console.log("\n== Camadas: quadros e sincronia ==");
check("parseFrameName lê <anim>_<dir>_<NN>", JSON.stringify(parseFrameName("walk_se_03")) === JSON.stringify({ anim: "walk", dir: "se", idx: 3, largura: 2 }) && parseFrameName("walk_se") === null && parseFrameName("walk_xx_01") === null && parseFrameName("../a_se_01") === null);
check("frameName preenche zeros", frameName("idle", "ne", 7) === "idle_ne_07" && frameName("idle", "ne", 7, 3) === "idle_ne_007");
const cnt = (tab: Record<string, number>) => (a: string, d: Dir) => tab[`${a}_${d}`] ?? 0;
const loco = cnt({ idle_se: 4, idle_ne: 4, walk_se: 6, walk_ne: 6, walk_sw: 6, walk_nw: 6, idle_sw: 4, idle_nw: 4 });
check("mesmo índice e animação do mestre, na direção da camada", resolverQuadroCamada("walk_se_03", "sw", [loco], false)?.frame === "walk_sw_03");
check("simétrica espelhada usa o quadro do SE com flip", (() => { const r = resolverQuadroCamada("walk_se_03", "sw", [cnt({ walk_se: 6, idle_se: 4 })], true); return r?.frame === "walk_se_03" && r.flip; })());
check("sem a animação (attack sem combat) cai em idle e limita o índice", (() => { const r = resolverQuadroCamada("attack_se_04", "se", [loco], false); return r?.anim === "idle" && r.frame === "idle_se_03"; })());
check("attack cai em skill antes de idle", resolverQuadroCamada("attack_se_01", "se", [cnt({ skill_se: 6, idle_se: 4 })], false)?.anim === "skill");
check("camada com menos quadros limita ao último", resolverQuadroCamada("walk_se_05", "se", [cnt({ walk_se: 3 })], false)?.frame === "walk_se_02");
check("prefere o primeiro atlas que tem a animação (combat antes de loco)", resolverQuadroCamada("attack_se_01", "se", [cnt({ attack_se: 5 }), loco], false)?.atlas === 0 && resolverQuadroCamada("walk_se_01", "se", [cnt({ attack_se: 5 }), loco], false)?.atlas === 1);
check("camada sem nada devolve nulo; quadro do mestre inválido também", resolverQuadroCamada("walk_se_01", "se", [cnt({})], false) === null && resolverQuadroCamada("warrior 3", "se", [loco], false) === null);
check("grupos de carga: idle/walk/hit/dodge = loco; attack/skill/death = combat", ["idle", "walk", "hit", "dodge"].every((a) => grupoDaAnim(a) === "loco") && ["attack", "skill", "death"].every((a) => grupoDaAnim(a) === "combat"));

console.log("\n== Camadas: validação com trim ==");
const tr = (n: number, o: Record<string, unknown> = {}) => ({ filename: `idle_se_0${n}`, frame: { x: n * 40, y: 0, w: 30, h: 50 }, rotated: false, trimmed: true, spriteSourceSize: { x: 40, y: 30, w: 30, h: 50 }, sourceSize: { w: 128, h: 128 }, duration: 120, ...o });
const mk = (fr: unknown[], size = { w: 512, h: 64 }) => ({ frames: fr, meta: { size, frameTags: [{ name: "idle_se", from: 0, to: fr.length - 1 }] } });
check("trim sem a opção continua recusado quando o quadro de origem não é padrão", !validateAtlasJson(mk([tr(0, { sourceSize: { w: 30, h: 50 } })])).ok);
check("quadro trimado válido é aceito com permitirTrim", validateAtlasJson(mk([tr(0), tr(1)]), { permitirTrim: true }).ok);
check("trim: recorte que sai do quadro de origem é recusado", !validateAtlasJson(mk([tr(0, { spriteSourceSize: { x: 120, y: 30, w: 30, h: 50 } })]), { permitirTrim: true }).ok);
check("trim: frame que passa do atlas é recusado", !validateAtlasJson(mk([tr(0, { frame: { x: 500, y: 0, w: 30, h: 50 } })]), { permitirTrim: true }).ok);
check("trim: spriteSourceSize com tamanho diferente do frame é recusado", !validateAtlasJson(mk([tr(0, { spriteSourceSize: { x: 0, y: 0, w: 31, h: 50 } })]), { permitirTrim: true }).ok);
check("trim: sem spriteSourceSize num quadro recortado é recusado", !validateAtlasJson(mk([tr(0, { spriteSourceSize: undefined })]), { permitirTrim: true }).ok);
check("trim: números negativos, não inteiros e quadro rotacionado são recusados", [{ frame: { x: -1, y: 0, w: 30, h: 50 } }, { frame: { x: 0, y: 0, w: 30.5, h: 50 } }, { rotated: true }, { frame: { x: 0, y: 0, w: 0, h: 50 } }].every((o) => !validateAtlasJson(mk([tr(0, o)]), { permitirTrim: true }).ok));
check("trim não aceita origem fora do padrão (96x96) nem misturada", !validateAtlasJson(mk([tr(0, { sourceSize: { w: 96, h: 96 } })]), { permitirTrim: true }).ok && !validateAtlasJson(mk([tr(0), tr(1, { sourceSize: { w: 64, h: 64 } })]), { permitirTrim: true }).ok);
check("quadro cheio sem recorte continua aceito com permitirTrim", validateAtlasJson({ frames: [{ filename: "idle_se_00", frame: { x: 0, y: 0, w: 128, h: 128 }, sourceSize: { w: 128, h: 128 }, duration: 100 }], meta: { size: { w: 128, h: 128 }, frameTags: [{ name: "idle_se", from: 0, to: 0 }] } }, { permitirTrim: true }).ok);
check("atlas de camada informa o quadro de origem (128)", (() => { const r = validateAtlasJson(mk([tr(0)]), { permitirTrim: true }); return r.ok && r.quadro === 128; })());

console.log("\n== Raridade: tint e brilho ==");
check("tint vem de RARITY_HEX e raridade desconhecida vira Normal", tintDaRaridade("epic") === RARITY_HEX.epic && tintDaRaridade("legendary") === RARITY_HEX.legendary && tintDaRaridade("xyz") === RARITY_HEX.common && tintDaRaridade(undefined) === RARITY_HEX.common);
check("pulso só de Épico em diante", !["junk", "common", "uncommon", "rare"].some(brilhaPulso) && ["epic", "legendary", "mythic", "ancestral"].every(brilhaPulso));
check("cópia aditiva só de Lendário em diante", !["junk", "common", "rare", "epic"].some(brilhaAditivo) && ["legendary", "mythic", "ancestral"].every(brilhaAditivo));
check("misturarBranco: 0 mantém, 1 vira branco, limites", misturarBranco(0xa855f7, 0) === 0xa855f7 && misturarBranco(0xa855f7, 1) === 0xffffff && misturarBranco(0x000000, 2) === 0xffffff && misturarBranco(0xffffff, -1) === 0xffffff);
check("maisProximos escolhe os N menores e respeita o empate pela ordem", (() => { const s = maisProximos([{ id: "a", dist: 5 }, { id: "b", dist: 1 }, { id: "c", dist: 1 }, { id: "d", dist: 9 }], 2); return s.size === 2 && s.has("b") && s.has("c"); })());
check("maisProximos com 30 atores devolve exatamente 8", maisProximos(Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, dist: (i * 7) % 30 })), 8).size === 8 && maisProximos([], 8).size === 0 && maisProximos([{ id: "x", dist: 1 }], 0).size === 0);

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} verificações passaram`);
process.exit(failed ? 1 : 0);
