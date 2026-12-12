import type { ActionId, ActionModifier, ActionSlot, CharClass, SkillKey } from "./index";

/**
 * Variações de habilidade (C2.2). Cada uma das 4 habilidades de cada classe (Q, W, E e R) tem 3 variações,
 * que são modificadores sobre a ação base (ver resolveAction). O jogador escolhe UMA por habilidade, ou a base.
 *
 * Regra de desbloqueio (a escolha só existe quando a habilidade chega ao nível):
 *   Q (skill1) no nível 10 · W (skill2) no nível 20 · E (a skill da ARMA equipada) no nível 30.
 * Skills V2: o slot "e" substitui os antigos "skill3" e "ultimate" (que eram ações legadas, não a E da arma). Cada variação de E
 * diz qual ação modifica (`acao`); ela só vale quando a E da arma equipada é essa ação (as demais ficam guardadas, sem efeito).
 * Há UMA escolha de E por vez. R, D e F (peças) não têm variações.
 * Troca livre, sem custo e sem recarga, só dentro da cidade (zona segura). O servidor decide e grava.
 * Balanceamento: nenhuma variação muda o dano base mais que 25% (o teste variacoes.unit.ts confere).
 * Os textos ficam em skilltips.ts (VARIACAO_TEXT).
 */
export const VARIACAO_SLOTS = ["skill1", "skill2", "e"] as const;
export type VariacaoSlot = (typeof VARIACAO_SLOTS)[number];
export const VARIACAO_NIVEL: Record<VariacaoSlot, number> = { skill1: 10, skill2: 20, e: 30 };

export interface Variacao { id: string; classe: CharClass; slot: VariacaoSlot; /** chave da skill do pool da classe que a variação modifica (Q/W: a própria; E: a skill da arma, ex.: "ultimate", "w_redemoinho") */ acao: SkillKey; nome: string; mods: ActionModifier[] }
/** Escolha do personagem: habilidade -> id da variação. Sem a chave = base. */
export type EscolhasVariacao = Partial<Record<VariacaoSlot, string>>;

/** Uma variação = um modificador (só para o próprio slot) com o id da variação. */
const vr = (id: string, classe: CharClass, slot: VariacaoSlot, nome: string, add: ActionModifier["add"], acao: SkillKey = slot as ActionId): Variacao =>
  ({ id, classe, slot, acao, nome, mods: [{ id, slot: acao as ActionSlot, add }] });
/** Variação do E: modifica a skill `acao` (chave real da E da arma: "ultimate", "skill3", "w_redemoinho", "x_virote"...) quando ela é a E da arma equipada. */
const ve = (id: string, classe: CharClass, acao: SkillKey, nome: string, add: ActionModifier["add"]): Variacao => vr(id, classe, "e", nome, add, acao);

export const VARIACOES: Variacao[] = [
  // Guerreiro
  vr("w_inv_pesada", "warrior", "skill1", "Investida Pesada", { dmg: 2 }),
  vr("w_inv_veloz", "warrior", "skill1", "Investida Veloz", { cd: -1.5 }),
  vr("w_inv_atord", "warrior", "skill1", "Investida Atordoante", { stunS: 0.6 }),
  vr("w_cor_gelo", "warrior", "skill2", "Correntes de Gelo", { slowPct: 20, slowS: 2 }),
  vr("w_cor_pesada", "warrior", "skill2", "Correntes Pesadas", { dmg: 2 }),
  vr("w_cor_longa", "warrior", "skill2", "Correntes Longas", { rootS: 1.5 }),
  ve("w_col_sismo", "warrior", "ultimate", "Colosso Sísmico", { radius: 1.2 }),
  ve("w_col_pesado", "warrior", "ultimate", "Colosso Pesado", { dmg: 8 }),
  ve("w_col_agil", "warrior", "ultimate", "Colosso Ágil", { cd: -10 }),
  // Skills V2: variações MODESTAS (cada E recorrente de 24 a 30 s muda pouco: ~13% de dano, ~13% de recarga, +0,4 a +0,6 de raio, +2 s de marca).
  // Só valem com a arma da skill equipada (Espada Larga, Lâmina Rúnica, Espada de Uma Mão); nenhuma mexe em recurso, controle ou crítico.
  ve("w_red_amplo", "warrior", "w_redemoinho", "Redemoinho Amplo", { radius: 0.6 }),
  ve("w_red_cortante", "warrior", "w_redemoinho", "Redemoinho Cortante", { dmg: 4 }),
  ve("w_red_veloz", "warrior", "w_redemoinho", "Redemoinho Veloz", { cd: -3 }),
  ve("w_sen_pesada", "warrior", "w_sentenca", "Sentença Pesada", { dmg: 4 }),
  ve("w_sen_duradoura", "warrior", "w_sentenca", "Sentença Duradoura", { shredS: 2 }),
  ve("w_sen_veloz", "warrior", "w_sentenca", "Sentença Veloz", { cd: -4 }),
  ve("w_cru_pesado", "warrior", "w_cruzado", "Cruzado Pesado", { dmg: 3 }),
  ve("w_cru_amplo", "warrior", "w_cruzado", "Cruzado Amplo", { radius: 0.4 }),
  ve("w_cru_veloz", "warrior", "w_cruzado", "Cruzado Veloz", { cd: -3 }),
  // Arqueiro
  vr("a_per_gelada", "archer", "skill1", "Flecha Gelada", { slowPct: 20, slowS: 2 }),
  vr("a_per_pesada", "archer", "skill1", "Flecha Pesada", { dmg: 3 }),
  vr("a_per_veloz", "archer", "skill1", "Flecha Veloz", { cd: -1 }),
  vr("a_cil_explosiva", "archer", "skill2", "Cilada Explosiva", { dmg: 2, radius: 0.5 }),
  vr("a_cil_duradoura", "archer", "skill2", "Cilada Duradoura", { lifeS: 15 }),
  vr("a_cil_dupla", "archer", "skill2", "Cilada Dupla", { maxActive: 1 }),
  // E (V2): três variações MODESTAS por E de arma do Arqueiro (nenhum número muda mais de 25%): Arco Curto (Chuva), Arco Longo (Salva Final) e Besta (Virote)
  ve("a_chu_densa", "archer", "skill3", "Chuva Densa", { radius: 0.6 }), // 2,4 -> 3,0 tiles
  ve("a_chu_certeira", "archer", "skill3", "Chuva Certeira", { dmg: 3 }), // 26 -> 29
  ve("a_chu_frenetica", "archer", "skill3", "Chuva Frenética", { hasteAtkPct: 15, hasteS: 1 }), // 60% por 4 s -> 75% por 5 s (antes +30%/+3 s: valia mais que o dobro do dano da skill)
  ve("a_sal_pesada", "archer", "ultimate", "Salva Pesada", { dmg: 5 }), // 46 -> 51
  ve("a_sal_ampla", "archer", "ultimate", "Salva Ampla", { radius: 0.9 }), // 3,6 -> 4,5 tiles
  ve("a_sal_rapida", "archer", "ultimate", "Salva Rápida", { cd: -10 }), // 40 -> 30 s
  ve("a_vir_pesado", "archer", "x_virote", "Virote Pesado", { dmg: 5 }), // 48 -> 53
  ve("a_vir_estilhaco", "archer", "x_virote", "Virote Estilhaçante", { blast: 0.5 }), // explosão 2,6 -> 3,1 tiles
  ve("a_vir_agil", "archer", "x_virote", "Virote Ágil", { cd: -6 }), // 38 -> 32 s
  // Clérigo (o Q aqui é a Cura em Área: com a Cura Focada escolhida, a variação do Q não se aplica)
  vr("c_cur_abencoada", "cleric", "skill1", "Cura Abençoada", { heal: 4 }),
  vr("c_cur_serena", "cleric", "skill1", "Cura Serena", { guardPct: 10, guardS: 2 }),
  vr("c_cur_ampla", "cleric", "skill1", "Cura Ampla", { radius: 1.5 }),
  vr("c_com_firme", "cleric", "skill2", "Compressor Firme", { radius: 1 }),
  vr("c_com_atord", "cleric", "skill2", "Compressor Atordoante", { stunS: 0.6 }),
  vr("c_com_rapido", "cleric", "skill2", "Compressor Rápido", { cd: -3 }),
  // E do Clérigo (V2): uma por arma; só valem com a arma certa equipada. Todas modestas (≤ ~20% do valor base) e dentro das regras da base:
  // a proteção usa a MAIOR guarda ativa (não soma com Bênção/Escudo da Fé) e a cura do Martelo continua com o teto por uso.
  ve("c_jul_sagrado", "cleric", "skill3", "Julgamento Sagrado", { dmg: 5 }), // Cetro: 28 -> 33 de dano
  ve("c_jul_amplo", "cleric", "skill3", "Julgamento Amplo", { radius: 0.8 }), // 2,6 -> 3,4 tiles
  ve("c_jul_veloz", "cleric", "skill3", "Julgamento Veloz", { cd: -2 }), // 18 -> 16 s
  ve("c_luz_abundante", "cleric", "ultimate", "Luz Abundante", { heal: 16 }), // Cajado: 80 -> 96 de cura
  ve("c_luz_protetora", "cleric", "ultimate", "Luz Protetora", { guardPct: 10, guardS: 2 }), // guarda 25% por 4 s -> 35% por 6 s
  ve("c_luz_breve", "cleric", "ultimate", "Luz Breve", { cd: -10 }), // 45 -> 35 s
  ve("c_mar_pesado", "cleric", "cl_martelo", "Martelo Pesado", { dmg: 6 }), // Maça: 32 -> 38 de dano (a cura acompanha o dano causado)
  ve("c_mar_piedoso", "cleric", "cl_martelo", "Martelo Piedoso", { allyHealPct: 10 }), // cura de aliados: 50% -> 60% do dano causado (mesmo teto de alvos)
  ve("c_mar_veloz", "cleric", "cl_martelo", "Martelo Veloz", { cd: -4 }), // 26 -> 22 s
  // Mago
  vr("m_bol_chama", "mage", "skill1", "Chama Econômica", { cost: -6 }),
  vr("m_bol_pesada", "mage", "skill1", "Bola Pesada", { dmg: 4 }),
  vr("m_bol_veloz", "mage", "skill1", "Bola Veloz", { cd: -1 }),
  vr("m_rel_longo", "mage", "skill2", "Relâmpago Longo", { stunS: 0.4 }),
  vr("m_rel_concentrado", "mage", "skill2", "Raio Concentrado", { dmg: 4 }),
  vr("m_rel_veloz", "mage", "skill2", "Raio Veloz", { cd: -1.5 }),
  // E do Cajado Arcano: Chuva de Fogo (V2: impacto de 28 + zona de fogo de 4 s). Modestas: nenhuma mexe no controle (a Chuva não enraíza).
  // id histórico: o nome é "Fogo Econômico" (só custo); mantido para não invalidar escolhas salvas (ver skilltips)
  ve("m_chu_persistente", "mage", "skill3", "Fogo Econômico", { cost: -8 }),
  ve("m_chu_ampla", "mage", "skill3", "Chuva Ampla", { radius: 0.8 }),
  ve("m_chu_ardente", "mage", "skill3", "Chuva Ardente", { dmg: 5, zoneDmg: 4 }),
  // E do Orbe Instável: Meteoro. O Gélido alonga a raiz nos monstros (+1,5 s) e, em jogadores, de 1,5 s para 2 s (o teto do sistema).
  ve("m_met_pesado", "mage", "ultimate", "Meteoro Pesado", { dmg: 10 }),
  ve("m_met_gelido", "mage", "ultimate", "Meteoro Gélido", { rootS: 1.5, rootPvpS: 0.5 }),
  ve("m_met_veloz", "mage", "ultimate", "Meteoro Veloz", { cd: -10 }),
  // E da Varinha: Raio em Cadeia (V2). Modestas: o primeiro alvo leva até +10% e a proporção dos saltos (38/27/19) não muda.
  ve("m_cad_longa", "mage", "mg_chain", "Cadeia Longa", { radius: 1 }),
  ve("m_cad_forte", "mage", "mg_chain", "Cadeia Forte", { dmg: 4 }),
  ve("m_cad_veloz", "mage", "mg_chain", "Cadeia Veloz", { cd: -6 }),
];

/**
 * Migração das escolhas salvas antes das Skills V2: "skill3" (E) e "ultimate" (R) viram o slot "e". Se havia as duas, vale a
 * "ultimate" (a de nível maior). Ids que não existem mais (ex.: Escudo Firme/de Ferro/Provocador) caem para a base ao validar.
 */
export function migrarEscolhasLegadas(o: Record<string, unknown>): Record<string, unknown> {
  if (!("skill3" in o) && !("ultimate" in o)) return o;
  const { skill3, ultimate, ...resto } = o;
  if (resto.e === undefined) { const antigo = [ultimate, skill3].find((x) => typeof x === "string" && variacaoPorId(x)?.slot === "e"); if (antigo) resto.e = antigo; }
  return resto;
}

/** Variações de uma classe (as 3 de cada habilidade, na ordem do catálogo). */
export const variacoesDaClasse = (cls: CharClass): Variacao[] => VARIACOES.filter((v) => v.classe === cls);
export const variacaoPorId = (id: string): Variacao | undefined => VARIACOES.find((v) => v.id === id);
/** A habilidade já tem a escolha liberada neste nível? */
export const variacaoDesbloqueada = (slot: VariacaoSlot, level: number): boolean => level >= VARIACAO_NIVEL[slot];

/**
 * Lê a escolha guardada (JSON ou objeto) e fica só com o que vale para esta classe, esta habilidade e este nível.
 * O que não vale vira base: nada quebra se o banco tiver lixo.
 */
export function limparEscolhas(raw: unknown, cls: CharClass, level: number): EscolhasVariacao {
  let o: unknown = raw;
  if (typeof raw === "string") { try { o = JSON.parse(raw); } catch { o = null; } }
  const out: EscolhasVariacao = {};
  if (!o || typeof o !== "object") return out;
  o = migrarEscolhasLegadas(o as Record<string, unknown>);
  for (const s of VARIACAO_SLOTS) {
    const id = (o as Record<string, unknown>)[s];
    if (typeof id !== "string") continue;
    const v = variacaoPorId(id);
    if (v && v.classe === cls && v.slot === s && variacaoDesbloqueada(s, level)) out[s] = id;
  }
  return out;
}

/** Modificadores para resolveAction a partir das escolhas (já limpas por limparEscolhas). */
export function modificadoresDaEscolha(escolhas: EscolhasVariacao): ActionModifier[] {
  const mods: ActionModifier[] = [];
  for (const s of VARIACAO_SLOTS) {
    const v = escolhas[s] ? variacaoPorId(escolhas[s] as string) : undefined;
    if (v) mods.push(...v.mods);
  }
  return mods;
}
