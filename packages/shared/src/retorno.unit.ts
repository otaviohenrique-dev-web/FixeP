import "./index"; // ordem de carga normal do pacote
import { RETORNO_CANAL_S, RETORNO_RECARGA_S, custoRetorno } from "./retorno";

const check = (name: string, ok: boolean) => {
  if (!ok) throw new Error(`falhou: ${name}`);
  console.log(`ok: ${name}`);
};

check("canalização de 10 s", RETORNO_CANAL_S === 10);
check("recarga de 300 s", RETORNO_RECARGA_S === 300);
check("custo vazio e sem IP = base (20)", custoRetorno(0, 0) === 20);
check("custo 10 casas e IP 500 = 100", custoRetorno(10, 500) === 100);
check("custo 30 casas e IP 1200 = 230", custoRetorno(30, 1200) === 230);
check("mais itens custa mais", custoRetorno(12, 300) > custoRetorno(4, 300));
check("mais IP custa mais", custoRetorno(5, 900) > custoRetorno(5, 100));
check("valores inválidos viram 0 (não negativo)", custoRetorno(-3, -50) === 20 && custoRetorno(NaN, NaN) === 20);
