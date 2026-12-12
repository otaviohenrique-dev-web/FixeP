/**
 * Regras de sistema dos efeitos de combate (Skills V2). Constantes e funções PURAS, usadas pelo servidor (e testáveis sem sala).
 *
 *  1. Resistência progressiva a controle, por alvo (jogadores): em CC_JANELA_S segundos, o controle forte (atordoamento, puxão e
 *     raiz, que dividem o mesmo contador) dura 100%, 50%, 25% e depois não aplica. Empurrão (deslocamento) tem contador próprio,
 *     com a mesma curva. Chefes não usam isto: mantêm BOSS_CC_RESIST. Limpeza (Purificar, Passo Fantasma) e imunidade (Âncora Santa)
 *     continuam sendo contrajogo e NÃO zeram o contador.
 *  2. Raiz máxima inicial em jogador: RAIZ_MAX_PVP_S (antes da resistência progressiva).
 *  3. Não-acúmulo: lentidões e quebras de armadura usam o MAIOR efeito ativo (sem soma), com teto LENTIDAO_TETO_PCT / QUEBRA_TETO_PCT;
 *     bônus de dano de grupo (Brado de Guerra, Aura de Coragem) e reduções de dano usam o maior valor ativo.
 */

/** Janela (s) em que os controles sucessivos no mesmo alvo contam para a resistência progressiva. */
export const CC_JANELA_S = 12;
/** Fração da duração por aplicação sucessiva na janela: 1ª 100%, 2ª 50%, 3ª 25%, da 4ª em diante não aplica. */
export const CC_REDUCAO: readonly number[] = [1, 0.5, 0.25];
/** Duração máxima (s) de raiz em jogador, antes da resistência progressiva. */
export const RAIZ_MAX_PVP_S = 2;
/** Tetos de lentidão e de quebra de armadura/vulnerabilidade (em %). */
export const LENTIDAO_TETO_PCT = 50;
export const QUEBRA_TETO_PCT = 20;

/** Tipos de controle que resistem. stun/pull/root dividem um contador; push (empurrão/deslocamento) tem o seu. */
export type TipoCc = "stun" | "pull" | "root" | "push";
export const CC_TRILHA: Record<TipoCc, "controle" | "deslocamento"> = { stun: "controle", pull: "controle", root: "controle", push: "deslocamento" };

/** Histórico de aplicações de controle de UM alvo: instantes (relógio da simulação) de cada trilha. */
export interface HistoricoCc { controle: number[]; deslocamento: number[] }
export const historicoCcVazio = (): HistoricoCc => ({ controle: [], deslocamento: [] });

/**
 * Registra uma aplicação de controle e devolve a fração da duração que vale (1, 0,5, 0,25) ou 0 se o alvo já está resistente
 * (nesse caso NADA é registrado: a janela não se estende por tentativas que não aplicaram).
 */
export function aplicarResistenciaCc(h: HistoricoCc, tipo: TipoCc, agora: number): number {
  const trilha = CC_TRILHA[tipo];
  const vivos = h[trilha].filter((t) => agora - t < CC_JANELA_S);
  h[trilha] = vivos;
  const mult = CC_REDUCAO[vivos.length] ?? 0;
  if (mult > 0) vivos.push(agora);
  return mult;
}

/** Duração (s) de uma raiz em jogador: limitada a RAIZ_MAX_PVP_S. */
export const raizEmJogador = (s: number): number => Math.min(s, RAIZ_MAX_PVP_S);

/** Lentidão efetiva (%) = o maior efeito entre o ativo e o novo, com teto. */
export const lentidaoEfetiva = (ativoPct: number, novoPct: number): number => Math.min(LENTIDAO_TETO_PCT, Math.max(ativoPct, novoPct, 0));
/** Quebra de armadura efetiva (%) = o maior efeito entre o ativo e o novo, com teto. */
export const quebraEfetiva = (ativoPct: number, novoPct: number): number => Math.min(QUEBRA_TETO_PCT, Math.max(ativoPct, novoPct, 0));

/** Um efeito temporário com força (%) e fim (relógio da simulação). */
export interface EfeitoTemp { pct: number; ate: number }
/**
 * Combina um efeito novo com o ativo pela regra "maior valor, sem soma" (bônus de grupo e reduções de dano):
 * ativo e mais forte => fica; igual => vale o prazo maior; novo mais forte (ou nada ativo) => o novo substitui.
 * Um efeito mais fraco NÃO prolonga o mais forte.
 */
export function combinarMaior(atual: EfeitoTemp, novo: EfeitoTemp, agora: number): EfeitoTemp {
  if (agora >= atual.ate || atual.pct <= 0) return { ...novo };
  if (novo.pct > atual.pct) return { ...novo };
  if (novo.pct === atual.pct) return { pct: atual.pct, ate: Math.max(atual.ate, novo.ate) };
  return { ...atual };
}

/**
 * Cura sobre o PRÓPRIO conjurador em duelo (ajuste de balanceamento do Clérigo): quando o curandeiro está sozinho (nenhum aliado
 * no raio da cura) e há de 1 a DUELO_MAX_INIMIGOS jogadores hostis no raio, a cura que ele recebe de si mesmo vale CURA_PROPRIA_DUELO_MULT.
 * A cura em ALIADOS nunca é reduzida (5x5 e grupos de PvE intactos).
 */
export const CURA_PROPRIA_DUELO_MULT = 0.5;
export const DUELO_MAX_INIMIGOS = 2;
export function multCuraPropria(aliadosNoRaio: number, inimigosNoRaio: number): number {
  return aliadosNoRaio === 0 && inimigosNoRaio >= 1 && inimigosNoRaio <= DUELO_MAX_INIMIGOS ? CURA_PROPRIA_DUELO_MULT : 1;
}
