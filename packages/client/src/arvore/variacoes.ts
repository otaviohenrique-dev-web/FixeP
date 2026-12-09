// Ramo VARIAÇÕES da Árvore do Destino: as 4 habilidades (Q, W, E, R) e as 3 variações de cada uma. Regras do shared
// (variacoes.ts); o servidor confere nível, classe e cidade de novo. O cliente só mostra e pede a troca.
import {
  CLASS_DEFS, VARIACAO_SLOTS, VARIACAO_NIVEL, VARIACAO_TEXT, variacoesDaClasse, variacaoDesbloqueada, limparEscolhas, type CharClass, type VariacaoSlot,
} from "@frixep/shared";
import type { ContextoArvore, NoDef, RamoDef, RamoProvedor, OpcaoNo } from "./modelo";

export const RAMO_VARIACOES: RamoDef = { id: "variacoes", nome: "Variações", cor: "#b07ae0" };

const TECLA: Record<VariacaoSlot, string> = { skill1: "Q", skill2: "W", skill3: "E", ultimate: "R" };
/** Ids: `var:<slot>:<id da variação>` ou `var:<slot>:base`. */
export const opcaoVariacao = (slot: VariacaoSlot, id: string | null): string => `var:${slot}:${id ?? "base"}`;
export function lerOpcaoVariacao(id: string): { slot: VariacaoSlot; id: string | null } | null {
  const m = /^var:(skill1|skill2|skill3|ultimate):([a-z0-9_]+)$/.exec(id);
  return m ? { slot: m[1] as VariacaoSlot, id: m[2] === "base" ? null : m[2] } : null;
}

export function construirVariacoes(ctx: ContextoArvore): NoDef[] {
  const cls = ctx.cls as CharClass;
  const esc = limparEscolhas(ctx.variacoesJson, cls, ctx.nivel);
  const cidade = !!ctx.cidade;
  const nos: NoDef[] = [];
  const liberadas = VARIACAO_SLOTS.filter((s) => variacaoDesbloqueada(s, ctx.nivel)).length;
  nos.push({
    id: "variacoes", ramo: "variacoes", pai: null, nome: "Variações", icone: "variacao", grupo: true,
    estado: liberadas === 0 ? "bloqueado" : Object.keys(esc).length ? "progresso" : "disponivel",
    subtitulo: `${liberadas} de ${VARIACAO_SLOTS.length} habilidades liberadas`,
    descricao: "Cada habilidade (Q, W, E e R) tem 3 variações. Escolha uma por habilidade, ou fique com a base. A troca é livre, sem custo, mas só na cidade.",
    requisitos: liberadas === 0 ? [`Chegue ao nível ${VARIACAO_NIVEL.skill1} (você: ${ctx.nivel}).`] : [],
    recompensas: VARIACAO_SLOTS.map((s) => ({ nivel: VARIACAO_NIVEL[s], texto: `${TECLA[s]} · ${CLASS_DEFS[cls].actions[s]?.name ?? s}`, ok: variacaoDesbloqueada(s, ctx.nivel) })),
    desbloqueios: [], linhas: [cidade ? "Você está na cidade: pode trocar à vontade." : "Só dá para trocar na cidade (Brasalume)."],
    opcoes: [{ id: "abrir:variacoes", rotulo: "Abrir o painel de Variações (V)", ativa: false }],
  });
  for (const s of VARIACAO_SLOTS) {
    const livre = variacaoDesbloqueada(s, ctx.nivel), atual = esc[s] ?? null;
    const nomeHab = CLASS_DEFS[cls].actions[s]?.name ?? s;
    const motivo = !livre ? `Libera no nível ${VARIACAO_NIVEL[s]} (você: ${ctx.nivel}).` : !cidade ? "Só dá para trocar na cidade (Brasalume)." : undefined;
    const vars = variacoesDaClasse(cls).filter((v) => v.slot === s);
    const op = (id: string | null, rotulo: string): OpcaoNo => ({ id: opcaoVariacao(s, id), rotulo, ativa: atual === id, desativada: !!motivo || atual === id, motivo });
    nos.push({
      id: `var:${s}`, ramo: "variacoes", pai: "variacoes", nome: `${TECLA[s]} · ${nomeHab}`, icone: "variacao", grupo: true,
      estado: !livre ? "bloqueado" : atual ? "progresso" : "disponivel",
      subtitulo: livre ? (atual ? `Ativa: ${vars.find((v) => v.id === atual)?.nome}` : "Ativa: base") : `Libera no nível ${VARIACAO_NIVEL[s]}`,
      requisitos: livre ? [] : [`Nível ${VARIACAO_NIVEL[s]} do personagem (você: ${ctx.nivel}).`],
      acao: livre && !atual ? "Habilidade liberada: escolha uma variação" : undefined,
      recompensas: [], desbloqueios: vars.map((v) => v.nome), linhas: motivo ? [motivo] : [],
      opcoesTitulo: `Variação da tecla ${TECLA[s]}`, opcoes: [op(null, "Base"), ...vars.map((v) => op(v.id, v.nome))],
    });
    for (const v of vars) {
      const ativa = atual === v.id;
      nos.push({
        id: `var:${s}:${v.id}`, ramo: "variacoes", pai: `var:${s}`, nome: v.nome, icone: "variacao", estado: !livre ? "bloqueado" : ativa ? "completo" : "disponivel", equipado: ativa,
        subtitulo: `${TECLA[s]} · ${nomeHab}${ativa ? " · ativa" : ""}`, descricao: VARIACAO_TEXT[v.id] ?? "",
        requisitos: livre ? [] : [`Nível ${VARIACAO_NIVEL[s]} do personagem (você: ${ctx.nivel}).`], recompensas: [], desbloqueios: [], linhas: motivo ? [motivo] : [],
        opcoesTitulo: "Variação", opcoes: [op(v.id, ativa ? "Ativa" : "Equipar")],
      });
    }
  }
  return nos;
}

export const PROVEDOR_VARIACOES: RamoProvedor = { ramo: RAMO_VARIACOES, construir: construirVariacoes };
