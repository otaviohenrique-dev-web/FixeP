// Ramo COMBATE da Árvore do Destino: proficiência de cada arma, mão secundária e peça de set da classe.
// Só organiza dados que o servidor já manda (Evt.Proficiencia → ProfLinha) e as regras públicas do shared
// (proficiencia.ts, slots.ts, sets.ts); não decide nada de jogo.
import {
  ITEMS, WEAPON_TYPES, SUFIXO_RARIDADE, chaveProficiencia, profBonusDaChave, profXpParaProximo, profXpAcumulado, profGrauMinimo, profNivel,
  PROF_MARCOS, PROF_NIVEL_MAX, PROF_BONUS_POR_NIVEL, PROF_PARCELA_IRMAS, ARMA_E, PECA_SLOT, SLOT_TECLA, SLOT_PECA_NOME, opcoesDaPeca, limparEscolhasPeca,
  classAction, setDaPeca, type CharClass, type ChaveProf, type SlotPeca, type XpProficiencia, type ItemDef,
} from "@frixep/shared";
import type { ContextoArvore, NoDef, RamoDef, RamoProvedor, Recompensa, EstadoNo } from "./modelo";

export const RAMO_COMBATE: RamoDef = { id: "combate", nome: "Combate", cor: "#e0643c" };

/** Id da opção de escolha de skill de peça (a tela devolve este id e o main.ts envia Msg.SlotEscolha). */
export const opcaoSlot = (slot: SlotPeca, i: number): string => `slot:${slot}:${i}`;
export const lerOpcaoSlot = (id: string): { slot: SlotPeca; i: number } | null => {
  const m = /^slot:([drf]):([0-2])$/.exec(id);
  return m ? { slot: m[1] as SlotPeca, i: Number(m[2]) } : null;
};

const semSufixo = (nome: string): string => { for (const s of SUFIXO_RARIDADE) if (nome.endsWith(` ${s}`)) return nome.slice(0, -s.length - 1); return nome; };
const pct = (n: number): string => `${(Math.round(n * 100) / 100).toString().replace(".", ",")}%`;

interface Entrada { chave: ChaveProf; item: ItemDef; nome: string; grupo: string }
/** Todas as famílias de item com proficiência da classe, na ordem do catálogo (1º item da família representa). */
function entradasDaClasse(cls: CharClass): Entrada[] {
  const vistos = new Set<string>(), out: Entrada[] = [];
  for (const item of Object.values(ITEMS)) {
    const c = chaveProficiencia(item.id);
    if (!c || c.cls !== cls || vistos.has(c.chave)) continue;
    vistos.add(c.chave);
    let nome: string, grupo: string;
    if (c.slot === "weapon") { nome = WEAPON_TYPES[item.wtype!]?.name ?? semSufixo(item.name); grupo = "armas"; }
    else if (c.slot === "offhand") { nome = semSufixo(item.name); grupo = "secundarias"; }
    else { nome = `${SLOT_PECA_NOME[PECA_SLOT[c.slot as "helmet" | "armor" | "boots"]]} ${(setDaPeca(item.id)?.nome ?? semSufixo(item.name)).replace(/^Conjunto /, "")}`; grupo = c.slot === "helmet" ? "elmos" : c.slot === "armor" ? "peitorais" : "botas"; }
    out.push({ chave: c, item, nome, grupo });
  }
  return out;
}

const GRUPOS: { id: string; nome: string; icone: string; desc: string }[] = [
  { id: "armas", nome: "Armas", icone: "arma", desc: "Cada tipo de arma tem a própria proficiência. A arma equipada rende XP quando você abate criaturas." },
  { id: "secundarias", nome: "Mão secundária", icone: "escudo", desc: "Escudos, adagas, aljavas, tomos e orbes: cada um evolui separado." },
  { id: "elmos", nome: "Elmos", icone: "elmo", desc: "Conjuntos de elmo. A peça equipada rende XP e define a skill da tecla D." },
  { id: "peitorais", nome: "Peitorais", icone: "peitoral", desc: "Conjuntos de peitoral. A peça equipada rende XP e define a skill da tecla R." },
  { id: "botas", nome: "Botas", icone: "botas", desc: "Conjuntos de botas. A peça equipada rende XP e define a skill da tecla F." },
];

function recompensas(nivel: number, texto: (m: number) => string): Recompensa[] {
  return PROF_MARCOS.map((m) => ({ nivel: m, texto: texto(m), ok: nivel >= m }));
}

export function construirCombate(ctx: ContextoArvore): NoDef[] {
  const cls = ctx.cls as CharClass;
  const xpMap: XpProficiencia = {};
  const linha = new Map(ctx.prof.map((l) => [l.chave, l]));
  for (const l of ctx.prof) xpMap[l.chave] = l.xp;
  const equipId: Record<string, string | null | undefined> = { weapon: ctx.equip.weapon, offhand: ctx.equip.offhand, helmet: ctx.equip.helmet, armor: ctx.equip.armor, boots: ctx.equip.boots };
  const esc = limparEscolhasPeca(ctx.slotEsc);
  const entradas = entradasDaClasse(cls);

  const nos: NoDef[] = [];
  const totalProf = entradas.reduce((s, e) => s + (linha.get(e.chave.chave)?.nivel ?? 1), 0);
  nos.push({
    id: "combate", ramo: "combate", pai: null, nome: "Combate", icone: "espadas", estado: entradas.some((e) => (linha.get(e.chave.chave)?.xp ?? 0) > 0) ? "progresso" : "disponivel", grupo: true,
    subtitulo: "Proficiência de armas e peças",
    descricao: "Abata criaturas com o equipamento para evoluir a proficiência dele (nível 1 a 100). Cada nível dá mais poder; as proficiências do mesmo grupo se ajudam.",
    requisitos: ["Treino em bonecos não rende XP: só abates reais."], recompensas: [], desbloqueios: [], linhas: [`Soma dos níveis: ${totalProf}`],
  });
  const raiz = nos[0];
  for (const g of GRUPOS) {
    const doGrupo = entradas.filter((e) => e.grupo === g.id);
    if (!doGrupo.length) continue;
    const soma = doGrupo.reduce((s, e) => s + (linha.get(e.chave.chave)?.nivel ?? profNivel(linha.get(e.chave.chave)?.xp ?? 0)), 0);
    const r2 = (n: number) => Math.round(n * 1000) / 1000;
    const familia = { porNivel: r2(PROF_BONUS_POR_NIVEL * PROF_PARCELA_IRMAS), parcela: PROF_PARCELA_IRMAS, soma, membros: doGrupo.length,
      total: r2(soma * PROF_BONUS_POR_NIVEL * PROF_PARCELA_IRMAS), max: r2(doGrupo.length * PROF_NIVEL_MAX * PROF_BONUS_POR_NIVEL * PROF_PARCELA_IRMAS) };
    nos.push({ id: `combate:${g.id}`, ramo: "combate", pai: "combate", nome: g.nome, icone: g.icone, estado: doGrupo.some((e) => (linha.get(e.chave.chave)?.xp ?? 0) > 0) ? "progresso" : "disponivel", grupo: true, descricao: g.desc, requisitos: [], recompensas: [], desbloqueios: [], linhas: [], familia });
    const t = raiz.familia ?? { ...familia, total: 0, max: 0, membros: 0, soma: 0 };
    raiz.familia = { ...t, total: r2(t.total + familia.total), max: r2(t.max + familia.max), membros: t.membros + familia.membros, soma: t.soma + soma };
  }

  for (const e of entradas) {
    const l = linha.get(e.chave.chave);
    const xp = l?.xp ?? 0, nivel = l?.nivel ?? profNivel(xp);
    const max = nivel >= PROF_NIVEL_MAX;
    const equipado = e.chave.slot === "weapon" || e.chave.slot === "offhand" || e.chave.slot === "helmet" || e.chave.slot === "armor" || e.chave.slot === "boots"
      ? chaveProficiencia(equipId[e.chave.slot])?.chave === e.chave.chave : false;
    const estado: EstadoNo = max ? "completo" : xp > 0 ? "progresso" : "disponivel";
    const bonus = profBonusDaChave(e.chave, xpMap), proprio = Math.round(nivel * PROF_BONUS_POR_NIVEL * 100) / 100;
    const irmas = Math.round((bonus - proprio) * 100) / 100;
    const alvo = e.chave.slot === "weapon" ? "a arma" : e.chave.slot === "offhand" ? "a mão secundária" : "a peça";
    const grauMin = l?.grauMin ?? profGrauMinimo(nivel);

    const desbloqueios: string[] = [];
    let opcoes: NoDef["opcoes"], opcoesTitulo: string | undefined;
    const linhas = [`Bônus atual: +${pct(bonus)} de poder`, `Própria: +${pct(proprio)} · das irmãs do grupo: +${pct(irmas)} (${Math.round(PROF_PARCELA_IRMAS * 100)}% da soma delas)`];
    if (e.chave.slot === "weapon") {
      const w = e.item.wtype!, op = ARMA_E[w];
      if (op) desbloqueios.push(`Tecla ${SLOT_TECLA.e}: ${classAction(cls, op.skill).name}${op.todo2b ? " (provisória)" : ""}`);
      if (WEAPON_TYPES[w]) linhas.push(WEAPON_TYPES[w].focus);
    } else if (e.chave.slot === "helmet" || e.chave.slot === "armor" || e.chave.slot === "boots") {
      const slot: SlotPeca = PECA_SLOT[e.chave.slot];
      const lista = opcoesDaPeca(cls, slot, e.item.id);
      for (const o of lista) desbloqueios.push(`Tecla ${SLOT_TECLA[slot]} (${SLOT_PECA_NOME[slot]}): ${classAction(cls, o.skill).name}${o.todo2b ? " (provisória)" : ""}`);
      if (equipado) {
        opcoesTitulo = `Skill desta peça · tecla ${SLOT_TECLA[slot]}` + (ctx.emCombate ? " (só fora de combate)" : "");
        opcoes = lista.map((o, i) => ({ id: opcaoSlot(slot, i), rotulo: classAction(cls, o.skill).name + (o.todo2b ? " *" : ""), ativa: (esc[slot] ?? 0) === i, dica: o.todo2b ? "Skill provisória: a definitiva chega em breve." : undefined }));
      }
    }
    const ult = Math.round(PROF_NIVEL_MAX * PROF_BONUS_POR_NIVEL);
    nos.push({
      id: `combate:${e.chave.chave}`, ramo: "combate", pai: `combate:${e.grupo}`, nome: e.nome, icone: GRUPOS.find((g) => g.id === e.grupo)!.icone, estado, nivel, max: PROF_NIVEL_MAX,
      xpNivel: Math.max(0, xp - profXpAcumulado(nivel)), xpProx: max ? 0 : profXpParaProximo(nivel), equipado,
      subtitulo: `${GRUPOS.find((g) => g.id === e.grupo)!.nome}${equipado ? " · equipado" : ""}`,
      requisitos: max ? ["Nível máximo alcançado."] : [`Abata criaturas de grau ${grauMin}+ com ${alvo === "a peça" ? "a peça equipada" : alvo + " equipada"} (${e.nome}).`, equipado ? "Boneco de treino não rende XP." : `Equipe ${alvo} para ganhar XP.`],
      recompensas: recompensas(nivel, (m) => (m === 1 ? "Proficiência iniciada" : m === PROF_NIVEL_MAX ? "Mestre" : "Marco") + ` · +${pct(m * PROF_BONUS_POR_NIVEL)} de poder da própria`),
      desbloqueios, linhas: [...linhas, `Cada nível: +${pct(PROF_BONUS_POR_NIVEL)} de poder (nível ${PROF_NIVEL_MAX}: +${ult}%).`], opcoes, opcoesTitulo,
    });
  }
  return nos;
}

export const PROVEDOR_COMBATE: RamoProvedor = { ramo: RAMO_COMBATE, construir: construirCombate };
