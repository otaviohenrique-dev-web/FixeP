/**
 * Skills V2 do Arqueiro: parâmetros de balanceamento que precisam poder ser ajustados num só lugar depois dos testes 5×5
 * (docs/REVISAO_SKILLS_5X5.md). O resto das skills do Arqueiro fica em CLASS_SPECS.archer (index.ts).
 */

/**
 * Perfurar: vulnerabilidade (quebra de armadura) aplicada em JOGADORES, em % de dano recebido por todas as fontes. Monstros usam o
 * `shred` da própria ação (20%). Os dois são "maior efeito ativo, sem soma": vários Perfurar (ou Perfurar + Sentença Rúnica) não acumulam.
 * O documento V2 manda reavaliar para 15 depois dos testes 5×5: basta mudar este número (o balão e o servidor leem daqui).
 */
export const PERFURAR_SHRED_PVP_PCT = 20;
