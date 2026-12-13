/**
 * Arte das habilidades na HUD: imagens finais em assets/ui/skills/skill_<nome>.png (512 px, sem moldura: a borda é desenhada na HUD).
 * O arquivo é achado pelo nome da habilidade (campo `name` em shared/index.ts), sem acento e com sublinhado.
 */

/** Habilidades com arte própria: o arquivo é achado pelo nome (sem acento, sublinhado). Ao chegar a arte final de uma skill, basta
 *  mover o nome para cá e soltar o PNG em assets/ui/skills. */
export const ARTE_PROPRIA = new Set([
  "Golpe", "Investida", "Correntes", "Queda do Colosso", "Flecha", "Perfurar", "Cilada", "Chuva", "Salva Final", "Raio", "Cura em Área",
  "Compressor de Ar", "Julgamento", "Luz Divina", "Cura Focada", "Dardo Arcano", "Bola de Fogo", "Relâmpago", "Chuva de Fogo", "Meteoro",
  "Âncora Santa", "Armadilha Veloz", "Aura de Coragem", "Barreira Arcana", "Bênção", "Cobertura de Folhas", "Concentração", "Duplo Arcano", "Escudo da Fé", "Escudo de Gelo", "Estrepes", "Flecha de Rede", "Impulso Arcano", "Martelo Sagrado", "Mente Clara", "Nova Arcana", "Passo Fantasma", "Passo Sagrado", "Pés Alados", "Piscar", "Prece de Mana", "Prece Rápida", "Purificar", "Raio em Cadeia", "Rajada Rápida", "Rastro Gélido", "Rolamento Longo", "Tiro Certeiro", "Brado de Guerra", "Cura de Emergência", "Disparo de Aviso", "Foco de Batalha", "Fúria Sanguinária", "Golpe Cruzado", "Grito de Guerra", "Muralha Inabalável", "Olhar Aterrador", "Olhar de Águia", "Passada Veloz", "Pisão Repulsor", "Redemoinho de Lâminas", "Salto Sísmico", "Sentença Rúnica", "Virote Explosivo",
]);

/**
 * ÍCONES PROVISÓRIOS (ÚNICO lugar para trocar): nome da skill → desenho vetorial simples (viewBox 24x24, traço) + cor.
 * Cada skill sem arte final tem um par desenho/cor próprio (nada de iniciais). Ao chegar a arte final, mova o nome para
 * ARTE_PROPRIA e solte o PNG em assets/ui/skills: a imagem passa a valer no lugar do desenho.
 */
export const G = {
  escudo: `<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>`,
  escudoCruz: `<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v8M8.5 11.5h7"/>`,
  escudoGota: `<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8c2 3 2.5 4 2.5 5a2.5 2.5 0 0 1-5 0c0-1 .5-2 2.5-5z"/>`,
  cruzCura: `<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/>`,
  coracaoPulso: `<path d="M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10z"/><path d="M6 12h3l1.5-3 2 5 1.5-2H18"/>`,
  redemoinho: `<path d="M12 12a2 2 0 1 1 2-2c0 3-3 5-6 4s-4-5-1-8 9-2 10 3-3 9-8 9"/>`,
  runa: `<circle cx="12" cy="12" r="8"/><path d="M12 6v12M9 9l6 6M15 9l-3 3"/>`,
  laminasX: `<path d="M5 5l14 14M19 5L5 19"/><path d="M4 8l4-4M16 4l4 4"/>`,
  megafone: `<path d="M4 10v4h3l7 5V5L7 10z"/><path d="M17 9c1.5 1.5 1.5 4.5 0 6M19.5 6.5c3 3 3 8 0 11"/>`,
  olho: `<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>`,
  olhoMira: `<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h0"/>`,
  olhoRaios: `<path d="M3 13s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z"/><circle cx="12" cy="13" r="2.5"/><path d="M12 2v3M5 4l2 2.5M19 4l-2 2.5"/>`,
  espadaRaios: `<path d="M5 19L16 8l3-3-1 4-11 11z"/><path d="M14 3l1 3M21 10l-3-1M18 3l-1 2"/>`,
  gota: `<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9 14a3 3 0 0 0 3 3"/>`,
  setaArco: `<path d="M4 18c4-8 9-12 16-12"/><path d="M16 4l4 2-2 4"/><path d="M4 14v4h4"/>`,
  botaVento: `<path d="M8 4h5v9l6 3v4H8z"/><path d="M2 9h4M3 13h3M2 17h4"/>`,
  ondaChoque: `<path d="M4 20h16"/><path d="M12 18v-4"/><path d="M6 16a6 6 0 0 1 12 0"/><path d="M3 14a9 9 0 0 1 18 0"/>`,
  explosao: `<path d="M12 2l2 6 6-3-3 6 5 2-6 2 2 7-6-4-6 4 2-7-6-2 5-2-3-6 6 3z"/>`,
  rede: `<path d="M4 4l16 16M20 4L4 20M12 2v20M2 12h20"/><circle cx="12" cy="12" r="8"/>`,
  alvoSeta: `<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v6M12 17v6"/>`,
  tresSetas: `<path d="M3 7h14M3 12h17M3 17h14"/><path d="M15 4l3 3-3 3M17 9l3 3-3 3M15 14l3 3-3 3"/>`,
  folha: `<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19l9-9"/>`,
  rolo: `<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/>`,
  fantasma: `<path d="M6 20V10a6 6 0 0 1 12 0v10l-2-2-2 2-2-2-2 2-2-2z"/><circle cx="10" cy="11" r="1"/><circle cx="14" cy="11" r="1"/>`,
  estrepes: `<path d="M4 18l3-5 3 5zM10 18l3-5 3 5zM15 12l2.5-4 2.5 4z"/><path d="M2 20h20"/>`,
  martelo: `<path d="M5 6h10v5H5z"/><path d="M10 11v10"/><path d="M17 4l3-1M17 9l3 1"/>`,
  maos: `<path d="M4 20c0-6 2-9 4-11l2 2-1 5"/><path d="M20 20c0-6-2-9-4-11l-2 2 1 5"/><path d="M12 3v4M9 5l1.5 1.5M15 5l-1.5 1.5"/>`,
  sol: `<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>`,
  chama: `<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3 0-5 1-8z"/>`,
  brilho: `<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>`,
  asas: `<path d="M12 14c-3-6-7-8-10-8 1 5 4 8 10 8z"/><path d="M12 14c3-6 7-8 10-8-1 5-4 8-10 8z"/><path d="M12 14v6"/>`,
  ancora: `<circle cx="12" cy="5" r="2"/><path d="M12 7v13M8 10h8M4 14c0 4 4 6 8 6s8-2 8-6"/>`,
  pegadas: `<path d="M7 4c2 0 3 2 3 4s-1 4-3 4-3-2-3-4 1-4 3-4z"/><path d="M16 11c2 0 3 2 3 4s-1 4-3 4-3-2-3-4 1-4 3-4z"/><path d="M14 4l3-1M21 12l1-2"/>`,
  raioCadeia: `<path d="M3 6l5 3-2 3 5 2-2 3 5 2"/><circle cx="4" cy="5" r="1.5"/><circle cx="12" cy="13" r="1.5"/><circle cx="19" cy="20" r="1.5"/>`,
  cristal: `<path d="M12 2l6 7-6 13-6-13z"/><path d="M6 9h12M12 2v20"/>`,
  bolha: `<circle cx="12" cy="12" r="9"/><path d="M8 8a5 5 0 0 1 4-2"/>`,
  relogio: `<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>`,
  anel: `<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" stroke-dasharray="3 2"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>`,
  duplo: `<path d="M5 5h9v9H5z"/><path d="M10 10h9v9h-9z"/>`,
  piscar: `<circle cx="6" cy="16" r="2" stroke-dasharray="2 2"/><circle cx="18" cy="8" r="3"/><path d="M8 14l7-5"/>`,
  floco: `<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="M9 3l3 2 3-2M9 21l3-2 3 2"/>`,
  raioPe: `<path d="M13 2L5 13h6l-1 9 8-12h-6z"/>`,
  armadilha: `<path d="M3 16h18M5 16l2-6 2 6 2-6 2 6 2-6 2 6 2-6"/>`,
  rosa: `<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>`,
};
type Glifo = keyof typeof G;
export const SKILL_ICONE: Record<string, { g: Glifo; cor: string }> = {
  // comum (peitoral de todas as classes)
  "Cura de Emergência": { g: "coracaoPulso", cor: "#7fe08a" },
  // Guerreiro
  "Escudo de Aço": { g: "escudo", cor: "#b8c4d4" }, "Redemoinho de Lâminas": { g: "redemoinho", cor: "#e0a25a" }, "Sentença Rúnica": { g: "runa", cor: "#9ec0ff" },
  "Golpe Cruzado": { g: "laminasX", cor: "#ff9a6a" }, "Brado de Guerra": { g: "megafone", cor: "#ffb347" }, "Olhar Aterrador": { g: "olhoRaios", cor: "#c58bff" },
  "Foco de Batalha": { g: "espadaRaios", cor: "#ffd36a" }, "Fúria Sanguinária": { g: "gota", cor: "#ff5a5a" }, "Salto Sísmico": { g: "setaArco", cor: "#d9a066" },
  "Passada Veloz": { g: "botaVento", cor: "#8fd3ff" }, "Pisão Repulsor": { g: "ondaChoque", cor: "#e6c27a" },
  "Grito de Guerra": { g: "megafone", cor: "#ff7a4a" }, "Muralha Inabalável": { g: "escudoCruz", cor: "#9fb4cf" }, "Pisão": { g: "ondaChoque", cor: "#c9a36a" },
  // Arqueiro
  "Virote Explosivo": { g: "explosao", cor: "#ff8a3d" }, "Olhar de Águia": { g: "olhoMira", cor: "#ffe08a" }, "Flecha de Rede": { g: "rede", cor: "#b9e27a" },
  "Disparo de Aviso": { g: "alvoSeta", cor: "#ffd25a" }, "Rajada Rápida": { g: "tresSetas", cor: "#9be86f" }, "Cobertura de Folhas": { g: "folha", cor: "#6fcf6f" },
  "Rolamento Longo": { g: "rolo", cor: "#a9d6ff" }, "Passo Fantasma": { g: "fantasma", cor: "#cfd8ff" }, "Estrepes": { g: "estrepes", cor: "#c8b07a" },
  "Marca do Caçador": { g: "alvoSeta", cor: "#ff7a7a" }, "Tiro Certeiro": { g: "alvoSeta", cor: "#ffffff" }, "Armadilha Veloz": { g: "armadilha", cor: "#c8b07a" },
  // Clérigo
  "Martelo Sagrado": { g: "martelo", cor: "#ffe28a" }, "Bênção": { g: "maos", cor: "#fff1b0" }, "Prece de Mana": { g: "sol", cor: "#7cc4ff" },
  "Aura de Coragem": { g: "chama", cor: "#ffb85a" }, "Purificar": { g: "brilho", cor: "#e8f6ff" }, "Escudo da Fé": { g: "escudoCruz", cor: "#ffe9a0" },
  "Passo Sagrado": { g: "pegadas", cor: "#fff1b0" }, "Pés Alados": { g: "asas", cor: "#bfe8ff" }, "Âncora Santa": { g: "ancora", cor: "#d6c48a" },
  "Prece Rápida": { g: "cruzCura", cor: "#ffe28a" },
  // Mago
  "Raio em Cadeia": { g: "raioCadeia", cor: "#9fd4ff" }, "Concentração": { g: "cristal", cor: "#7c9cff" }, "Barreira Arcana": { g: "bolha", cor: "#b48cff" },
  "Mente Clara": { g: "relogio", cor: "#d0b8ff" }, "Nova Arcana": { g: "anel", cor: "#c070ff" }, "Duplo Arcano": { g: "duplo", cor: "#e09aff" },
  "Piscar": { g: "piscar", cor: "#a0a0ff" }, "Rastro Gélido": { g: "floco", cor: "#9fe8ff" }, "Impulso Arcano": { g: "raioPe", cor: "#d58cff" },
  "Escudo de Gelo": { g: "escudoGota", cor: "#9fe8ff" },
};

/** SVG do ícone provisório da skill (desenho próprio; sem entrada: uma rosa dos ventos neutra). */
export function skillIconeSvg(name: string): string {
  const i = SKILL_ICONE[name] ?? { g: "rosa" as Glifo, cor: "#d8c690" };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${i.cor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[i.g]}</svg>`;
}

/** Silhueta da peça (elmo, peitoral, botas) ou da arma para o slot vazio (sem a peça equipada). */
export const SILHUETA_SLOT: Record<string, string> = {
  e: `<path d="M5 19L17 7l2-2v3L7 20z"/><path d="M4 16l4 4"/>`,
  d: `<path d="M5 15a7 7 0 0 1 14 0v3H5z"/><path d="M9 18v-4h6v4"/>`,
  r: `<path d="M7 4l-4 3 2 4 2-1v10h10V10l2 1 2-4-4-3-2 2h-6z"/>`,
  f: `<path d="M8 3h5v10l6 3v4H8z"/>`,
};

const arquivo = (name: string): string | undefined => {
  if (!ARTE_PROPRIA.has(name)) return undefined;
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, "_");
};

/** caminho da imagem da habilidade, ou undefined se ainda é placeholder (aí a HUD desenha skillIconeSvg) */
export function skillImage(name: string): string | undefined {
  const f = arquivo(name);
  return f ? `/assets/ui/skills/skill_${f}.png` : undefined;
}

/** a skill ainda não tem arte final (placeholder ou arte emprestada de outra skill)? */
export const skillProvisoria = (name: string): boolean => !ARTE_PROPRIA.has(name);

/** iniciais do nome para o placeholder (até 2 letras, ignora "de/da/do") */
export function skillIniciais(name: string): string {
  const w = name.split(/\s+/).filter((p) => p.length > 2);
  return (w.length ? w : [name]).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

/** cor da borda por tipo (só o Clérigo tem categorias): dano dourado/luz, cura dourado/verde, controle azul claro */
export function skillCategory(name: string): "dano" | "cura" | "controle" | undefined {
  switch (name) {
    case "Raio":
    case "Julgamento":
      return "dano";
    case "Cura em Área":
    case "Cura Focada":
    case "Luz Divina":
      return "cura";
    case "Compressor de Ar":
      return "controle";
    default:
      return undefined;
  }
}
