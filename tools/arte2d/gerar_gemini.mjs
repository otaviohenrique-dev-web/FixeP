// Gera um prop 2D no Gemini usando as árvores do jogo como referência de estilo.
// A chave vem de GEMINI_API_KEY (definida só no processo pelo gerar.ps1); ela nunca é impressa nem gravada.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const modelo = process.env.GEMINI_MODELO || "gemini-2.5-flash-image";
const chave = process.env.GEMINI_API_KEY;
if (!chave) { console.error("Sem chave. Use o gerar.ps1."); process.exit(1); }

const PECAS = {
  arvore_arco:
    "A single giant ancient twisted tree whose trunk splits into two massive roots-like legs and joins again above, " +
    "forming a walkable stone-arch-like opening in the middle. Dark gnarled bark, sparse muted dark-green and dead-brown canopy, " +
    "a few hanging vines, roots gripping the ground. Landmark of a dark fantasy forest.",
};
const ESTILO =
  "Pixel art game prop for a 2D isometric dark fantasy MMO, camera tilted about 45 degrees. " +
  "Match exactly the pixel size, outline, shading and muted palette of the attached reference trees. " +
  "Crisp pixels, no dithering, no anti-aliasing, at most 32 colors, no baked directional lighting, no ground tile, no shadow disc, " +
  "no text. One object only, centered, fully visible, on a flat solid pure magenta #FF00FF background.";

const nome = process.argv[2] || "arvore_arco";
if (!PECAS[nome]) { console.error(`Peça desconhecida: ${nome}. Disponíveis: ${Object.keys(PECAS).join(", ")}`); process.exit(1); }

const referencias = ["oak_tree", "tree_linden"].map((n) => ({
  inlineData: { mimeType: "image/png", data: readFileSync(join(raiz, "assets", "props", "brasalume", `${n}.png`)).toString("base64") },
}));

const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-goog-api-key": chave },
  body: JSON.stringify({ contents: [{ parts: [...referencias, { text: `${ESTILO}\n\n${PECAS[nome]}` }] }] }),
});
const j = await r.json();
const imagem = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
if (!r.ok || !imagem) {
  console.error(r.ok ? "A resposta veio sem imagem. Tente de novo." : `Erro ${r.status}: ${j.error?.message ?? "sem detalhe"}`);
  process.exitCode = 1;
} else {
  const pasta = join(raiz, "assets", "source", "gemini");
  mkdirSync(pasta, { recursive: true });
  const ext = imagem.inlineData.mimeType === "image/jpeg" ? "jpg" : "png";
  const destino = join(pasta, `${nome}_${Date.now()}.${ext}`);
  writeFileSync(destino, Buffer.from(imagem.inlineData.data, "base64"));
  console.log(`Imagem salva em ${destino}`);
}
