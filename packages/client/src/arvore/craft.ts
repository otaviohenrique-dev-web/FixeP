// Ramo CRAFT E PRODUÇÃO da Árvore do Destino. Mostra o que o jogador já pode criar, o que falta (nível, material, moedas) e onde
// achar cada material. Só lê regras públicas do shared (crafting.ts, refino.ts, engaste.ts, desmontar.ts, durabilidade.ts,
// coleta.ts, economy.ts) e o inventário que o servidor já envia (Evt.Inv); não decide nada: o servidor cobra e cria na Ferreira.
//
// LACUNA DE DADOS: o servidor não guarda "quantos itens o jogador já criou" nem receitas aprendidas; por isso o progresso daqui
// é de PRONTIDÃO (quantas receitas dá para pagar agora), e não de histórico.
import {
  ITEMS, RARITIES, RARITY_NAME, RARIDADES_CRAFT, PECA_NOME, PECAS_SET, SET_KEYS, SET_NOMES, CAPE_FAMILIAS, EQUIP_SLOTS, ZONES, RECURSOS_COLETA, PROFISSOES,
  MAX_REFINO, DESMONTAR_MATS, MAT_FERRO, MAT_COURO, MAT_ESSENCIA, COIN_IRON, COIN_OBOL, GEMAS,
  familiasArma, familiasSecundaria, nomeFamilia, receitaArma, receitaPeca, receitaFerramenta, receitaOficio, receitaSet, idCapa, faltasReceita, nomeIngrediente,
  custoRefino, faltasRefino, espacosDe, duValido, estadoDu, custoReparo, type CharClass, type Receita, type Rarity, type EquipSlot,
} from "@frixep/shared";
import type { ContextoArvore, NoDef, RamoDef, RamoProvedor, EstadoNo, OpcaoNo, InvArvore } from "./modelo";

export const RAMO_CRAFT: RamoDef = { id: "craft", nome: "Craft e Produção", cor: "#e0b04a" };
export const OPCAO_FERREIRA = "abrir:ferreira";

const num = (n: number): string => n.toLocaleString("pt-BR");
const INV_VAZIO: InvArvore = { itens: {}, tostoes: 0, obolos: 0 };
const NOME_SLOT: Record<string, string> = { weapon: "Arma", offhand: "Mão secundária", helmet: "Elmo", armor: "Peitoral", boots: "Botas", cape: "Capa" };

// ------------------------------------------------------------------ onde obter (tabelas do shared)
const MOBS: Record<string, string> = { skeleton: "Esqueletos", wolf: "Lobos", wraith: "Espectros" };

/** Onde se consegue um ingrediente ou moeda: nós de coleta, drops das zonas e desmontagem. Puro. */
export function ondeObter(id: string): string[] {
  if (id === COIN_IRON.id) return ["Bolsas de inimigos e venda de itens ao Garrick (comerciante)."];
  const zonas = Object.values(ZONES);
  if (id === COIN_OBOL.id) return zonas.filter((z) => z.boss).map((z) => `${z.boss!.name} e inimigos de ${z.name} (raro).`);
  const out: string[] = [];
  for (const r of Object.values(RECURSOS_COLETA)) {
    if (r.itemDropId !== id) continue;
    out.push(r.maoLivre ? `Coleta à mão: ${r.nome} (${PROFISSOES[r.profissao].nome}).` : `Coleta de grau ${r.tier}: ${r.nome} (${PROFISSOES[r.profissao].nome}).`);
  }
  const drops = zonas.map((z) => ({ z, w: (z.drops?.materials as Record<string, number> | undefined)?.[id] ?? 0 })).filter((d) => d.w > 0).sort((a, b) => b.w - a.w);
  for (const { z } of drops) out.push(`${MOBS[z.enemies[0]?.kind ?? ""] ?? "Inimigos"} em ${z.name}.`);
  if (id === MAT_FERRO || id === MAT_COURO || id === MAT_ESSENCIA) out.push("Desmontar equipamento na Ferreira.");
  return out;
}

// ------------------------------------------------------------------ situação de uma receita
export interface Situacao { ok: boolean; faltas: string[] }

/** Confere uma receita contra o nível e a mochila do jogador (reaproveita faltasReceita do shared). */
export function situacaoReceita(r: Receita, nivel: number, inv: InvArvore): Situacao {
  const faltas: string[] = [];
  if (nivel < r.minLevel) faltas.push(`nível ${r.minLevel} (você: ${nivel})`);
  for (const f of faltasReceita(r, (id) => inv.itens[id] ?? 0, inv.tostoes, inv.obolos)) faltas.push(`${num(f.precisa - f.tem)} ${nomeIngrediente(f.id)}`);
  return { ok: faltas.length === 0, faltas };
}

const somar = (rs: Receita[]): Receita => {
  const mats: Record<string, number> = {};
  for (const r of rs) for (const [k, v] of Object.entries(r.mats)) mats[k] = (mats[k] ?? 0) + v;
  return { item: "", raridade: rs[0]?.raridade ?? "common", minLevel: Math.max(0, ...rs.map((r) => r.minLevel)), mats, tostoes: rs.reduce((s, r) => s + r.tostoes, 0), obolos: rs.reduce((s, r) => s + r.obolos, 0) };
};

/** "Ferro Bruto 3 · Couro Curtido 2 · 40 Tostões" */
export function custoTexto(r: { mats: Record<string, number>; tostoes: number; obolos?: number }): string {
  const p = Object.entries(r.mats).map(([id, q]) => `${nomeIngrediente(id)} ${num(q)}`);
  if (r.tostoes) p.push(`${num(r.tostoes)} Tostões`);
  if (r.obolos) p.push(`${num(r.obolos)} Óbolos`);
  return p.join(" · ");
}

interface Linha { rotulo: string; r: Receita | null }

/** Nó de uma família de receitas: o "nível" é quantas receitas dá para pagar agora (rank n/total). */
function noReceitas(base: Pick<NoDef, "id" | "pai" | "nome" | "icone" | "subtitulo" | "descricao">, linhas: Linha[], ctx: ContextoArvore, extra: string[] = []): NoDef {
  const inv = ctx.inv ?? INV_VAZIO;
  const validas = linhas.filter((l): l is Linha & { r: Receita } => !!l.r);
  const sit = validas.map((l) => ({ l, s: situacaoReceita(l.r, ctx.nivel, inv) }));
  const prontas = sit.filter((x) => x.s.ok).length;
  const nivelOk = validas.some((l) => ctx.nivel >= l.r.minLevel);
  const estado: EstadoNo = prontas === validas.length && validas.length ? "completo" : prontas > 0 ? "progresso" : nivelOk ? "disponivel" : "bloqueado";
  const faltaN = sit.find((x) => !x.s.ok);
  return {
    ...base, ramo: "craft", estado, nivel: prontas, max: validas.length, rank: true, xpNivel: prontas, xpProx: prontas >= validas.length ? 0 : validas.length,
    acao: prontas > 0 ? `Você já pode criar ${prontas} ${prontas === 1 ? "versão" : "versões"}` : undefined,
    requisitos: prontas >= validas.length ? ["Você já pode pagar todas as receitas."] : [
      faltaN ? `Próxima: ${faltaN.l.rotulo} · falta ${faltaN.s.faltas.join(", ")}.` : "",
      "Leve os materiais e as moedas até a Ferreira (Brasa), em Brasalume.",
    ].filter(Boolean),
    recompensas: [],
    desbloqueios: [],
    linhas: [...sit.map(({ l, s }) => (s.ok ? `✓ ${l.rotulo}: pronto (${custoTexto(l.r!)})` : `✗ ${l.rotulo}: falta ${s.faltas.join(", ")}`)), ...extra],
    ...opcoesFerreira(ctx),
  };
}

/** Atalho para abrir a Ferreira: só habilita perto da Brasa (o servidor confere a distância de novo ao atender). */
export function opcoesFerreira(ctx: ContextoArvore): { opcoes: OpcaoNo[]; opcoesTitulo: string } {
  return {
    opcoesTitulo: "Ferreira",
    opcoes: [{ id: OPCAO_FERREIRA, rotulo: "Abrir a Ferreira (Brasa)", ativa: false, desativada: !ctx.pertoFerreira, motivo: ctx.pertoFerreira ? undefined : "Vá até a Brasa, na praça de Brasalume." }],
  };
}

const nomeRar = (r: Rarity) => RARITY_NAME[r] ?? r;
const folha = (id: string, pai: string, nome: string, icone: string, subtitulo: string, descricao = ""): Pick<NoDef, "id" | "pai" | "nome" | "icone" | "subtitulo" | "descricao"> => ({ id, pai, nome, icone, subtitulo, descricao });
const grupo = (id: string, nome: string, icone: string, descricao: string): NoDef => ({
  id, ramo: "craft", pai: "craft", nome, icone, grupo: true, estado: "disponivel", descricao, requisitos: [], recompensas: [], desbloqueios: [], linhas: [],
});

// ------------------------------------------------------------------ construção
export function construirCraft(ctx: ContextoArvore): NoDef[] {
  const cls = ctx.cls as CharClass;
  const inv = ctx.inv ?? INV_VAZIO;
  const nos: NoDef[] = [];
  const raridades = RARIDADES_CRAFT as readonly Rarity[];
  const rot = (r: Rarity) => nomeRar(r);

  // raiz
  nos.push({
    id: "craft", ramo: "craft", pai: null, nome: "Craft e Produção", icone: "martelo", grupo: true, estado: "disponivel",
    subtitulo: "Ferreira · refino · engaste · desmontar",
    descricao: "Tudo que se faz na Ferreira (Brasa, em Brasalume): criar equipamento, melhorar o que você já tem e transformar sobras em material. Aqui você vê o que já pode pagar e o que falta.",
    requisitos: [], recompensas: [], desbloqueios: [],
    linhas: [
      `Moedas: ${num(inv.tostoes)} Tostões · ${num(inv.obolos)} Óbolos de Sangue`,
      `Materiais de craft: ${[MAT_FERRO, MAT_COURO, MAT_ESSENCIA].map((id) => `${nomeIngrediente(id)} ${num(inv.itens[id] ?? 0)}`).join(" · ")}`,
      "Épico, lendário e mítico não caem de inimigos: só saem de craft.",
    ],
    ...opcoesFerreira(ctx),
  });

  // armas
  nos.push(grupo("craft:armas", "Armas", "arma", "Uma receita padrão para toda arma da classe, em cada raridade: ingredientes, Tostões e, do épico em diante, Óbolos de Sangue."));
  for (const fam of familiasArma(cls)) {
    nos.push(noReceitas(folha(`craft:arma:${fam}`, "craft:armas", nomeFamilia(fam), "arma", "Arma da sua classe"), raridades.map((r) => ({ rotulo: rot(r), r: receitaArma(fam, r) })), ctx));
  }

  // peças de set e capas
  nos.push(grupo("craft:pecas", "Peças de set", "peitoral", "Cada conjunto tem elmo, peitoral e botas. A receita de um conjunto na raridade escolhida é a soma das 3 peças."));
  SET_KEYS.forEach((key, i) => {
    const nome = SET_NOMES[cls]?.[i]?.nome ?? key;
    nos.push(noReceitas(folha(`craft:set:${key}`, "craft:pecas", `Conjunto ${nome}`, "peitoral", `${PECAS_SET.map((p) => PECA_NOME[p]).join(" + ")}`), raridades.map((r) => ({ rotulo: `3 peças · ${rot(r)}`, r: (() => { const l = receitaSet(cls, r, key); return l.length ? somar(l) : null; })() })), ctx, ["Peça solta: a receita de uma peça é um terço do conjunto."]));
  });
  nos.push(noReceitas(folha("craft:capas", "craft:pecas", "Capas", "escudo", "Servem a todas as classes"), CAPE_FAMILIAS.flatMap((f) => raridades.map((r) => ({ rotulo: `${ITEMS[idCapa(f, r)]?.name ?? f}`, r: receitaPeca("capa", r, cls, f) }))), ctx));

  // secundárias
  nos.push(grupo("craft:secundarias", "Secundárias", "escudo", "Escudos, adagas, aljavas, tomos e orbes: uma receita padrão para todos."));
  for (const fam of familiasSecundaria(cls)) {
    nos.push(noReceitas(folha(`craft:sec:${fam}`, "craft:secundarias", nomeFamilia(fam), "escudo", "Mão secundária"), raridades.map((r) => ({ rotulo: rot(r), r: receitaPeca("secundaria", r, cls, fam) })), ctx));
  }

  // coleta
  nos.push(grupo("craft:coleta", "Ferramentas e ofício", "ofic", "Ferramentas de coleta (graus 1 a 3) e o conjunto comum feito só com materiais coletados."));
  for (const grau of [1, 2, 3] as const) {
    const lins = Object.values(PROFISSOES).map((p) => { const id = `ferr_${p.ferramenta}_t${grau}`; return { rotulo: ITEMS[id]?.name ?? id, r: receitaFerramenta(id) }; });
    nos.push(noReceitas(folha(`craft:ferr:g${grau}`, "craft:coleta", `Ferramentas grau ${grau}`, "martelo", grau === 1 ? "Materiais de mãos vazias" : grau === 2 ? "Materiais Profanos" : "Materiais Amaldiçoados"), lins, ctx));
  }
  nos.push(noReceitas(folha("craft:oficio", "craft:coleta", "Conjunto de coleta", "peitoral", "3 peças comuns, sem forja"), PECAS_SET.map((p) => ({ rotulo: PECA_NOME[p], r: receitaOficio(p, cls) })), ctx));

  // melhorar: refino, engaste, conserto, desmontar
  nos.push(grupo("craft:melhorar", "Melhorar", "martelo", "O que dá para fazer com o equipamento que você já tem."));
  const vestidos = EQUIP_SLOTS.filter((s) => ctx.equip && (ctx.equip as Record<string, string | null | undefined>)[s]) as EquipSlot[];
  const idEq = (s: EquipSlot) => (ctx.equip as Record<string, string | null | undefined>)[s] ?? "";
  const lRef: string[] = [], lEng: string[] = [], lCon: string[] = [];
  let maiorRf = 0, gemasUsadas = 0, espacosTotal = 0, prontosRef = 0, precisaConserto = 0;
  for (const s of vestidos) {
    const def = ITEMS[idEq(s)]; if (!def) continue;
    const rf = inv.equipRf?.[s] ?? 0, gm = inv.equipGm?.[s] ?? [], du = duValido(inv.equipDu?.[s]);
    maiorRf = Math.max(maiorRf, rf);
    const c = custoRefino(rf, def.kind, def.rarity);
    if (c) {
      const f = faltasRefino(c, (id) => inv.itens[id] ?? 0, inv.tostoes);
      if (!f.length) prontosRef++;
      lRef.push(`${NOME_SLOT[s] ?? s} (${def.name}): +${rf} de +${MAX_REFINO} · próximo passo: ${custoTexto(c)}${f.length ? ` · falta ${f.map((x) => `${num(x.precisa - x.tem)} ${nomeIngrediente(x.id)}`).join(", ")}` : " · pronto"}`);
    } else lRef.push(`${NOME_SLOT[s] ?? s} (${def.name}): refino no máximo (+${rf}).`);
    const esp = espacosDe(def.kind, def.rarity);
    if (esp) { espacosTotal += esp; gemasUsadas += gm.length; lEng.push(`${NOME_SLOT[s] ?? s} (${def.name}): ${gm.length} de ${esp} espaços usados.`); }
    const rep = custoReparo(du, def.kind, def.rarity), est = estadoDu(du);
    if (rep) { precisaConserto++; lCon.push(`${NOME_SLOT[s] ?? s}: ${du}% de durabilidade${est !== "ok" ? ` (${est === "amarelo" ? "gasta" : "crítica"})` : ""} · conserto ${num(rep)} Tostões.`); }
  }
  const passos = Array.from({ length: MAX_REFINO }, (_, i) => `+${i + 1}`).join(" · ");
  nos.push({
    ...folha("craft:refino", "craft:melhorar", "Refino", "martelo", `Níveis ${passos}`, "Sobe o nível de refino (+1 a +5) de qualquer equipamento. Nunca quebra o item: não há sorteio. Cada passo custa mais que o anterior."),
    ramo: "craft", estado: vestidos.length ? (maiorRf >= MAX_REFINO ? "completo" : maiorRf > 0 ? "progresso" : "disponivel") : "bloqueado", nivel: maiorRf, max: MAX_REFINO, rank: true, xpNivel: maiorRf, xpProx: maiorRf >= MAX_REFINO ? 0 : MAX_REFINO,
    acao: prontosRef > 0 ? `${prontosRef} peça${prontosRef === 1 ? "" : "s"} pronta${prontosRef === 1 ? "" : "s"} para refinar` : undefined,
    requisitos: vestidos.length ? ["Ferro Bruto (e Essência Arcana do épico em diante) + Tostões, por passo."] : ["Vista um equipamento para ver o custo de cada passo."],
    recompensas: [], desbloqueios: [], linhas: lRef.length ? lRef : ["Nada equipado."], ...opcoesFerreira(ctx),
  });
  nos.push({
    ...folha("craft:engaste", "craft:melhorar", "Engaste", "estrela", `${gemasUsadas} de ${espacosTotal} espaços usados`, "Encaixa gemas em espaços do equipamento: a Gema de Força soma dano (armas) e a Gema de Vida soma vida (defesa). Custa Óbolos de Sangue; ao remover, a gema se perde."),
    ramo: "craft", estado: espacosTotal === 0 ? "bloqueado" : gemasUsadas >= espacosTotal ? "completo" : gemasUsadas > 0 ? "progresso" : "disponivel", nivel: gemasUsadas, max: Math.max(1, espacosTotal), rank: true, xpNivel: gemasUsadas, xpProx: gemasUsadas >= espacosTotal ? 0 : espacosTotal,
    requisitos: espacosTotal === 0 ? ["Equipamento comum não tem espaço. Do incomum em diante há 1 espaço ou mais."] : [`Cada gema custa ${GEMAS[0].obolos} Óbolo de Sangue (você: ${num(inv.obolos)}).`],
    recompensas: [], desbloqueios: GEMAS.map((g) => `${g.nome}: +${g.valor}${g.stat === "dmgPct" ? "% de dano" : " de vida"}`), linhas: lEng.length ? lEng : ["Nada equipado com espaço de gema."], ...opcoesFerreira(ctx),
  });
  nos.push({
    ...folha("craft:conserto", "craft:melhorar", "Conserto", "escudo", precisaConserto ? `${precisaConserto} peça${precisaConserto === 1 ? "" : "s"} gasta${precisaConserto === 1 ? "" : "s"}` : "Tudo em dia", "Cair para inimigos gasta durabilidade do que você veste; a peça que chega a 0% se perde. Só a Ferreira conserta."),
    ramo: "craft", estado: precisaConserto ? "progresso" : "disponivel",
    acao: vestidos.some((s) => estadoDu(inv.equipDu?.[s]) !== "ok") ? "Há peça com durabilidade baixa" : undefined,
    requisitos: [], recompensas: [], desbloqueios: [], linhas: lCon.length ? lCon : ["Nenhuma peça danificada."], ...opcoesFerreira(ctx),
  });
  nos.push({
    ...folha("craft:desmontar", "craft:melhorar", "Desmontar", "ofic", "Equipamento vira material", "Transforma um equipamento da mochila em materiais. Quanto mais raro, mais material, mas sempre menos do que custou criar: não dá para lucrar em círculo. Raro ou melhor pede confirmação."),
    ramo: "craft", estado: "disponivel", requisitos: [], recompensas: [], desbloqueios: [],
    linhas: [...RARITIES.map((r, i) => { const d = DESMONTAR_MATS[i]; return `${nomeRar(r)}: Ferro ${d.ferro}${d.couro ? ` · Couro ${d.couro}` : ""}${d.essencia ? ` · Essência ${d.essencia}` : ""}`; }), "Item refinado devolve +1 Ferro a cada 2 níveis de refino."],
    ...opcoesFerreira(ctx),
  });

  // materiais
  nos.push(grupo("craft:materiais", "Materiais e moedas", "ofic", "O que a Ferreira cobra e onde conseguir cada coisa."));
  for (const id of [MAT_FERRO, MAT_COURO, MAT_ESSENCIA, COIN_IRON.id, COIN_OBOL.id]) {
    const tem = id === COIN_IRON.id ? inv.tostoes : id === COIN_OBOL.id ? inv.obolos : inv.itens[id] ?? 0;
    const onde = ondeObter(id);
    nos.push({
      ...folha(`craft:mat:${id}`, "craft:materiais", nomeIngrediente(id), "ofic", `Você tem ${num(tem)}`, ITEMS[id]?.desc ?? ""),
      ramo: "craft", estado: tem > 0 ? "progresso" : "disponivel", requisitos: onde.length ? [] : ["Sem fonte registrada."], recompensas: [], desbloqueios: [], linhas: onde.length ? ["Onde conseguir:", ...onde] : [],
    });
  }
  return nos;
}

export const PROVEDOR_CRAFT: RamoProvedor = { ramo: RAMO_CRAFT, construir: construirCraft };
