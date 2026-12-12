// Gera docs/SKILLS_CATALOGO.md a partir dos DADOS reais (ActionDef + skilltips + skill-art). Uso (raiz): npx tsx scripts/gen-skills-catalogo.ts
import { classAction, GEAR_CLASSES, OPCOES_PECA, ARMA_E, WEAPON_TYPES, SLOT_FIXO, SKILL_TEXT, skillTooltip, CLASS_DEFS, SLOT_PECA_NOME, type CharClass } from "@frixep/shared";
import { ARTE_PROPRIA, skillImage } from "../packages/client/src/skill-art";
import { writeFileSync } from "node:fs";

const BASE = "pixel art 64x64, fundo transparente, estilo fantasia sombria, um único objeto/efeito central, sem texto, sem moldura, sem dithering, até 32 cores: ";
/** Prompt de imagem por skill (chave = nome da skill). */
const P: Record<string, string> = {
  "Golpe": "espada de aço em corte diagonal, com um rastro de luz prateado",
  "Investida": "escudo de aço avançando com rastro de poeira e faíscas",
  "Correntes": "correntes de ferro brotando do chão e se enrolando",
  "Queda do Colosso": "punho gigante de pedra e aço desabando do alto com ondas de impacto",
  "Redemoinho de Lâminas": "espada larga girando em círculo, rastro de aço em espiral",
  "Sentença Rúnica": "selo rúnico azul brilhante gravado no chão, com uma espada de runas",
  "Golpe Cruzado": "duas lâminas em X com faíscas laranja no cruzamento",
  "Brado de Guerra": "chifre de guerra soando, ondas sonoras douradas",
  "Olhar Aterrador": "olho vermelho-roxo ameaçador com raios de pavor",
  "Foco de Batalha": "espada com lâmina envolta em raios dourados rápidos",
  "Cura de Emergência": "coração verde com pulso de vida e brilho de cura",
  "Escudo de Aço": "escudo de aço polido com aura de provocação vermelha",
  "Fúria Sanguinária": "gota de sangue vermelha em chamas, dentes cerrados",
  "Salto Sísmico": "bota pesada saltando, rachadura de terra e poeira no impacto",
  "Passada Veloz": "bota de couro com linhas de vento de velocidade",
  "Pisão Repulsor": "bota de aço pisando, onda de choque circular empurrando pedras",
  "Flecha": "flecha simples de madeira com ponta de aço em movimento",
  "Perfurar": "flecha veloz atravessando vários alvos, ponta brilhante rachando armadura",
  "Cilada": "armadilha de dentes de ferro aberta no chão",
  "Salva Final": "chuva densa de flechas caindo de um céu escuro",
  "Chuva": "grupo de flechas caindo em arco, com marca de área no chão",
  "Virote Explosivo": "virote de besta com ponta de pólvora explodindo em laranja",
  "Olhar de Águia": "olho de águia dourado com mira ao centro",
  "Flecha de Rede": "flecha com rede de cordas abrindo e prendendo",
  "Disparo de Aviso": "flecha com ponta de sino/estrondo e anel de choque amarelo",
  "Rajada Rápida": "três flechas em sequência com rastros de velocidade verdes",
  "Cobertura de Folhas": "manto de folhas verdes amortecendo um golpe, sem sugerir invisibilidade",
  "Rolamento Longo": "figura encapuzada rolando, rastro curvo azul-claro",
  "Passo Fantasma": "pegadas espectrais translúcidas com raízes se soltando",
  "Estrepes": "punhado de estrepes de ferro espalhados no chão",
  "Raio": "raio de luz dourada em linha reta",
  "Cura Focada": "mão de luz dourada curando um único aliado, com acúmulos de brilho",
  "Cura em Área": "círculo de luz verde-dourada com cruz de cura no centro",
  "Compressor de Ar": "redemoinho de vento azul puxando para dentro, com setas convergentes",
  "Luz Divina": "coluna de luz sagrada branco-dourada caindo do céu, com cruz",
  "Julgamento": "martelo/raio de luz sagrada caindo, círculo de runas no chão",
  "Martelo Sagrado": "martelo de guerra dourado envolto em luz, com cruz",
  "Bênção": "duas mãos abertas erguidas com luz suave dourada",
  "Prece de Mana": "mãos em oração com um pequeno reservatório azul de mana, sem sugerir cura de aliados",
  "Aura de Coragem": "chama dourada-laranja em forma de coroa de luz",
  "Purificar": "brilho branco-azulado limpando, cristal de pureza",
  "Escudo da Fé": "escudo de luz dourada com cruz, flutuando sobre uma mão",
  "Passo Sagrado": "pegadas de luz dourada avançando",
  "Pés Alados": "botas com pequenas asas brancas e brilho celeste",
  "Âncora Santa": "âncora dourada sagrada cravada com brilho de firmeza",
  "Dardo Arcano": "dardo mágico roxo-azulado em movimento, com faíscas",
  "Bola de Fogo": "bola de fogo laranja com cauda de chamas",
  "Relâmpago": "relâmpago azul-branco caindo, impacto no chão",
  "Chuva de Fogo": "várias bolas de fogo caindo do céu escuro",
  "Meteoro": "meteoro gigante em chamas caindo, rastro de fogo",
  "Raio em Cadeia": "raio azul saltando entre três orbes conectados",
  "Concentração": "cristal de mana azul brilhante com aura de energia",
  "Barreira Arcana": "bolha de energia roxa translúcida com símbolos arcanos",
  "Mente Clara": "relógio/ampulheta arcana roxa com olho no centro",
  "Nova Arcana": "anel de explosão arcana roxo-magenta expandindo",
  "Duplo Arcano": "dois orbes arcanos sobrepostos, um eco do outro",
  "Piscar": "figura se desfazendo em partículas azuis rumo a um portal pequeno",
  "Rastro Gélido": "pegadas congeladas com cristais de gelo e flocos",
  "Impulso Arcano": "relâmpago roxo em forma de bota veloz, linhas de velocidade",
};

const linhas: string[] = [];
const vistos = new Set<string>();
const esc = (x: string) => x.replace(/\|/g, "/");
function row(cls: CharClass, slot: string, key: string, qMode = 0) {
  const d = classAction(cls, key as never, qMode);
  if (d.name === "Cura de Emergência") { if (vistos.has(d.name + slot)) return; }
  const id = `${cls}|${slot}|${d.name}`;
  if (vistos.has(id)) return; vistos.add(id);
  const t = skillTooltip(d, CLASS_DEFS[cls].resource.name);
  const nums = t.stats.filter((s) => !s.startsWith("Recarga:") && !s.startsWith("Custo:") && s !== "Sem custo").join("; ");
  const arq = `skill_${d.name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, "_")}.png`;
  const estado = ARTE_PROPRIA.has(d.name) ? `\`${arq}\` ✅ arte final` : `\`${arq}\` ⏳ placeholder (SVG)`;
  const prompt = P[d.name]; if (!prompt) throw new Error("sem prompt: " + d.name);
  const slotTxt = slot;
  linhas.push(`| ${slotTxt} | ${esc(d.name)} | ${estado} | ${d.cd} s | ${d.cost ?? 0} | ${esc(nums || "—")} | ${esc(SKILL_TEXT[d.name]?.desc ?? "")} | ${esc(BASE + prompt)} |`);
}

const out: string[] = [];
out.push(`# Catálogo de skills e ícones

> **Gerado automaticamente** por \`npx tsx scripts/gen-skills-catalogo.ts\` a partir dos dados reais (\`ActionDef\`, \`skilltips.ts\`, \`skill-art.ts\`). Não edite a tabela à mão: rode o script de novo depois de mexer em skills. A recarga/custo/números aqui são exatamente os do servidor.

## Como trocar um ícone (arte final)

1. Gere a imagem (sugestão: o "prompt de imagem" da linha da skill). Formato: PNG, fundo transparente, **sem moldura** (a borda é desenhada na HUD) e sem texto. Pode ser 512x512 (as atuais) ou 64x64 ampliado; quadrada.
2. Salve em \`assets/ui/skills/\` com o nome indicado na coluna "Ícone": \`skill_<nome_sem_acento_com_sublinhado>.png\` (ex.: Bola de Fogo → \`skill_bola_de_fogo.png\`). PNG pesado vai pelo Git LFS.
3. Em \`packages/client/src/skill-art.ts\`, adicione o **nome da skill** (exatamente como na coluna "Nome") ao conjunto \`ARTE_PROPRIA\`. Pronto: HUD (D/R/F, Q/W/E), janela da peça e tooltips passam a usar a imagem; sem a entrada, usam o desenho provisório (\`SKILL_ICONE\`).
4. Rode \`npm.cmd run typecheck\` e \`npx tsx test/skills-catalogo.unit.ts\` (em \`packages/server\`): o teste confirma que o arquivo existe e que nenhuma skill repete ícone.

O ícone é achado **pelo nome** da skill. "Cura de Emergência" é a mesma skill nas 4 classes (um só ícone).

## Regras que o teste \`skills-catalogo.unit.ts\` garante

- Toda skill de slot (Q/W/E/D/R/F, 4 classes) tem descrição, dica, recarga e custo; os números do balão vêm da \`ActionDef\` (os textos de \`SKILL_TEXT\` não têm dígitos).
- Todo ícone existe (arte final com arquivo, ou glifo provisório) e **duas skills diferentes nunca compartilham o mesmo ícone**.
`);
for (const cls of GEAR_CLASSES as readonly CharClass[]) {
  linhas.length = 0; vistos.clear();
  for (const [s, k] of Object.entries(SLOT_FIXO)) row(cls, s === "attack" ? "Básico (ESPAÇO)" : s.toUpperCase(), k as string);
  if (CLASS_DEFS[cls].skill1Alt) row(cls, "Q alternativo", "skill1", 1); // Q alternativo de classe (Cura Focada do Clérigo)
  for (const w of Object.values(WEAPON_TYPES)) if (w.cls === cls) row(cls, `E — arma: ${w.name ?? w.id}`, ARMA_E[w.id].skill);
  for (const [s, lab] of [["d", "D"], ["r", "R"], ["f", "F"]] as const) OPCOES_PECA[cls][s].forEach((o) => row(cls, `${lab} — ${SLOT_PECA_NOME[s]}`, o.skill));
  out.push(`## ${CLASS_DEFS[cls].name} (${CLASS_DEFS[cls].resource.name})\n\n| Slot | Nome | Ícone (assets/ui/skills/) | Recarga | Custo | Números principais | Descrição | Prompt de imagem |\n|---|---|---|---|---|---|---|---|\n${linhas.join("\n")}\n`);
}
writeFileSync(new URL("../docs/SKILLS_CATALOGO.md", import.meta.url), out.join("\n"), "utf8");
console.log("ok");
