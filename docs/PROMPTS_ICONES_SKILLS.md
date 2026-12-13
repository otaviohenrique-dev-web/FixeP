# Prompts de ícones das skills (FrixeP)

Documento para gerar com IA de imagem os ícones de **todas as skills do jogo**, mantendo coerência entre si e com a arte já aprovada.
Prompts em inglês (a ferramenta entende melhor); explicações em português. Só texto: nenhuma imagem foi gerada nem código alterado.

## 1. Como o jogo carrega os ícones hoje (levantado no código)
- Arquivo: `packages/client/src/skill-art.ts`. O caminho é `/assets/ui/skills/skill_<nome>.png`, onde `<nome>` é o campo `name` da skill em minúsculas, **sem acento e com `_` no lugar de espaço** (ex.: "Redemoinho de Lâminas" → `skill_redemoinho_de_laminas.png`).
- Pasta: `assets/ui/skills/`. Hoje há 22 PNG (600 a 1024 px, quadrados, RGBA mas **fundo preto-azulado opaco**, sem moldura). O comentário do código diz "512 px, sem moldura: a borda é desenhada na HUD".
- ⚠️ **Só soltar o PNG não basta**: o cliente só usa o arquivo se o nome da skill estiver no conjunto `ARTE_PROPRIA` de `skill-art.ts`. Sem isso aparece o desenho vetorial provisório (`SKILL_ICONE`). Depois de aprovar cada ícone é preciso **acrescentar o nome em `ARTE_PROPRIA`** (uma linha de código; não foi feita aqui).
- Tamanho na tela: botão de **56 px** (ataque 64 px), imagem preenchendo o quadrado com cantos arredondados de 10 px; a HUD desenha a borda (dourada; Clérigo tem borda por categoria: dano dourado, cura verde, controle azul) e ainda sobrepõe a **tecla (canto superior esquerdo)** e o **custo (parte de baixo)**. Por isso o ícone precisa ter o motivo no centro e cantos calmos.
- A mesma imagem aparece maior na árvore/tooltip/builds, então o mestre em 1024 px vale a pena.

## 2. Inventário de skills
**Já têm arte final (22 arquivos; 20 na lista `ARTE_PROPRIA`)** — usam-se como **âncora de estilo** (suba 2 ou 3 delas como imagem de referência na ferramenta):
`Golpe, Investida, Correntes, Queda do Colosso` (Guerreiro) · `Flecha, Perfurar, Cilada, Chuva, Salva Final` (Arqueiro) · `Raio, Cura em Área, Cura Focada, Compressor de Ar, Julgamento, Luz Divina` (Clérigo) · `Dardo Arcano, Bola de Fogo, Relâmpago, Chuva de Fogo, Meteoro` (Mago). Existem ainda `skill_esquiva.png` e `skill_escudo_refletor.png`, **fora de `ARTE_PROPRIA`** (ver dúvidas).

**Faltam (usam o ícone vetorial provisório)** — os prompts abaixo cobrem 47 entradas: 13 do Guerreiro (+1 legado, o Pisão), 12 do Arqueiro, 10 do Clérigo, 10 do Mago e a Cura de Emergência (comum a todas as classes, arquivo único).
Slots: Q/W = skills fixas da classe; E = ultimate de arma; D = elmo; R = peitoral; F = botas (ver `packages/shared/src/slots.ts`).


**Links para as imagens já prontas** (pasta [`assets/ui/skills/`](../assets/ui/skills/), no GitHub: [abrir pasta](https://github.com/otaviohenrique-dev-web/FixeP/blob/docs/prompts-icones-skills/assets/ui/skills/)):
[bola_de_fogo](../assets/ui/skills/skill_bola_de_fogo.png) · [chuva](../assets/ui/skills/skill_chuva.png) · [chuva_de_fogo](../assets/ui/skills/skill_chuva_de_fogo.png) · [cilada](../assets/ui/skills/skill_cilada.png) · [compressor_de_ar](../assets/ui/skills/skill_compressor_de_ar.png) · [correntes](../assets/ui/skills/skill_correntes.png) · [cura_em_area](../assets/ui/skills/skill_cura_em_area.png) · [cura_focada](../assets/ui/skills/skill_cura_focada.png) · [dardo_arcano](../assets/ui/skills/skill_dardo_arcano.png) · [escudo_refletor](../assets/ui/skills/skill_escudo_refletor.png) · [esquiva](../assets/ui/skills/skill_esquiva.png) · [flecha](../assets/ui/skills/skill_flecha.png) · [golpe](../assets/ui/skills/skill_golpe.png) · [investida](../assets/ui/skills/skill_investida.png) · [julgamento](../assets/ui/skills/skill_julgamento.png) · [luz_divina](../assets/ui/skills/skill_luz_divina.png) · [meteoro](../assets/ui/skills/skill_meteoro.png) · [perfurar](../assets/ui/skills/skill_perfurar.png) · [queda_do_colosso](../assets/ui/skills/skill_queda_do_colosso.png) · [raio](../assets/ui/skills/skill_raio.png) · [relampago](../assets/ui/skills/skill_relampago.png) · [salva_final](../assets/ui/skills/skill_salva_final.png)

## 3. Guia de estilo fixo (colado no começo de CADA prompt)
Decisões, todas tiradas dos ícones já aprovados (fundo quase preto, pintura com pinceladas, contorno escuro grosso, brilho de borda) e do fundo do login (pintura a óleo sombria, brasa laranja contra índigo):
- **Formato:** quadrado 1:1, mestre 1024×1024, PNG opaco (fundo `#12121a`), sem moldura/borda/cantos (a HUD cuida disso).
- **Enquadramento:** 1 objeto central, ~75% do quadro, vista 3/4 frontal, luz vinda do canto superior esquerdo, cantos calmos.
- **Legibilidade em 56 px:** silhueta forte, no máximo 3 cores dominantes + 2 de destaque, contorno escuro de ~1,5–2% da largura.
- **Proibido:** texto, letras, números, marca d'água, UI, moldura, fotorrealismo, 3D, pixel art, vários objetos soltos, cenário.

**Paleta por classe** (domina os materiais do objeto):
| Classe | Paleta |
|---|---|
| Guerreiro | aço cinza/azul-prata, vermelho-sangue `#8e2a1c`, bronze-ouro gasto |
| Arqueiro | verde-floresta e musgo, couro, marfim das penas |
| Clérigo | branco-pergaminho, ouro sagrado `#c9962b`, creme, toque azul-claro |
| Mago | violeta/roxo profundo, ciano arcano, azul elétrico, toque magenta |

**Cor do brilho de borda por tipo** (reconhecer de relance, vale para as 4 classes; é só o brilho da borda do motivo, ~20% da imagem):
| Tipo | Brilho | Exemplos |
|---|---|---|
| ataque | laranja-vermelho `#e0742a` | Golpe Cruzado, Bola de Fogo |
| defesa | azul-aço prateado `#8fb4e8` | Escudo de Aço, Barreira Arcana |
| controle | ciano gelo `#6fd3f0` | Correntes, Compressor de Ar |
| cura | verde-ouro `#9ad66b`→`#ffd86b` | Cura em Área, Purificar |
| buff | âmbar-dourado `#ffb347` + faíscas subindo | Brado de Guerra, Foco de Batalha |
| mobilidade (extra, não pedida) | verde-água claro `#bfeee8` + riscos horizontais | Passada Veloz, Piscar |
| ultimate | **não é uma cor nova**: motivo ~10% maior, aro dourado fino de luz ao fundo e mais partículas | Queda do Colosso, Meteoro, Salva Final, Luz Divina |

As ultimates já prontas continuam como estão. As ultimates novas por arma (slot **E**: Redemoinho, Sentença, Golpe Cruzado, Virote Explosivo, Martelo Sagrado, Raio em Cadeia) devem levar o tratamento "ultimate" além da cor do tipo: some ao fim do prompt `ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.`

### Bloco de estilo (cole literalmente; os prompts da seção 4 já o trazem)
```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.
```

## 4. Prompts por skill
Como usar: 1) na ferramenta (Gemini, Midjourney, etc.), anexe 2–3 ícones aprovados da mesma classe como **referência de estilo** (ex.: `skill_golpe.png`, `skill_bola_de_fogo.png`, `skill_cura_em_area.png`); 2) cole o prompt inteiro; 3) gere 4 variações e escolha a mais legível em tamanho pequeno. Cada prompt repete o guia de estilo inteiro por segurança (a ferramenta não guarda memória entre gerações). Se a ferramenta aceitar sheets, gere 4 ícones da mesma classe e tipo-cor por vez com "four separate icons in a 2x2 grid, equal size, same style", mas a qualidade individual costuma ser menor: prefira um por vez.

### Guerreiro

#### Cura de Emergência
- **Arquivo:** `skill_cura_de_emergencia.png` · **Slot:** R (peitoral, todas as classes) · **Tipo:** cura
- **No jogo:** Canaliza 4 s e cura 56 de vida enquanto você anda bem devagar.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: soft green-gold edge glow (#9ad66b to #ffd86b) on the main motif.

SUBJECT — "Cura de Emergência" (cura): A weathered clenched gauntlet pressing a glowing green-gold wound-seal over a cracked steel breastplate, soft healing light pulsing out from beneath the fingers, a few small drops of light rising. Calm and urgent at once.
```

#### Redemoinho de Lâminas
- **Arquivo:** `skill_redemoinho_de_laminas.png` · **Slot:** E (Espada Larga) · **Tipo:** ataque
- **No jogo:** Giro em volta de você: 26 de dano e lentidão de 30% em área.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Redemoinho de Lâminas" (ataque): Top-down three-quarter view of a broad sword mid 360-degree spin, a full circular steel slash trail with ember-red edge streaks and flying sparks around the blade, the sword at the center edge of the circle.
ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.
```

#### Sentença Rúnica
- **Arquivo:** `skill_sentenca_runica.png` · **Slot:** E (Lâmina Rúnica) · **Tipo:** ataque
- **No jogo:** Marca uma área; após 1,2 s causa 30 de dano e deixa o alvo vulnerável.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Sentença Rúnica" (ataque): A runic greatsword plunging vertically downward into a glowing circular rune seal on the ground, the blade etched with red glowing runes, beams of cold white-blue judgment light rising from the seal ring.
ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.
```

#### Golpe Cruzado
- **Arquivo:** `skill_golpe_cruzado.png` · **Slot:** E (Espada de Uma Mão) · **Tipo:** ataque
- **No jogo:** Avanço curto com dois golpes de 22; o segundo é crítico garantido.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Golpe Cruzado" (ataque): Two sword slashes crossing in a bold X: a steel arc and a second brighter red-white crit arc, impact starburst at the crossing point, tiny sparks, motion blur on the lunge.
ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.
```

#### Grito de Guerra
- **Arquivo:** `skill_grito_de_guerra.png` · **Slot:** D (Elmo) · **Tipo:** controle
- **No jogo:** Provoca monstros próximos para que ataquem você.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Grito de Guerra" (controle): A horned steel helm seen front-on with the mouth-slot open, a roaring shockwave of concentric red-orange sound rings radiating outward, small taunt-flame sparks.
```

#### Olhar Aterrador
- **Arquivo:** `skill_olhar_aterrador.png` · **Slot:** D (Elmo) · **Tipo:** controle
- **No jogo:** Em volta: lentidão de 40% e quebra de guarda de 10%, sem dano.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Olhar Aterrador" (controle): Two glowing cold-white eyes inside a dark helmet visor slit, ghostly pale-blue fear wisps curling outward in a ring, a faint frozen-fear aura, shadowy tendrils.
```

#### Brado de Guerra
- **Arquivo:** `skill_brado_de_guerra.png` · **Slot:** D (Elmo) · **Tipo:** buff
- **No jogo:** Aliados próximos (e você) causam +12% de dano por 5 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Brado de Guerra" (buff): A war banner raised high on a spear, torn crimson cloth snapping in the wind, a golden shockwave horn-blast ring behind it, upward amber light streaks suggesting empowerment.
```

#### Foco de Batalha
- **Arquivo:** `skill_foco_de_batalha.png` · **Slot:** D (Elmo) · **Tipo:** buff
- **No jogo:** +60% de velocidade de ataque por 5 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Foco de Batalha" (buff): A sword hilt-gripped fist with three rapid afterimage slashes fanned out, golden speed lines, a sharp amber glint on the blade, focused energy converging.
```

#### Escudo de Aço
- **Arquivo:** `skill_escudo_de_aco.png` · **Slot:** R (Peitoral) · **Tipo:** defesa
- **No jogo:** -50% de dano por 5 s e provoca monstros em volta.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Escudo de Aço" (defesa): A heavy kite shield of riveted steel front-on, a pale blue-silver protective glow rim and a faint bubble of force around it, a dented scuff or two, a red heraldic stripe.
```

#### Muralha Inabalável
- **Arquivo:** `skill_muralha_inabalavel.png` · **Slot:** R (Peitoral) · **Tipo:** defesa
- **No jogo:** Você e aliados próximos recebem -25% de dano por 4 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Muralha Inabalável" (defesa): A wall of stacked stone and steel tower shields forming a unified barrier, blue-silver protective light along the top edge, a rampart-like silhouette, calm and immovable.
```

#### Fúria Sanguinária
- **Arquivo:** `skill_furia_sanguinaria.png` · **Slot:** R (Peitoral) · **Tipo:** buff
- **No jogo:** Paga 15% da vida e causa +35% de dano por 6 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Fúria Sanguinária" (buff): A gauntleted fist clutching a blood-red glowing heart-shaped crystal, crimson veins of energy crawling up the arm, blood drops flying, an aggressive red aura flaring upward.
```

#### Salto Sísmico
- **Arquivo:** `skill_salto_sismico.png` · **Slot:** F (Botas) · **Tipo:** ataque
- **No jogo:** Salta e cai em área: 20 de dano e lentidão de 40%.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Salto Sísmico" (ataque): A heavy steel greave landing on cracked ground, a radial crater with flying rubble and a dust ring, orange shock lines, the boot descending from above in a motion streak.
```

#### Passada Veloz
- **Arquivo:** `skill_passada_veloz.png` · **Slot:** F (Botas) · **Tipo:** mobilidade
- **No jogo:** +40% de velocidade de movimento por 4 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Passada Veloz" (mobilidade): A leather-and-steel armored boot mid-stride with pale teal-white wind streaks and dust trailing behind, winged speed lines, light motion blur.
```

#### Pisão Repulsor
- **Arquivo:** `skill_pisao_repulsor.png` · **Slot:** F (Botas) · **Tipo:** controle
- **No jogo:** Empurra 3 tiles quem estiver colado e causa 14 de dano.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Pisão Repulsor" (controle): A boot stomping down creating a circular shockwave ripple that throws stone shards outward in a ring, bright cyan-white impact ring, radial motion.
```

#### Pisão (legado)
- **Arquivo:** `skill_pisao.png` · **Slot:** — (só na tabela de ícones provisórios) · **Tipo:** controle
- **No jogo:** Entrada antiga; confirmar se ainda existe.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Warrior palette: weathered steel grey and blue-silver, oxblood red (#8e2a1c) and worn bronze-gold accents, a little leather brown.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Pisão (legado)" (controle): Same motif as Pisão Repulsor but simpler: a single boot stamp with one shockwave ring.
```

### Arqueiro

#### Virote Explosivo
- **Arquivo:** `skill_virote_explosivo.png` · **Slot:** E · **Tipo:** ataque
- **No jogo:** Virote que explode ao acertar: 54 de dano em área.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Virote Explosivo" (ataque): A crossbow bolt with a bundled red powder charge tied behind the head, streaking toward the viewer, a fiery orange blast bloom just beginning at the tip, sparks and smoke trail.
ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.
```

#### Olhar de Águia
- **Arquivo:** `skill_olhar_de_aguia.png` · **Slot:** D · **Tipo:** buff
- **No jogo:** +20% de crítico e +30% de alcance por 5 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Olhar de Águia" (buff): A fierce golden eagle eye in profile with a faint circular scope reticle overlapping it, a single drifting feather, warm gold glints, sharp focus lines.
```

#### Marca do Caçador
- **Arquivo:** `skill_marca_do_cacador.png` · **Slot:** D · **Tipo:** controle
- **No jogo:** Flecha que marca o alvo, reduzindo a defesa dele em 15% por 6 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Marca do Caçador" (controle): A red hunter's sigil (a stylized claw-slash mark inside a ring) glowing on a dark target silhouette, an arrow shaft just entering it, crimson marking light.
```

#### Disparo de Aviso
- **Arquivo:** `skill_disparo_de_aviso.png` · **Slot:** D · **Tipo:** controle
- **No jogo:** Atordoa 0,8 s em área pequena após 0,3 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Disparo de Aviso" (controle): An arrow striking the ground in front, a sharp yellow-white flash-ring and startled dust burst, short bright warning lines, a stunned star hint.
```

#### Tiro Certeiro
- **Arquivo:** `skill_tiro_certeiro.png` · **Slot:** R · **Tipo:** ataque
- **No jogo:** Disparo veloz de 70 de dano em linha reta.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Tiro Certeiro" (ataque): A single arrow head-on with a perfectly straight bright white-green streak behind it, a small precise crosshair ring aligned around the arrowhead, clean sharp energy.
```

#### Rajada Rápida
- **Arquivo:** `skill_rajada_rapida.png` · **Slot:** R · **Tipo:** buff
- **No jogo:** +80% de velocidade de ataque por 4 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Rajada Rápida" (buff): Four arrows fanned out in quick succession with fading afterimages, green speed lines, a loosed bowstring at the edge, rapid energy.
```

#### Cobertura de Folhas
- **Arquivo:** `skill_cobertura_de_folhas.png` · **Slot:** R · **Tipo:** defesa
- **No jogo:** -40% de dano recebido por 3 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Cobertura de Folhas" (defesa): A swirling cloak of layered green leaves wrapping around the hunter's silhouette, leaves in motion, soft green protective glow, a hint of bark texture.
```

#### Rolamento Longo
- **Arquivo:** `skill_rolamento_longo.png` · **Slot:** F (esquiva) · **Tipo:** mobilidade
- **No jogo:** Rola 7,5 tiles, invulnerável por 0,4 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Rolamento Longo" (mobilidade): A hooded archer tucked into a forward roll as a blurred circular motion arc, dust trail behind, pale teal speed streaks, a cloak flaring.
```

#### Passo Fantasma
- **Arquivo:** `skill_passo_fantasma.png` · **Slot:** F · **Tipo:** mobilidade
- **No jogo:** +45% de velocidade por 3 s e remove efeitos negativos.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Passo Fantasma" (mobilidade): A translucent pale ghostly silhouette of a hooded archer sprinting, two fading afterimages behind, drifting teal wisps, cleansing sparkle.
```

#### Estrepes
- **Arquivo:** `skill_estrepes.png` · **Slot:** F · **Tipo:** controle
- **No jogo:** Deixa rastro de estrepes: lentidão de 40%.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Estrepes" (controle): A scatter of iron caltrops on dirt, sharp tips glinting, a few dried leaves, a thin trail of them extending behind, faint cyan edge highlights.
```

#### Flecha de Rede
- **Arquivo:** `skill_flecha_de_rede.png` · **Slot:** D · **Tipo:** controle
- **No jogo:** Prende o alvo (raiz de 2 s) com 6 de dano.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Flecha de Rede" (controle): An arrow trailing a spread rope net that is opening mid-air, woven cords snapping taut with cyan-white tension glints, small knots.
```

#### Armadilha Veloz
- **Arquivo:** `skill_armadilha_veloz.png` · **Slot:** F · **Tipo:** controle
- **No jogo:** Arma uma armadilha na hora: 12 de dano e lentidão de 50%.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Archer palette: forest and moss green, tanned leather brown, bone-ivory feathers, pale green-gold highlights.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Armadilha Veloz" (controle): An open iron bear trap with steel jaws snapped half-shut over a dry leaf, a small spark of green trigger energy, ground detail.
```

### Clérigo

#### Martelo Sagrado
- **Arquivo:** `skill_martelo_sagrado.png` · **Slot:** E (Maça) · **Tipo:** ataque
- **No jogo:** Dano em área de 32 que cura aliados por 50% do dano causado.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Martelo Sagrado" (ataque): A flanged holy mace descending with a golden radiance, a ring of white-gold light on the ground beneath, tiny green-gold healing motes lifting from the impact toward the viewer.
ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.
```

#### Bênção
- **Arquivo:** `skill_bencao.png` · **Slot:** D · **Tipo:** defesa
- **No jogo:** Guarda de grupo: -22% de dano recebido por 5 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Bênção" (defesa): Two open hands cupped upward releasing a ring of warm white-gold light that forms a faint protective halo dome, falling gold motes.
```

#### Prece de Mana
- **Arquivo:** `skill_prece_de_mana.png` · **Slot:** D · **Tipo:** buff
- **No jogo:** Recupera 50 de mana, mesmo com a vida cheia.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Prece de Mana" (buff): Folded praying hands holding a glowing pale-blue droplet of mana inside a crescent of gold light, soft blue spiral wisps rising.
```

#### Aura de Coragem
- **Arquivo:** `skill_aura_de_coragem.png` · **Slot:** D · **Tipo:** buff
- **No jogo:** Aliados próximos (e você) causam +15% de dano por 5 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Aura de Coragem" (buff): A radiant holy flame-shaped sunburst crest on a small shield, amber-gold rays and an upward glow ring, courage embodied in light.
```

#### Purificar
- **Arquivo:** `skill_purificar.png` · **Slot:** R · **Tipo:** cura
- **No jogo:** Cura 18 e remove atordoamento e raiz dos aliados em área.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: soft green-gold edge glow (#9ad66b to #ffd86b) on the main motif.

SUBJECT — "Purificar" (cura): A white lotus-like burst of light with broken chain links dissolving into glittering white particles above it, clean cool-white and gold glow.
```

#### Escudo da Fé
- **Arquivo:** `skill_escudo_da_fe.png` · **Slot:** R · **Tipo:** defesa
- **No jogo:** Guarda de 40% por 5 s num aliado.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Escudo da Fé" (defesa): A round white-and-gold shield with a radiant cross emblem, a sacred light shell forming around it, soft golden rays.
```

#### Prece Rápida
- **Arquivo:** `skill_prece_rapida.png` · **Slot:** R · **Tipo:** cura
- **No jogo:** Cura rápida de 44 num aliado.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: soft green-gold edge glow (#9ad66b to #ffd86b) on the main motif.

SUBJECT — "Prece Rápida" (cura): A swift bright golden cross-shaped flare shooting toward a small soft glowing heart of green light, fast gold streak, light motes.
```

#### Passo Sagrado
- **Arquivo:** `skill_passo_sagrado.png` · **Slot:** F · **Tipo:** mobilidade
- **No jogo:** Corre até 8 tiles rumo a um aliado.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Passo Sagrado" (mobilidade): Glowing golden footprints leading to a bright beacon of warm light, small feathery white wisps trailing, a sense of swift guided motion.
```

#### Pés Alados
- **Arquivo:** `skill_pes_alados.png` · **Slot:** F · **Tipo:** mobilidade
- **No jogo:** Aliados próximos ganham +35% de velocidade por 4 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Pés Alados" (mobilidade): A pair of white wings on a sandal-like boot, golden light dust, pale teal-white wind streaks, light and quick.
```

#### Âncora Santa
- **Arquivo:** `skill_ancora_santa.png` · **Slot:** F · **Tipo:** defesa
- **No jogo:** Você fica imune a controle por 2 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Cleric palette: parchment white, warm holy gold (#c9962b), soft cream, small touches of soft blue-white; clean, radiant.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Âncora Santa" (defesa): A holy golden anchor planted in a ring of white light, a faint barrier of stillness around it, small cleansing motes, grounded and unmovable.
```

### Mago

#### Raio em Cadeia
- **Arquivo:** `skill_raio_em_cadeia.png` · **Slot:** E (Varinha) · **Tipo:** ataque
- **No jogo:** Salta entre até 3 alvos: 38, 27 e 19 de dano.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Raio em Cadeia" (ataque): A branching electric arc leaping between three glowing node-points, cyan-white lightning with a violet fringe, crackling sparks at each node, one main bright bolt.
ULTIMATE TREATMENT: slightly larger subject, a thin golden halo ring of light behind it, extra sparks.
```

#### Concentração
- **Arquivo:** `skill_concentracao.png` · **Slot:** D · **Tipo:** buff
- **No jogo:** A mana volta 100% mais rápido por 6 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Concentração" (buff): A floating faceted blue-violet crystal drawing luminous mana threads inward from the edges, a quiet focused glow, concentric spiraling light.
```

#### Barreira Arcana
- **Arquivo:** `skill_barreira_arcana.png` · **Slot:** D · **Tipo:** defesa
- **No jogo:** -35% de dano recebido por 5 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Barreira Arcana" (defesa): A translucent violet hex-patterned arcane bubble barrier with glowing runic rim, a soft cyan inner shimmer, a faint hand silhouette behind it.
```

#### Mente Clara
- **Arquivo:** `skill_mente_clara.png` · **Slot:** D · **Tipo:** buff
- **No jogo:** -35% de recarga nas skills por 6 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Mente Clara" (buff): A glowing violet third-eye sigil above a stylized hourglass with fast-flowing cyan sand, a clean calm halo ring, clock-like fine details.
```

#### Nova Arcana
- **Arquivo:** `skill_nova_arcana.png` · **Slot:** R · **Tipo:** ataque
- **No jogo:** Explosão ao redor que empurra e causa 26 de dano.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: warm orange-red edge glow (#e0742a) on the main motif.

SUBJECT — "Nova Arcana" (ataque): A purple-magenta arcane explosion ring expanding from the center with a rune circle and radiating shock lines, glowing cyan edge, magical sparks.
```

#### Escudo de Gelo
- **Arquivo:** `skill_escudo_de_gelo.png` · **Slot:** R · **Tipo:** defesa
- **No jogo:** Absorve 60 de dano e lentifica quem bater em você.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: cool steel-blue silver edge glow (#8fb4e8) on the main motif.

SUBJECT — "Escudo de Gelo" (defesa): A shield made of faceted pale-cyan ice crystals with frost patterns, cold white rim light, mist at the base, crisp hard edges.
```

#### Duplo Arcano
- **Arquivo:** `skill_duplo_arcano.png` · **Slot:** R · **Tipo:** buff
- **No jogo:** A próxima skill sai duas vezes (vale por 8 s).

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: warm amber-gold edge glow (#ffb347) with small upward-rising sparks.

SUBJECT — "Duplo Arcano" (buff): Two identical overlapping violet arcane glyph-orbs, one slightly offset and ghostly, joined by a faint cyan link, a doubling echo effect.
```

#### Piscar
- **Arquivo:** `skill_piscar.png` · **Slot:** F · **Tipo:** mobilidade
- **No jogo:** Teleporte curto na direção da mira.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Piscar" (mobilidade): A violet magical portal-spark at the start and a brighter one at the end with a faint dotted-light line between them, a cloaked figure dissolving into particles.
```

#### Rastro Gélido
- **Arquivo:** `skill_rastro_gelido.png` · **Slot:** F · **Tipo:** controle
- **No jogo:** O chão por onde passa lentifica quem pisa.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: icy cyan edge glow (#6fd3f0) on the main motif.

SUBJECT — "Rastro Gélido" (controle): A trail of glowing ice crystals and frost footprints along the ground fading into mist, cyan-white rim light, snowflake sparkles.
```

#### Impulso Arcano
- **Arquivo:** `skill_impulso_arcano.png` · **Slot:** F · **Tipo:** mobilidade
- **No jogo:** +30% de velocidade de movimento por 4 s.

```text
STYLE GUIDE (identical for every FrixeP skill icon): Single square game skill icon, 1:1, 1024x1024, hand-painted digital illustration in a dark-fantasy oil-painting style: visible soft brush strokes, rich saturated colors with strong contrast, painterly glow, the same universe and mood as a moonlit medieval fantasy city landscape with ember-orange and deep-indigo lighting. ONE bold central subject, instantly readable when shrunk to 56 px: simple strong silhouette, at most 3 dominant colors, at most 2 accent colors, thick dark outline (about 1.5-2% of the image width) around the main shape, a clean glowing rim light, a few small ember or spark particles. Subject centered and filling about 75% of the frame, three-quarter front view, light coming from the upper left. Background: opaque near-black blue-charcoal (#12121a) with a soft dark radial vignette and a faint colored glow behind the subject; NO scene, NO landscape, NO floor. Keep the top-left corner and the bottom edge calm and low-detail (a key letter and a cost number are overlaid there). Full-bleed square, NO frame, NO border, NO rounded corners, NO drop shadow outside the square. NEGATIVE: no text, no letters, no numbers, no runes that read as real words, no watermark, no signature, no logo, no UI elements, no buttons, no card frame, no photorealism, no 3D render look, no pixel art, no anime face, no multiple separate objects, no busy background, no blurry mush.

CLASS COLOR RULE: Mage palette: deep violet and royal purple, arcane cyan and electric blue highlights, a little magenta; luminous.
SKILL TYPE RULE: pale teal-white edge glow (#bfeee8) with horizontal speed streaks.

SUBJECT — "Impulso Arcano" (mobilidade): A violet arcane lightning bolt wrapped around a boot with sparkling cyan streaks trailing, charged energy, quick motion blur.
```

Total de prompts: 47.

## 5. Pós-processamento (para o cliente carregar sem mudar o desenho)
1. **Conferir o quadrado:** se a ferramenta devolver 16:9 ou outro formato, recorte 1:1 centrado no motivo (sem esticar).
2. **Fundo:** tem que ficar opaco e escuro. Se vier claro ou com transparência, achate sobre `#12121a`.
3. **Tamanho:** guarde o mestre em 1024×1024 e entregue **512×512 PNG** (o que o comentário de `skill-art.ts` pede; mais leve). Os 22 antigos têm tamanhos variados (600–1024) e funcionam igual.
4. **Nome:** exatamente `skill_<nome>.png` (minúsculas, sem acento, `_` no lugar de espaço), valor da coluna **Arquivo** de cada prompt.
5. **Pasta:** `assets/ui/skills/` (PNG de `assets/` vão para o Git LFS: rode `git lfs install` uma vez por máquina).
6. **Liberar no cliente:** acrescentar o nome da skill (com acento, como no jogo, ex.: `"Redemoinho de Lâminas"`) ao `ARTE_PROPRIA` em `packages/client/src/skill-art.ts`. Sem isso o PNG é ignorado.
7. Registrar a ferramenta de IA usada em `assets/CREDITS.md` (regra do `docs/ART_GUIDE.md`).
8. Teste: abra o jogo, equipe a peça da skill e olhe o botão de 56 px.

## 6. Checklist de coerência (comparar lado a lado antes de aprovar)
Monte uma grade com todos os ícones da classe + 4 antigos aprovados, em **56 px** e em **256 px**:
- [ ] Mesma linguagem de pintura (pinceladas, brilho, nada fotorrealista nem pixelado).
- [ ] Fundo igual: quase preto, vinheta suave, sem cenário.
- [ ] Contorno escuro de espessura parecida e motivo com ~75% do quadro; nenhum ícone corta o motivo.
- [ ] A paleta bate com a classe (um Arqueiro não pode parecer um Mago).
- [ ] O brilho de borda indica o tipo certo; ataque, defesa e cura se distinguem em 56 px.
- [ ] Ultimates se destacam das skills normais (halo dourado), sem virar outra cor.
- [ ] Silhueta reconhecível em preto e branco (borre ou reduza a 32 px para testar).
- [ ] Cantos superior esquerdo e parte de baixo sem detalhe importante (tecla e custo ficam por cima).
- [ ] Sem texto, letras, números ou marca d'água.
- [ ] Dois ícones da mesma classe nunca se confundem (Escudo da Fé × Bênção; Bola de Fogo × Chuva de Fogo).

## 7. Dúvidas em aberto
1. **`ARTE_PROPRIA`**: posso acrescentar os nomes novos em `skill-art.ts` quando você aprovar os PNG? (Hoje é a única mudança de código necessária.)
2. **`skill_escudo_refletor.png` e `skill_esquiva.png`** existem mas não estão em `ARTE_PROPRIA`. "Escudo de Aço" (E/R do Guerreiro) deve reaproveitar o refletor, e a esquiva (F, Rolamento Longo e dodge) o esquiva? Se sim, tire-os da lista de geração.
3. **"Pisão" e "Grito de Guerra"** só aparecem na tabela de ícones provisórios/dicas: o primeiro não está em nenhuma skill atual de `skillsGuerreiro.ts`. Manter ou descartar?
4. **Mobilidade** como 7º tipo (cor verde-água) foi acrescentado por mim; aceitar ou fundir em "buff"?
5. **Borda por tipo**: hoje só o Clérigo tem borda colorida por categoria na HUD. Quer estender a todas as classes no código (aí a cor do brilho dentro do ícone pode ficar mais sutil)?
6. **Cura de Emergência**: um ícone único para as 4 classes (como no código) ou um por classe?
7. Tamanho de entrega: 512 px (comentário do código) ou manter 1024 px como nos arquivos recentes?
8. As ultimates fixas (Q/W/R de cada classe já prontas) mantêm a arte atual sem o halo dourado novo; ok?
