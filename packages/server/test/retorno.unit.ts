import "../../shared/src/index"; // ordem de carga normal do pacote
import { RETORNO_CANAL_S, RETORNO_RECARGA_S, custoRetorno } from "@frixep/shared";
import { marcarRecargaRetorno, recargaRetornoRestanteS, limparRecargasRetorno } from "../src/game/retorno";

const check = (name: string, ok: boolean) => {
  if (!ok) throw new Error(`falhou: ${name}`);
  console.log(`ok: ${name}`);
};

// custo: mais itens e mais IP custam mais; valores de referência (ver PR)
check("custo de referência: 10 casas e IP 500 = 100", custoRetorno(10, 500) === 100);
check("custo de referência: mochila vazia sem IP = 20", custoRetorno(0, 0) === 20);
check("custo cresce com as casas ocupadas", custoRetorno(20, 400) > custoRetorno(10, 400));
check("custo cresce com o IP", custoRetorno(10, 900) > custoRetorno(10, 300));

// canalização: 10 s
check("canalização dura 10 s", RETORNO_CANAL_S === 10);

// recarga de 300 s começa na conclusão
const alice = "char-alice";
limparRecargasRetorno();
check("sem uso anterior, pronto", recargaRetornoRestanteS(alice, 0) === 0);
marcarRecargaRetorno(alice, 0); // conclusão em t = 0
check("após concluir, recarga cheia de 300 s", recargaRetornoRestanteS(alice, 0) === RETORNO_RECARGA_S);
check("passados 100 s, faltam 200 s", recargaRetornoRestanteS(alice, 100_000) === 200);
check("passados 300 s, pronto", recargaRetornoRestanteS(alice, 300_000) === 0);

// interrupção aos 4 s reinicia a recarga por inteiro (não "continua" de onde estava)
const bob = "char-bob";
marcarRecargaRetorno(bob, 4_000);
check("interrupção aos 4 s: recarga volta a 300 s inteiros", recargaRetornoRestanteS(bob, 4_000) === RETORNO_RECARGA_S);
check("interrupção: ainda faltam 296 s em t = 8 s", recargaRetornoRestanteS(bob, 8_000) === 296);
check("interrupção não zera a recarga antes do tempo", recargaRetornoRestanteS(bob, 100_000) > 0);

// personagens independentes
check("recarga de um não afeta o outro", recargaRetornoRestanteS("char-carol", 4_000) === 0);
limparRecargasRetorno();
