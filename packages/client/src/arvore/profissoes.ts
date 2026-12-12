// Ramo PROFISSÕES da Árvore do Destino: um nó por profissão de coleta (nível 1–3, XP) e um nó por grau liberado
// (materiais e ferramenta). Só organiza dados do servidor (Evt.Profissoes → XP) e do shared (profissoes.ts, items.ts).
import {
  ITEMS, GRAUS, GRAUS_LISTA, COLETA_MAO, PROFISSOES_LISTA, PROFISSAO_NIVEL_MAX, PROFISSAO_XP_NIVEL, nivelProfissao, tituloProfissao, ferramentaId, ehProfissao,
  type ProfissaoId,
} from "@frixep/shared";
import type { ContextoArvore, NoDef, RamoDef, RamoProvedor, EstadoNo } from "./modelo";

export const RAMO_PROFISSOES: RamoDef = { id: "profissoes", nome: "Profissões", cor: "#5fae6a" };

export const idProfissao = (id: ProfissaoId): string => `prof:${id}`;

export function construirProfissoes(ctx: ContextoArvore): NoDef[] {
  const xpDe = (id: ProfissaoId) => Math.max(0, Number(ctx.profissoesXp?.[id]) || 0);
  const nos: NoDef[] = [];
  const soma = PROFISSOES_LISTA.reduce((s, p) => s + nivelProfissao(xpDe(p.id)), 0);
  nos.push({
    id: "profissoes", ramo: "profissoes", pai: null, nome: "Profissões", icone: "ofic", grupo: true,
    estado: PROFISSOES_LISTA.some((p) => xpDe(p.id) > 0) ? "progresso" : "disponivel",
    subtitulo: "Coleta e ofícios",
    descricao: "Colete materiais para subir o nível de cada profissão (1 a 3). Cada nível libera um grau de material e dá um título.",
    requisitos: ["Colete nos nós do mapa. Sem ferramenta só rende o recurso de mãos vazias."], recompensas: [], desbloqueios: [],
    linhas: [`Soma dos níveis: ${soma} / ${PROFISSOES_LISTA.length * PROFISSAO_NIVEL_MAX}`],
    opcoes: [{ id: "abrir:profissoes", rotulo: "Abrir o painel de Profissões (P)", ativa: false }],
  });
  for (const p of PROFISSOES_LISTA) {
    const xp = xpDe(p.id), n = nivelProfissao(xp), max = n >= PROFISSAO_NIVEL_MAX;
    const de = PROFISSAO_XP_NIVEL[n - 1], ate = max ? de : PROFISSAO_XP_NIVEL[n];
    const estado: EstadoNo = max ? "completo" : xp > 0 ? "progresso" : "disponivel";
    nos.push({
      id: idProfissao(p.id), ramo: "profissoes", pai: "profissoes", nome: p.nome, icone: "ofic", estado, nivel: n, max: PROFISSAO_NIVEL_MAX,
      xpNivel: xp - de, xpProx: max ? 0 : ate - de,
      subtitulo: `${p.area} · ${tituloProfissao(p.id, n)}`,
      requisitos: max ? ["Nível máximo alcançado."] : [
        `Colete materiais de ${p.area.toLowerCase()} até ${ate} XP no total (faltam ${ate - xp}).`,
        `Ao chegar lá: título "${tituloProfissao(p.id, n + 1)}" e grau ${GRAUS[(n + 1) as 1 | 2 | 3].nome} liberado.`,
      ],
      recompensas: GRAUS_LISTA.map((g) => ({ nivel: g.nivelNecessario, texto: `${tituloProfissao(p.id, g.nivelNecessario)} · grau ${g.nome} · ${ITEMS[ferramentaId(p.ferramenta, g.grau)]?.name ?? "ferramenta"}`, ok: n >= g.nivelNecessario })),
      desbloqueios: [`À mão: ${p.aMao.nome}`, ...GRAUS_LISTA.filter((g) => n >= g.nivelNecessario).map((g) => `Grau ${g.nome}: ${p.materiais.filter((m) => m.grau === g.grau).map((m) => m.nome).join(", ")}`)],
      linhas: [`${xp} XP no total`, `Ferramentas (basta estar na mochila): ${GRAUS_LISTA.map((g) => ITEMS[ferramentaId(p.ferramenta, g.grau)]?.name ?? "?").join(" · ")}`, `XP por coleta: à mão ${COLETA_MAO.xp} · grau 1 ${GRAUS[1].xp} · grau 2 ${GRAUS[2].xp} · grau 3 ${GRAUS[3].xp}`],
    });
    for (const g of GRAUS_LISTA) {
      const livre = n >= g.nivelNecessario;
      const ferr = ITEMS[ferramentaId(p.ferramenta, g.grau)]?.name ?? "ferramenta";
      nos.push({
        id: `${idProfissao(p.id)}:g${g.grau}`, ramo: "profissoes", pai: idProfissao(p.id), nome: `Grau ${g.nome}`, icone: livre ? "martelo" : "ofic", estado: livre ? "completo" : "bloqueado",
        subtitulo: `${p.nome} · nível ${g.nivelNecessario}`,
        requisitos: livre ? [] : [`Profissão no nível ${g.nivelNecessario} (você: ${n}).`],
        recompensas: [],
        desbloqueios: p.materiais.filter((m) => m.grau === g.grau).map((m) => `${m.nome} (${m.no})`),
        linhas: [`Ferramenta: ${ferr}`, `Coleta: ${g.tempoColetaMs / 1000}s · ${g.cargas} carga(s) · ${g.quantidadeMin}–${g.quantidadeMax} por carga · ${g.xp} XP`, `Recarga: ${Math.round(g.recargaTotalSegundos / 60)} min do zero ao máximo`],
      });
    }
  }
  return nos;
}

export const PROVEDOR_PROFISSOES: RamoProvedor = { ramo: RAMO_PROFISSOES, construir: construirProfissoes };
export { ehProfissao };
