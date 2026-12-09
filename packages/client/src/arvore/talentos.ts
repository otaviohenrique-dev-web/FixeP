// Ramo TALENTOS da Árvore do Destino: os 3 ramos da classe e seus 4 talentos cada. Estado, pontos e regras vêm do shared
// (talentos.ts: limparTalentos, podeSubirTalento...), as mesmas funções que o servidor usa para aceitar a escolha.
import {
  TALENTO_RAMOS, TALENTO_PORTA, talentosDaClasse, talentoEfeitoTexto, limparTalentos, podeSubirTalento, pontosLivres, pontosNoRamo, pontosGastos, resetCusto,
  TALENTO_NIVEL_INICIAL, type CharClass, type EscolhasTalentos,
} from "@frixep/shared";
import type { ContextoArvore, NoDef, RamoDef, RamoProvedor, EstadoNo } from "./modelo";

export const RAMO_TALENTOS: RamoDef = { id: "talentos", nome: "Talentos", cor: "#6aa7e8" };

/** Ids das opções: `tal:<id do talento>` (+1 rank) e `talreset` (zerar tudo). A tela devolve o id e o main.ts envia a mensagem. */
export const opcaoTalento = (id: string): string => `tal:${id}`;
export const OPCAO_TALENTO_RESET = "talreset";
export const lerOpcaoTalento = (id: string): string | null => (id.startsWith("tal:") ? id.slice(4) : null);

export function construirTalentos(ctx: ContextoArvore): NoDef[] {
  const cls = ctx.cls as CharClass;
  const esc: EscolhasTalentos = limparTalentos(ctx.talentosJson, cls, ctx.nivel);
  const livres = pontosLivres(esc, cls, ctx.nivel), gastos = pontosGastos(esc, cls);
  const custo = resetCusto(ctx.talentosResets ?? 0);
  const nos: NoDef[] = [];
  const cidade = !!ctx.cidade;
  nos.push({
    id: "talentos", ramo: "talentos", pai: null, nome: "Talentos", icone: "estrela", grupo: true,
    estado: ctx.nivel < TALENTO_NIVEL_INICIAL ? "bloqueado" : gastos > 0 || livres > 0 ? "progresso" : "disponivel",
    acao: livres > 0 && ctx.nivel >= TALENTO_NIVEL_INICIAL ? `${livres} ponto${livres === 1 ? "" : "s"} de talento para gastar` : undefined,
    subtitulo: livres > 0 ? `${livres} ponto${livres === 1 ? "" : "s"} livre${livres === 1 ? "" : "s"}` : "Sem pontos livres",
    descricao: "Um ponto por nível a partir do nível 6. Três ramos por classe; talentos de nível 2 exigem 3 pontos no ramo e os de nível 3 exigem 6.",
    requisitos: ctx.nivel < TALENTO_NIVEL_INICIAL ? [`Chegue ao nível ${TALENTO_NIVEL_INICIAL} (você: ${ctx.nivel}).`] : [],
    recompensas: [], desbloqueios: [],
    linhas: [`Pontos gastos: ${gastos} · livres: ${livres}`, "Gastar vale em qualquer lugar; resetar só na cidade, pagando tostões."],
    opcoesTitulo: "Resetar talentos",
    opcoes: [
      { id: OPCAO_TALENTO_RESET, rotulo: `Resetar tudo (${custo} tostões)`, ativa: false, desativada: !cidade || gastos === 0, motivo: !cidade ? "Só dá para resetar na cidade (Brasalume)." : gastos === 0 ? "Nenhum talento gasto para resetar." : `Zera todos os ranks. Custa ${custo} tostões.` },
      { id: "abrir:talentos", rotulo: "Abrir o painel de Talentos (T)", ativa: false },
    ],
  });
  const ramos = TALENTO_RAMOS[cls];
  ramos.forEach((r, i) => {
    const idx = i as 0 | 1 | 2, g = pontosNoRamo(esc, cls, idx);
    nos.push({
      id: `tal:r${i}`, ramo: "talentos", pai: "talentos", nome: r.nome, icone: "estrela", grupo: true, estado: g > 0 ? "progresso" : "disponivel",
      subtitulo: `Gastos no ramo: ${g}`, descricao: r.descricao, requisitos: [], recompensas: [], desbloqueios: [],
      linhas: [`Portas: nível 2 com ${TALENTO_PORTA[2]} pontos · nível 3 com ${TALENTO_PORTA[3]} pontos`],
    });
    for (const t of talentosDaClasse(cls).filter((x) => x.ramo === idx)) {
      const rank = esc[t.id] ?? 0, pode = podeSubirTalento(esc, cls, ctx.nivel, t.id);
      const falta = TALENTO_PORTA[t.tier] - g;
      const maximo = rank >= t.max;
      const estado: EstadoNo = maximo ? "completo" : rank > 0 ? "progresso" : falta > 0 || ctx.nivel < TALENTO_NIVEL_INICIAL ? "bloqueado" : "disponivel";
      nos.push({
        id: opcaoTalento(t.id), ramo: "talentos", pai: `tal:r${i}`, nome: t.nome, icone: "estrela", estado, nivel: rank, max: t.max, rank: true, xpNivel: rank, xpProx: maximo ? 0 : t.max,
        subtitulo: `${r.nome} · talento de nível ${t.tier}`,
        requisitos: maximo ? ["Rank máximo alcançado."] : [
          ...(falta > 0 ? [`Gaste ${TALENTO_PORTA[t.tier]} pontos neste ramo (faltam ${falta}).`] : []),
          `Cada rank custa ${t.custo} ponto${t.custo > 1 ? "s" : ""} (livres: ${livres}).`,
        ],
        recompensas: [], desbloqueios: [], acao: pode.ok ? "Você pode investir um ponto" : undefined,
        linhas: [talentoEfeitoTexto(t), `Rank atual: ${rank} de ${t.max}`],
        opcoesTitulo: "Investir",
        opcoes: [{ id: opcaoTalento(t.id), rotulo: maximo ? "No máximo" : `Investir 1 ponto (${t.custo} pt)`, ativa: false, desativada: !pode.ok, motivo: pode.ok ? undefined : pode.error }],
      });
    }
  });
  return nos;
}

export const PROVEDOR_TALENTOS: RamoProvedor = { ramo: RAMO_TALENTOS, construir: construirTalentos };
