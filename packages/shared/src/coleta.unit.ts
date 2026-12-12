import "./index"; // ordem de carga normal do pacote
import { MULTIPLICADOR_MONTARIA_GALOPE, RECURSOS_COLETA, VELOCIDADE_BASE_TILES_SEG, ZONAS_INICIAIS } from "./coleta";
import { ITEMS } from "./items";
import { GRAUS, PROFISSOES, PROFISSOES_LISTA, PROFISSAO_XP_MAX, ganharXpProfissao, nivelProfissao, tituloProfissao, xpValido } from "./profissoes";

const check = (name: string, ok: boolean) => {
  if (!ok) throw new Error(`falhou: ${name}`);
  console.log(`ok: ${name}`);
};

check("velocidade de travessia a pé", VELOCIDADE_BASE_TILES_SEG === 1.6);
check("multiplicador de montaria", MULTIPLICADOR_MONTARIA_GALOPE === 1.67);
check("catálogo possui recursos dos três tiers", [1, 2, 3].every(t => Object.values(RECURSOS_COLETA).some(r => r.tier === t)));
check("recursos exigem ferramenta da profissão", Object.values(RECURSOS_COLETA).every(r => r.ferramentaNecessaria === PROFISSOES[r.profissao].ferramenta && r.tempoColetaMs >= 2500 && r.tempoColetaMs <= 7000));
check("28 recursos: 24 materiais (4 profissões x 3 graus x 2) e 4 de mãos vazias", Object.keys(RECURSOS_COLETA).length === 28 && Object.values(RECURSOS_COLETA).filter(r => r.maoLivre).length === 4 && PROFISSOES_LISTA.every(p => [1, 2, 3].every(g => p.materiais.filter(m => m.grau === g).length === 2)));
check("os 28 itens existem, empilham e têm a raridade do grau", PROFISSOES_LISTA.every(p => [p.aMao, ...p.materiais].every(m => ITEMS[m.itemId]?.kind === "material" && ITEMS[m.itemId].stack === 99 && ITEMS[m.itemId].name === m.nome && ITEMS[m.itemId].rarity === GRAUS[m.grau].raridade)));
check("Ferro Bruto reaproveita o item antigo", RECURSOS_COLETA.ferro_bruto.itemDropId === "mat_ferro_bruto");
check("itens antigos de coleta continuam definidos", ["minerio_cobre", "tora_pinheiro", "folha_sangue"].every(id => !!ITEMS[id]));
check("graus altos são mais demorados, escassos e valem mais XP", [2, 3].every(g => { const a = GRAUS[(g - 1) as 1 | 2], b = GRAUS[g as 2 | 3]; return b.tempoColetaMs > a.tempoColetaMs && b.cargas < a.cargas && b.recargaTotalSegundos > a.recargaTotalSegundos && b.xp > a.xp; }));
check("recarga total: 5, 10 e 15 minutos", GRAUS[1].recargaTotalSegundos === 300 && GRAUS[2].recargaTotalSegundos === 600 && GRAUS[3].recargaTotalSegundos === 900);
check("níveis nos limiares", nivelProfissao(0) === 1 && nivelProfissao(299) === 1 && nivelProfissao(300) === 2 && nivelProfissao(1799) === 2 && nivelProfissao(1800) === 3 && nivelProfissao(999999) === 3);
check("ganho de XP avisa a subida uma vez e para no teto", ganharXpProfissao(290, 10).subiu === 2 && ganharXpProfissao(300, 10).subiu === null && ganharXpProfissao(PROFISSAO_XP_MAX, 80).xp === PROFISSAO_XP_MAX);
check("XP inválido vira zero", xpValido("x") === 0 && xpValido(-5) === 0);
check("títulos", tituloProfissao("mineracao", 3) === "Mestre do Subsolo" && tituloProfissao("esfolamento", 1) === "Retalhador");
check("rota inicial é linear e bidirecional", ZONAS_INICIAIS.zona_1.conexoesPermitidas.includes("brasalume") && ZONAS_INICIAIS.zona_2.conexoesPermitidas.includes("zona_3") && !ZONAS_INICIAIS.brasalume.conexoesPermitidas.includes("zona_2"));
check("zonas de risco derrubam apenas mochila", ZONAS_INICIAIS.zona_2.modoPvp === "pvp_drop_mochila" && ZONAS_INICIAIS.zona_3.modoPvp === "pvp_drop_mochila");
