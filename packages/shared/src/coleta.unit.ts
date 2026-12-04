import { MULTIPLICADOR_MONTARIA_GALOPE, RECURSOS_COLETA, VELOCIDADE_BASE_TILES_SEG, ZONAS_INICIAIS } from "./coleta";

const check = (name: string, ok: boolean) => {
  if (!ok) throw new Error(`falhou: ${name}`);
  console.log(`ok: ${name}`);
};

check("velocidade de travessia a pé", VELOCIDADE_BASE_TILES_SEG === 1.6);
check("multiplicador de montaria", MULTIPLICADOR_MONTARIA_GALOPE === 1.67);
check("catálogo possui recursos dos três tiers", [1, 2, 3].every(t => Object.values(RECURSOS_COLETA).some(r => r.tier === t)));
check("recursos exigem ferramenta compatível", Object.values(RECURSOS_COLETA).every(r => r.tierMinimoFerramenta === r.tier && r.tempoColetaMs >= 2500 && r.tempoColetaMs <= 5000));
check("rota inicial é linear e bidirecional", ZONAS_INICIAIS.zona_1.conexoesPermitidas.includes("brasalume") && ZONAS_INICIAIS.zona_2.conexoesPermitidas.includes("zona_3") && !ZONAS_INICIAIS.brasalume.conexoesPermitidas.includes("zona_2"));
check("zonas de risco derrubam apenas mochila", ZONAS_INICIAIS.zona_2.modoPvp === "pvp_drop_mochila" && ZONAS_INICIAIS.zona_3.modoPvp === "pvp_drop_mochila");
