import type { CharClass } from "./index";
import { ARMA_E } from "./slots";
import { VARIACOES } from "./variacoes";
import { WEAPON_TYPES } from "./items";
import type { BuildSim, Cenario } from "./simulador_builds";

/**
 * Builds recomendadas de docs/REVISAO_SKILLS_5X5.md ("Conjuntos recomendados para testar"): 4 por classe (PvE solo, PvE em grupo, PvP solo, PvP 5x5),
 * mais as alternativas de Q do Clérigo (Cura Focada). A coluna `foco` diz para que cenário a build foi desenhada. Só chaves reais de OPCOES_PECA e ARMA_E.
 */
export interface BuildRec extends BuildSim { foco: string; cenarioBase?: Cenario }
const b = (id: string, cls: CharClass, nome: string, arma: string, d: string, r: string, f: string, extra: Partial<BuildSim> = {}, foco = ""): BuildRec => ({ id, cls, nome, arma, d, r, f, foco, ...extra });

export const BUILDS_RECOMENDADAS: BuildRec[] = [
  b("war_solo", "warrior", "Guerreiro PvE solo", "espada_larga", "w_foco", "pc_emergencia", "w_passada", {}, "PvE solo"),
  b("war_grupo", "warrior", "Guerreiro PvE grupo", "espada_1m", "w_brado", "skill3", "w_pisao", { offhand: "escudo_guerra" }, "PvE grupo / chefe"),
  b("war_pvp1", "warrior", "Guerreiro PvP solo", "espada_1m", "w_olhar", "skill3", "w_passada", { offhand: "adaga_sombria" }, "PvP 1x1"),
  b("war_pvp5", "warrior", "Guerreiro PvP 5x5", "montante", "w_olhar", "skill3", "w_salto", {}, "PvP 5x5"),
  b("arc_solo", "archer", "Arqueiro PvE solo", "arco_curto", "x_olhar_aguia", "pc_emergencia", "x_rolamento", { offhand: "aljava" }, "PvE solo"),
  b("arc_grupo", "archer", "Arqueiro PvE grupo", "arco_longo", "x_olhar_aguia", "x_rajada", "x_estrepes", {}, "PvE grupo / chefe"),
  b("arc_pvp1", "archer", "Arqueiro PvP solo", "besta", "x_rede", "x_cobertura_folhas", "x_passo", { offhand: "aljava" }, "PvP 1x1"),
  b("arc_pvp5", "archer", "Arqueiro PvP 5x5", "arco_longo", "x_aviso", "x_cobertura_folhas", "x_rolamento", {}, "PvP 5x5"),
  b("cle_solo", "cleric", "Clérigo PvE solo", "cetro", "cl_prece_mana", "pc_emergencia", "cl_passo", { offhand: "relicario", qMode: 0 }, "PvE solo"),
  b("cle_grupo", "cleric", "Clérigo PvE grupo (Q Focada)", "cajado_sagrado", "cl_bencao", "cl_escudo_fe", "cl_passo", { qMode: 1 }, "PvE grupo / chefe"),
  b("cle_grupo_area", "cleric", "Clérigo PvE grupo (Q Área)", "cajado_sagrado", "cl_bencao", "cl_escudo_fe", "cl_passo", { qMode: 0 }, "alternativa de Q"),
  b("cle_pvp1", "cleric", "Clérigo PvP solo", "cetro", "cl_prece_mana", "cl_purificar", "cl_ancora", { offhand: "escudo_sagrado", qMode: 0 }, "PvP 1x1"),
  b("cle_pvp5", "cleric", "Clérigo PvP 5x5 (Q Área)", "cajado_sagrado", "cl_bencao", "cl_purificar", "cl_pes_alados", { qMode: 0 }, "PvP 5x5"),
  b("cle_pvp5_foc", "cleric", "Clérigo PvP 5x5 (Q Focada)", "cajado_sagrado", "cl_bencao", "cl_purificar", "cl_pes_alados", { qMode: 1 }, "alternativa de Q"),
  b("mag_solo", "mage", "Mago PvE solo", "varinha", "mg_focus", "pc_emergencia", "mg_blink", { offhand: "tomo_arcano" }, "PvE solo"),
  b("mag_grupo", "mage", "Mago PvE grupo", "cajado_arcano", "mg_clear", "mg_double", "mg_trail", {}, "PvE grupo / chefe"),
  b("mag_pvp1", "mage", "Mago PvP solo", "varinha", "mg_barrier", "mg_nova", "mg_blink", { offhand: "orbe_flutuante" }, "PvP 1x1"),
  b("mag_pvp5", "mage", "Mago PvP 5x5", "orbe_instavel", "mg_barrier", "mg_nova", "mg_blink", {}, "PvP 5x5"),
];

/** Peças D/R/F neutras (iguais para todas as armas da classe), usadas para comparar as armas (E) entre si. */
const NEUTRO: Record<CharClass, { d: string; r: string; f: string; arma: string }> = {
  warrior: { d: "w_foco", r: "pc_emergencia", f: "w_passada", arma: "espada_larga" },
  archer: { d: "x_olhar_aguia", r: "pc_emergencia", f: "x_rolamento", arma: "arco_curto" },
  cleric: { d: "cl_prece_mana", r: "pc_emergencia", f: "cl_passo", arma: "cetro" },
  mage: { d: "mg_focus", r: "pc_emergencia", f: "mg_blink", arma: "varinha" },
};

/** Uma build neutra por arma de cada classe (sem mão secundária, sem variação): compara só a E (e o kit) da arma. */
export function buildsNeutrasPorArma(cls: CharClass): BuildSim[] {
  const n = NEUTRO[cls];
  return Object.keys(ARMA_E).filter((w) => WEAPON_TYPES[w].cls === cls).map((arma) => ({ id: `${cls}_neutra_${arma}`, cls, nome: `${WEAPON_TYPES[arma].name} (neutra)`, arma, d: n.d, r: n.r, f: n.f }));
}

export interface VarTeste { variacaoId: string; nome: string; slot: "skill1" | "skill2" | "e"; base: BuildSim; comVariacao: BuildSim }
/** Todas as variações (Q, W e E por arma), cada uma contra a mesma build sem variação. Variações de E usam a build neutra da arma que tem aquela E. */
export function testesDeVariacao(cls: CharClass): VarTeste[] {
  const n = NEUTRO[cls];
  const out: VarTeste[] = [];
  for (const v of VARIACOES.filter((x) => x.classe === cls)) {
    const arma = v.slot === "e" ? Object.keys(ARMA_E).find((w) => WEAPON_TYPES[w].cls === cls && ARMA_E[w].skill === v.acao) : n.arma;
    if (!arma) continue;
    const base: BuildSim = { id: `${cls}_var_base_${arma}`, cls, nome: `${arma} base`, arma, d: n.d, r: n.r, f: n.f };
    out.push({ variacaoId: v.id, nome: v.nome, slot: v.slot, base, comVariacao: { ...base, id: `${base.id}_${v.id}`, nome: v.nome, variacoes: { [v.slot]: v.id } } });
    if (cls === "cleric" && v.slot === "skill1") { // com a Cura Focada escolhida a variação do Q (feita para a Cura em Área) não deveria valer: confere se ela é inerte
      const bf: BuildSim = { ...base, id: `${base.id}_focada`, qMode: 1 };
      out.push({ variacaoId: v.id, nome: `${v.nome} (com Q Focada)`, slot: v.slot, base: bf, comVariacao: { ...bf, id: `${bf.id}_${v.id}`, nome: v.nome, variacoes: { [v.slot]: v.id } } });
    }
  }
  return out;
}
