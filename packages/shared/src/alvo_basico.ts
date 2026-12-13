/**
 * Máquina de estados do ATAQUE BÁSICO com alvo (módulo folha, usado pelo cliente e testado sem navegador).
 *
 * Estados do jogador:
 *  - SEM ALVO:        nada selecionado. Espaço/botão não fazem nada.
 *  - SELECIONADO:     alvo escolhido (linha de mira + anel), SEM perseguir. Mover à mão cai aqui (mantém a seleção).
 *  - PERSEGUINDO:     anda até o alcance do golpe e bate em loop, no ritmo da recarga da arma.
 * Transições: clicar/tocar no inimigo => PERSEGUINDO; Espaço/botão com alvo => PERSEGUINDO; mover à mão (clique no chão, S, joystick,
 * andar automático) ou usar uma habilidade => SELECIONADO; Esc, alvo morto, outra zona, passou do alcance de seleção => SEM ALVO.
 *
 * O AUTO-ATAQUE NUNCA ERRA (servidor autoritativo, ZoneRoom): à distância o projétil é TELEGUIADO (persegue o alvo selecionado, ignora cenário e outros inimigos, velocidade mínima 16 t/s) e o
 * servidor aplica o dano no impacto; corpo a corpo o golpe acerta o alvo selecionado dentro do alcance (+folga), sem cone/ângulo. Alvo morto, fora das regras de PvP/zona ou dono morto/saído: o
 * projétil em voo é descartado sem dano (ProjEnd hit:false) e o golpe não acontece. O cliente só manda a chave do alvo (t), nunca a posição do projétil. Habilidades (Q/W/E/D/R/F) não mudam.
 */
export type EstadoBasico = "sem_alvo" | "selecionado" | "perseguindo";
export type PassoBasico = "nada" | "andar" | "bater" | "esperar_recarga" | "soltar_alvo" | "parar_perseguicao";

export interface EntradaBasico {
  estado: EstadoBasico;
  alvoExiste: boolean; // o alvo ainda está no mundo, vivo e permitido (inimigo, ou jogador que as regras de PvP deixam ferir)
  distancia: number; // tiles até o alvo
  alcanceGolpe: number; // alcance do ataque básico da arma
  alcanceSelecao: number; // ALVO_ALCANCE
  recargaPronta: boolean;
  moveuAMao: boolean; // o jogador deu um comando de movimento neste instante
}

/** o que o cliente deve fazer neste quadro */
export function passoAtaqueBasico(e: EntradaBasico): PassoBasico {
  if (e.estado === "sem_alvo") return "nada";
  if (!e.alvoExiste || e.distancia > e.alcanceSelecao) return "soltar_alvo";
  if (e.estado === "selecionado") return "nada"; // seleção mantida, sem perseguir nem bater
  if (e.moveuAMao) return "parar_perseguicao";
  if (e.distancia > e.alcanceGolpe) return "andar";
  return e.recargaPronta ? "bater" : "esperar_recarga";
}

/** Espaço/botão do ataque básico: só vale com alvo existente (senão não faz nada: sem animação, projétil nem golpe) */
export function podeAtacarBasico(estado: EstadoBasico, alvoExiste: boolean): boolean {
  return estado !== "sem_alvo" && alvoExiste;
}

/** Raio (tiles) do foco automático no celular: curto, perto do alcance de combate (nunca menor que o golpe do personagem) */
export const FOCO_AUTO_RAIO = 6;

/**
 * Foco automático (toque): sem alvo já escolhido, escolhe o inimigo mais próximo dentro do raio curto.
 * `candidatos` = só inimigos hostis vivos. Retorna a chave do alvo ou "" se não houver ninguém perto.
 * Não rouba o foco: se `focoAtual` ainda é válido (vivo e dentro de `alcanceSelecao`), devolve ele.
 */
export function escolherFocoAuto(
  eu: { x: number; y: number },
  candidatos: { key: string; x: number; y: number }[],
  focoAtual: string,
  alcanceGolpe: number,
  alcanceSelecao: number,
): string {
  if (focoAtual && candidatos.some((c) => c.key === focoAtual && Math.hypot(c.x - eu.x, c.y - eu.y) <= alcanceSelecao)) return focoAtual;
  const raio = Math.max(FOCO_AUTO_RAIO, alcanceGolpe);
  let melhor = "", bd = Infinity;
  for (const c of candidatos) {
    const d = Math.hypot(c.x - eu.x, c.y - eu.y);
    if (d <= raio && d < bd) { melhor = c.key; bd = d; }
  }
  return melhor;
}
