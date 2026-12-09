// Painel "Resumo" (nó central da árvore) e marcos novos. Puro: só reorganiza os NoDef já montados e o contexto do personagem.
import type { ContextoArvore, NoDef } from "./modelo";

export const ID_RESUMO = "resumo";
const CLASSE_NOME: Record<string, string> = { warrior: "Guerreiro", archer: "Arqueiro", cleric: "Clérigo", mage: "Mago" };

/** Maior nível de marco já alcançado num nó (0 se não tem marcos). */
export const marcoAtingido = (n: Pick<NoDef, "recompensas">): number => n.recompensas.reduce((m, r) => (r.ok ? Math.max(m, r.nivel) : m), 0);

/** Próximo marco ainda não alcançado e quantos níveis faltam (null se não há ou o nó é só de rank/sem nível). */
export function proximoMarco(n: Pick<NoDef, "recompensas" | "nivel" | "estado">): { nivel: number; faltam: number; texto: string } | null {
  if (n.nivel === undefined) return null;
  const r = n.recompensas.find((x) => !x.ok);
  return r ? { nivel: r.nivel, faltam: Math.max(0, r.nivel - n.nivel), texto: r.texto } : null;
}

/** Nós com marco atingido acima do último que o jogador já viu (`visto`: id → marco). Alimenta o selo "novo". */
export function marcosNovos(nos: readonly NoDef[], visto: Readonly<Record<string, number>>): Set<string> {
  const out = new Set<string>();
  for (const n of nos) { const m = marcoAtingido(n); if (m > 1 && m > (visto[n.id] ?? 0)) out.add(n.id); }
  return out;
}

/** Arma favorita: a de maior proficiência (nível, depois XP no nível). null se nenhuma tem progresso. */
export function armaFavorita(nos: readonly NoDef[]): NoDef | null {
  let best: NoDef | null = null;
  for (const n of nos) {
    if (n.pai !== "combate:armas" || n.nivel === undefined || n.estado === "disponivel") continue;
    if (!best || n.nivel > best.nivel! || (n.nivel === best.nivel && (n.xpNivel ?? 0) > (best.xpNivel ?? 0))) best = n;
  }
  return best;
}

/** Os marcos mais próximos de serem alcançados (menos níveis faltando; empate: mais XP no nível). */
export function marcosProximos(nos: readonly NoDef[], limite = 3): { no: NoDef; nivel: number; faltam: number }[] {
  const lista: { no: NoDef; nivel: number; faltam: number; p: number }[] = [];
  for (const n of nos) {
    if (n.grupo || n.rank || n.estado === "completo" || n.estado === "bloqueado") continue;
    const m = proximoMarco(n);
    if (m) lista.push({ no: n, nivel: m.nivel, faltam: m.faltam, p: n.xpProx ? (n.xpNivel ?? 0) / n.xpProx : 0 });
  }
  lista.sort((a, b) => a.faltam - b.faltam || b.p - a.p);
  return lista.slice(0, limite).map(({ no, nivel, faltam }) => ({ no, nivel, faltam }));
}

/** Nó sintético mostrado no painel de detalhes quando o jogador toca no personagem (não entra no layout). */
export function construirResumo(ctx: ContextoArvore, nos: readonly NoDef[]): NoDef {
  const fav = armaFavorita(nos);
  const prox = marcosProximos(nos);
  const acoes = nos.filter((n) => n.acao && !n.grupo).slice(0, 6);
  const acoesGrupo = nos.filter((n) => n.acao && n.grupo);
  return {
    id: ID_RESUMO, ramo: "", pai: null, nome: `${ctx.nome}`, icone: "pessoa", estado: "disponivel", grupo: true,
    subtitulo: `${CLASSE_NOME[ctx.cls] ?? ctx.cls} · nível ${ctx.nivel}`,
    descricao: "Um resumo do seu destino até agora.",
    requisitos: [], recompensas: [], desbloqueios: [],
    linhas: [
      ctx.poder !== undefined ? `Poder total: ${ctx.poder.toLocaleString("pt-BR")}` : "Poder total: aparece depois de entrar no jogo.",
      fav ? `Arma favorita: ${fav.nome} (nível ${fav.nivel})` : "Arma favorita: ainda não há progresso. Abata criaturas com uma arma equipada.",
      ...(prox.length ? ["Próximos marcos:", ...prox.map((p) => `${p.no.nome}: nível ${p.nivel} (faltam ${p.faltam} ${p.faltam === 1 ? "nível" : "níveis"})`)] : ["Próximos marcos: nada por perto ainda."]),
      ...(acoes.length || acoesGrupo.length ? ["O que dá para fazer agora:", ...[...acoesGrupo, ...acoes].slice(0, 6).map((n) => `${n.nome}: ${n.acao}`)] : ["Nada pendente agora. Bom trabalho!"]),
    ],
  };
}
