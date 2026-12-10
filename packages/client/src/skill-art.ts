/**
 * Arte das habilidades na HUD: imagens finais em assets/ui/skills/skill_<nome>.png (512 px, sem moldura: a borda é desenhada na HUD).
 * O arquivo é achado pelo nome da habilidade (campo `name` em shared/index.ts), sem acento e com sublinhado.
 */

/** Habilidades com arte própria: o arquivo é achado pelo nome (sem acento, sublinhado). Ao chegar a arte final de uma skill, basta
 *  mover o nome de ARTE_EMPRESTADA / sem entrada para cá e soltar o PNG em assets/ui/skills. */
const ARTE_PROPRIA = new Set([
  "Golpe", "Investida", "Correntes", "Queda do Colosso", "Flecha", "Perfurar", "Cilada", "Chuva", "Salva Final", "Raio", "Cura em Área",
  "Compressor de Ar", "Julgamento", "Luz Divina", "Cura Focada", "Dardo Arcano", "Bola de Fogo", "Relâmpago", "Chuva de Fogo", "Meteoro",
]);

/** ÚNICO lugar para trocar ícones provisórios: nome da skill → arquivo de OUTRA skill (sem skill_ nem .png) com tema parecido e que não
 *  aparece junto na barra. Skill que não está aqui nem em ARTE_PROPRIA mostra o placeholder (iniciais do nome) até a arte final chegar. */
const ARTE_EMPRESTADA: Record<string, string> = {
  "Escudo de Aço": "escudo_refletor", "Muralha Inabalável": "escudo_refletor", "Camuflagem": "escudo_refletor", "Escudo da Fé": "escudo_refletor", "Barreira Arcana": "escudo_refletor",
  "Sentença Rúnica": "queda_do_colosso",
  "Salto Sísmico": "esquiva", "Rolamento Longo": "esquiva", "Passo Fantasma": "esquiva", "Passo Sagrado": "esquiva", "Piscar": "esquiva",
  "Disparo de Aviso": "chuva", "Martelo Sagrado": "julgamento", "Raio em Cadeia": "raio",
};

const arquivo = (name: string): string | undefined => {
  if (ARTE_EMPRESTADA[name]) return ARTE_EMPRESTADA[name];
  if (!ARTE_PROPRIA.has(name)) return undefined;
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, "_");
};

/** caminho da imagem da habilidade, ou undefined se ainda é placeholder */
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
