// Lista de missões da caixa de diálogo de um NPC e marcas sobre os NPCs do mundo: funções PURAS (sem DOM, sem rede).
// O cliente só desenha o resultado daqui. A regra de "o que dá para pegar agora" é UMA só, usada pela lista e pelos
// marcadores sobre os NPCs, para os dois nunca discordarem. Testada em packages/server/test/missoes-npc.unit.ts.
import type { EstadoQuest, QuestDef } from "./quests";

/** Estado de uma quest pelo id; undefined = o jogador ainda não aceitou nem concluiu. */
export type EstadoDeMissao = (id: string) => EstadoQuest | undefined;

export type SituacaoMissao = "pronta" | "andamento" | "disponivel" | "bloqueada" | "entregue";

/** O que falta para o jogador poder pegar uma missão. */
export interface FaltaMissao {
  /** nível mínimo, se o jogador ainda não chegou nele; null se o nível já basta */
  nivel: number | null;
  /** ids das missões exigidas que ainda não foram entregues */
  missoes: string[];
}

export interface MissaoBloqueada { def: QuestDef; falta: FaltaMissao }

/** A lista de um NPC, já separada nas seções da tela (cada seção na ordem da trilha). */
export interface ListaMissoesNpc {
  /** prontas para entregar a ESTE NPC */
  prontas: QuestDef[];
  /** aceitas e em curso (inclui as prontas que se entregam a outro NPC) */
  andamento: QuestDef[];
  /** dá para aceitar agora (nível e missões anteriores em dia) */
  disponiveis: QuestDef[];
  /** ainda não dá (nível e/ou missão anterior): só as PRÓXIMAS da trilha aparecem aqui */
  bloqueadas: MissaoBloqueada[];
  /** bloqueadas que ficaram de fora por estarem mais adiante: dependem de uma missão que ainda nem dá para pegar */
  ocultas: number;
}

/** Contrato (repetível) já entregue volta a valer como "ainda não aceito". */
function estadoEfetivo(def: QuestDef, estadoDe: EstadoDeMissao): EstadoQuest | undefined {
  const e = estadoDe(def.id);
  return def.repetivel && e === "entregue" ? undefined : e;
}

/** O que falta para pegar a missão; null = nada falta, ela já pode ser aceita. Vale para quem ainda não aceitou. */
export function faltaParaPegar(def: QuestDef, estadoDe: EstadoDeMissao, nivel: number): FaltaMissao | null {
  const missoes = def.preRequisitos.filter((p) => estadoDe(p) !== "entregue");
  const nv = nivel < def.nivelMin ? def.nivelMin : null;
  return nv === null && !missoes.length ? null : { nivel: nv, missoes };
}

/** Onde a missão está para o jogador: pronta, em andamento, disponível (dá para aceitar), bloqueada ou já entregue. */
export function situacaoMissao(def: QuestDef, estadoDe: EstadoDeMissao, nivel: number): SituacaoMissao {
  const e = estadoEfetivo(def, estadoDe);
  if (e === "entregue") return "entregue";
  if (e === "pronta") return "pronta";
  if (e === "ativa") return "andamento";
  return faltaParaPegar(def, estadoDe, nivel) ? "bloqueada" : "disponivel";
}

/**
 * Marcas sobre os NPCs do mundo: `entregar` = quem recebe uma missão pronta ("!" dourado); `aceitar` = quem tem missão
 * que já dá para aceitar ("?" prata). Missão bloqueada (nível ou missão anterior) NÃO marca ninguém.
 */
export function marcasDosNpcs(defs: Iterable<QuestDef>, estadoDe: EstadoDeMissao, nivel: number): { entregar: string[]; aceitar: string[] } {
  const entregar = new Set<string>(), aceitar = new Set<string>();
  for (const d of defs) {
    if (!d.npc) continue;
    const s = situacaoMissao(d, estadoDe, nivel);
    if (s === "pronta") entregar.add(d.npcEntrega ?? d.npc);
    else if (s === "disponivel") aceitar.add(d.npc);
  }
  return { entregar: [...entregar], aceitar: [...aceitar] };
}

/** Missões que o NPC dá ou recebe: as dele, mais as de outro NPC que ele recebe (já aceitas ou prontas). */
export function missoesDoNpc(npcId: string, defs: Iterable<QuestDef>, estadoDe: EstadoDeMissao): QuestDef[] {
  return [...defs].filter((d) => d.npc === npcId || (d.npcEntrega === npcId && ["ativa", "pronta"].includes(estadoDe(d.id) ?? "")));
}

/** Posição de cada quest na trilha: 0 sem pré-requisito, senão 1 + a maior posição entre os pré-requisitos. */
function profundidades(defs: QuestDef[]): Map<string, number> {
  const porId = new Map(defs.map((d) => [d.id, d]));
  const memo = new Map<string, number>();
  const visita = (id: string, pilha: Set<string>): number => {
    const feito = memo.get(id);
    if (feito !== undefined) return feito;
    const d = porId.get(id);
    if (!d || pilha.has(id)) return 0; // desconhecida ou ciclo (os dados do jogo não têm): não trava
    pilha.add(id);
    const v = d.preRequisitos.length ? 1 + Math.max(...d.preRequisitos.map((p) => visita(p, pilha))) : 0;
    pilha.delete(id);
    memo.set(id, v);
    return v;
  };
  for (const d of defs) visita(d.id, new Set());
  return memo;
}

/**
 * Separa as missões de um NPC nas seções da tela. A ordem em cada seção é a da trilha: as da história antes dos contratos
 * (repetíveis), depois por nível mínimo, depois pela posição na cadeia de pré-requisitos, depois pela ordem das definições.
 *
 * Bloqueadas: aparece só a PRÓXIMA etapa (o que depende de missão que o jogador já pode ver: disponível, aceita ou pronta,
 * ou só de nível). As que dependem de uma missão ainda bloqueada ficam de fora e entram em `ocultas`; sobem para a lista
 * conforme as anteriores forem liberadas. Assim a trilha inteira não vira um paredão de cadeados nem entrega a história.
 */
export function listarMissoesNpc(npcId: string, defs: Iterable<QuestDef>, estadoDe: EstadoDeMissao, nivel: number): ListaMissoesNpc {
  const todas = [...defs];
  const porId = new Map(todas.map((d) => [d.id, d]));
  const indice = new Map(todas.map((d, i) => [d.id, i]));
  const prof = profundidades(todas);
  const trilha = (a: QuestDef, b: QuestDef) =>
    Number(!!a.repetivel) - Number(!!b.repetivel) || a.nivelMin - b.nivelMin || (prof.get(a.id) ?? 0) - (prof.get(b.id) ?? 0) || (indice.get(a.id) ?? 0) - (indice.get(b.id) ?? 0);

  const prontas: QuestDef[] = [], andamento: QuestDef[] = [], disponiveis: QuestDef[] = [], todasBloqueadas: MissaoBloqueada[] = [];
  for (const d of missoesDoNpc(npcId, todas, estadoDe)) {
    const s = situacaoMissao(d, estadoDe, nivel);
    if (s === "pronta") ((d.npcEntrega ?? d.npc) === npcId ? prontas : andamento).push(d);
    else if (s === "andamento") andamento.push(d);
    else if (s === "disponivel") disponiveis.push(d);
    else if (s === "bloqueada") todasBloqueadas.push({ def: d, falta: faltaParaPegar(d, estadoDe, nivel)! });
  }

  /** o jogador já pode ver (e fazer) esta missão: está aceita, pronta ou disponível */
  const visivel = (id: string): boolean => {
    const e = estadoDe(id);
    if (e === "ativa" || e === "pronta") return true;
    const p = porId.get(id);
    return !!p && situacaoMissao(p, estadoDe, nivel) === "disponivel";
  };
  const proximas = todasBloqueadas.filter((b) => b.falta.missoes.every(visivel));

  for (const l of [prontas, andamento, disponiveis]) l.sort(trilha);
  proximas.sort((a, b) => trilha(a.def, b.def));
  return { prontas, andamento, disponiveis, bloqueadas: proximas, ocultas: todasBloqueadas.length - proximas.length };
}

/** Requisito curto de uma missão bloqueada: "Nível 8", "Complete «Caçada aos Lobos»" ou os dois ("Nível 8 · Complete «X»"). */
export function textoRequisito(falta: FaltaMissao, nomeQuest: (id: string) => string): string {
  const partes: string[] = [];
  if (falta.nivel !== null) partes.push(`Nível ${falta.nivel}`);
  if (falta.missoes.length) partes.push(`Complete ${falta.missoes.map((m) => `«${nomeQuest(m)}»`).join(" e ")}`);
  return partes.join(" · ");
}
