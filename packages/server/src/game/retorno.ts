import { RETORNO_RECARGA_S } from "@frixep/shared";

/**
 * Recarga do retorno rápido à cidade (T), por personagem. Fica no servidor e em memória: sobrevive à reconexão
 * (o personagem sai e volta, a recarga continua), mas não sobrevive ao reinício do servidor.
 * Regra: a recarga começa quando a tentativa termina, concluída ou interrompida, e é sempre de RETORNO_RECARGA_S inteiros.
 * Interromper não encurta nem zera: reinicia a recarga por inteiro, como um uso completo.
 */
const fimRecarga = new Map<string, number>(); // charId -> fim da recarga (ms, relógio real)

/** a recarga começa agora (`agora` em ms): vale para conclusão e para interrupção */
export function marcarRecargaRetorno(charId: string, agora: number): void {
  fimRecarga.set(charId, agora + RETORNO_RECARGA_S * 1000);
}

/** quantos segundos faltam da recarga (0 = pronto) */
export function recargaRetornoRestanteS(charId: string, agora: number): number {
  return Math.max(0, ((fimRecarga.get(charId) ?? 0) - agora) / 1000);
}

/** só para os testes: esquece todos os personagens */
export function limparRecargasRetorno(): void {
  fimRecarga.clear();
}
