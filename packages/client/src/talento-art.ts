import type { CharClass } from "@frixep/shared";
import { G } from "./skill-art";

/**
 * ÍCONES DOS TALENTOS E DOS RAMOS (ÚNICO lugar para trocar).
 * Todos são PROVISÓRIOS: desenho vetorial simples (viewBox 24x24, traço) escolhido por id do talento.
 * Ao chegar a arte final de um talento, solte o PNG em assets/ui/talentos/talento_<id>.png e coloque o id em TALENTO_ARTE_PROPRIA:
 * a imagem passa a valer no lugar do desenho. Os desenhos reaproveitam os glifos das skills (G) e acrescentam os próprios (GT).
 */
export const TALENTO_ARTE_PROPRIA = new Set<string>();

const GT = {
  peitoral: `<path d="M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3-2 2h-4z"/>`,
  espada: `<path d="M6 18l-2 2M8 16l-3-3M8 16L19 5V3h-2L6 14M13 11l3 3"/>`,
  coracao: `<path d="M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10z"/>`,
  coracaoCruz: `<path d="M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10z"/><path d="M12 9v6M9 12h6"/>`,
  coracaoEstrela: `<path d="M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10z"/><path d="M12 9l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>`,
  muralha: `<path d="M3 20V8h3v3h3V8h3v3h3V8h3v12z"/><path d="M3 20h18M9 20v-5h6v5"/>`,
  torre: `<path d="M6 21V9h12v12M6 9V4h3v2h2V4h2v2h2V4h3v5"/><path d="M10 21v-5h4v5"/>`,
  folego: `<path d="M12 4v8M12 12c-2 2-3 3-5 3a3 3 0 0 1-3-3c0-4 2-8 5-8 2 0 3 2 3 4zM12 12c2 2 3 3 5 3a3 3 0 0 0 3-3c0-4-2-8-5-8-2 0-3 2-3 4z"/>`,
  ampulheta: `<path d="M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9"/>`,
  infinito: `<path d="M12 12c-2-3-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1 6-4s4-4 6-4a4 4 0 0 1 0 8c-2 0-4-1-6-4z"/>`,
  pontaSeta: `<path d="M12 2l4 7-4 2-4-2z"/><path d="M12 11v11M9 20l3 2 3-2"/>`,
  trilha: `<path d="M3 19c4-1 3-6 7-6s3-6 8-7" stroke-dasharray="2 3"/><circle cx="19" cy="5" r="1.5"/>`,
  presa: `<path d="M6 4c0 7 2 12 6 17 4-5 6-10 6-17-4 2-8 2-12 0z"/>`,
  couro: `<path d="M5 6l4-2 3 2 3-2 4 2-1 5 2 3-3 2-1 5H9l-1-5-3-2 2-3z"/>`,
  lua: `<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>`,
  tenda: `<path d="M3 20L12 4l9 16z"/><path d="M12 4v16M9 20l3-6 3 6"/>`,
  fluxo: `<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>`,
  graca: `<ellipse cx="12" cy="5" rx="5" ry="2"/><path d="M12 9v12M7 13h10"/>`,
  guardiao: `<path d="M5 15a7 7 0 0 1 14 0v3H5z"/><path d="M9 18v-4h6v4"/>`,
  egide: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>`,
  frasco: `<path d="M9 3h6M10 3v5l-5 10a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3"/><path d="M7 15h10"/>`,
  tempestade: `<path d="M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.5-1A4 4 0 0 1 17 15z"/><path d="M12 12l-2 4h3l-2 4"/>`,
  escudoRuna: `<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v8M9.5 10.5l5 3"/>`,
  balanca: `<path d="M12 4v16M6 20h12M5 8h14"/><path d="M5 8l-2 6h4zM19 8l-2 6h4z"/>`,
  arco: `<path d="M6 3c8 3 8 15 0 18M6 3v18M6 12h14M17 9l3 3-3 3"/>`,
  folhas: `<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19l9-9"/>`,
  estrela: `<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>`,
} as const;
const GLIFOS: Record<string, string> = { ...G, ...GT };

/** id do talento → desenho provisório */
export const TALENTO_ICONE: Record<string, string> = {
  // Guerreiro
  g_cou_vida: "peitoral", g_cou_arm: "escudo", g_cou_cura: "coracaoPulso", g_cou_muralha: "muralha",
  g_fur_dano: "espada", g_fur_crit: "gota", g_fur_recarga: "raioPe", g_fur_carnif: "laminasX",
  g_dis_mana: "folego", g_dis_vida: "coracao", g_dis_recarga: "ampulheta", g_dis_tenac: "ancora",
  // Arqueiro
  a_pre_dano: "alvoSeta", a_pre_crit: "olhoMira", a_pre_recarga: "tresSetas", a_pre_ponta: "pontaSeta",
  a_cac_vida: "pegadas", a_cac_recarga: "armadilha", a_cac_dano: "trilha", a_cac_presa: "presa",
  a_sob_arm: "couro", a_sob_mana: "folego", a_sob_cura: "lua", a_sob_abrigo: "tenda",
  // Clérigo
  c_dev_cura: "cruzCura", c_dev_mana: "maos", c_dev_cura2: "fluxo", c_dev_graca: "graca",
  c_pro_arm: "escudoCruz", c_pro_vida: "coracaoCruz", c_pro_arm2: "guardiao", c_pro_aegis: "egide",
  c_luz_dano: "chama", c_luz_crit: "olho", c_luz_recarga: "rolo", c_luz_julg: "martelo",
  // Mago
  m_arc_dano: "brilho", m_arc_mana: "frasco", m_arc_crit: "ondaChoque", m_arc_tempest: "tempestade",
  m_con_recarga: "cristal", m_con_mana: "sol", m_con_cura: "gota", m_con_ciclo: "infinito",
  m_bar_vida: "coracaoEstrela", m_bar_arm: "bolha", m_bar_arm2: "escudoRuna", m_bar_fort: "torre",
};

/** ícone de cada ramo (classe:índice) para o estandarte */
export const RAMO_ICONE: Record<CharClass, [string, string, string]> = {
  warrior: ["peitoral", "chama", "balanca"],
  archer: ["alvoSeta", "arco", "folhas"],
  cleric: ["maos", "escudoCruz", "sol"],
  mage: ["estrela", "cristal", "bolha"],
} as Record<CharClass, [string, string, string]>;

export const talentoProvisorio = (id: string): boolean => !TALENTO_ARTE_PROPRIA.has(id);

const svg = (g: string | undefined) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLIFOS[g ?? "rosa"] ?? G.rosa}</svg>`;

/** HTML do ícone do talento (imagem final se existir; senão o desenho provisório, na cor do texto atual) */
export function talentoIconeHtml(id: string): string {
  if (TALENTO_ARTE_PROPRIA.has(id)) return `<img src="/assets/ui/talentos/talento_${id}.png" alt="" draggable="false">`;
  return svg(TALENTO_ICONE[id]);
}
export const ramoIconeHtml = (cls: CharClass, ramo: number): string => svg(RAMO_ICONE[cls]?.[ramo]);
