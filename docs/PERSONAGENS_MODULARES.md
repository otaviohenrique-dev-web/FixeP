# Personagens modulares (projeto técnico)

Estado em **12/12/2026** (decisões aprovadas na seção 9; **M0 concluído**). Documento de **projeto**: não muda código, arte final nem regras de jogo. Complementa `docs/PIPELINE_PERSONAGENS_3D.md` (como gerar as imagens) respondendo **como o jogo as empilha, replica e carrega**. Estimativas de memória são contas com premissas declaradas; a medição real é critério de saída do marco M1.

## 0. Ponto de partida (verificado no código)

| Fato | Onde |
|---|---|
| Um personagem é **um único `Phaser.Sprite`** vindo de um atlas **por classe** (`atlases.get(p.cls)`); atlas ausente vira círculo. | `packages/client/src/main.ts:523`, `:896`; `packages/client/src/sprites.ts` (`ActorView`) |
| Animações são tags `anim_dir` (`idle_se`, `walk_ne`…) e quadros `idle_se_00`. Hoje só **SE e NE**; SW/NW = `flipX` do SE/NE (`pickDirection`). Fallbacks: skill→attack, hit→idle, dodge→walk. | `sprites-core.ts` (`pickDirection`, `animFallbacks`), `sprites.ts` (`buildAnims`, `applyFlip`) |
| Mundo = 64 px (`FRAME`), pivô (32, 52); quadros aceitos 64 ou 128 (128 desenhado em escala 0,5, ou seja pivô (64, 104) no quadro de 128). **Sem trim**: `validateAtlasJson` rejeita quadro diferente de `sourceSize`. | `sprites-core.ts:17-21`, `:96-99` |
| Atlas existentes: `warrior_1h`/`warrior_2h` (64x64, 14 tags, 60 quadros) e `warrior`; `main.ts` só carrega por nome de classe. | `assets/characters/`, `main.ts:896` |
| Slots de equipamento: `weapon, offhand, helmet, armor, boots, cape`. `ItemDef` tem `cls?` (exclusivo de classe), `wtype`, `hands`, `rarity`, **sem campo visual**. | `packages/shared/src/items.ts:30-32`, `:67-75` |
| Replicado a todos hoje: só `weaponRarity` (string) no `Player` do Colyseus; o brilho é um círculo desenhado em Graphics. O resto do equipamento só chega por mensagem `Evt.Inspect`, sob pedido. | `server/src/rooms/entities.ts:39`, `ZoneRoom.ts:788`, `:337`; `client/src/weapon-aura.ts` |
| `gmInvis` esconde o Modo Deus. **Não existe** no código "nome oculto no PvP" (decisão de produto ainda sem implementação). | `entities.ts` |
| Pipeline atual já renderiza **uma camada por peça com o corpo como *holdout*** (oclusão já cortada) + camada `*_acento` branca para tingir. | `docs/PIPELINE_PERSONAGENS_3D.md` §6, `tools/arte3d/` |

## 1. Slots visuais e z-order

### 1.1 Slots (lista final)

Equipamento do jogo (6) + base do personagem (corpo, cabelo, roupa) = **9 slots visuais**; cada um é uma camada (a de arma, mão secundária, armadura, elmo e capa pode ter par `_acento`).

| Slot visual | Vem de | Observação |
|---|---|---|
| `corpo` | classe + gênero | pele, mãos (punho fechado no pose-set da classe), rosto; sempre presente |
| `cabelo` | criação (estilo) | **oculto** com elmo que cobre a cabeça (flag `cobre_cabelo` no item) |
| `roupa` | criação (m/f) | roupa básica; **oculta** quando há `armor` (e botas a substituem nos pés) |
| `botas`, `armadura`, `elmo` | `boots`, `armor`, `helmet` | **Armadura = tronco + braços + pernas** (não há slot de calça no jogo; decidido para não criar slot novo) |
| `capa` | `cape` | única que **muda de camada por direção** |
| `arma`, `mao2` | `weapon`, `offhand` | arma de duas mãos (`hands: 2`) oculta `mao2` |
| `*_acento` | par de arma, mao2, armadura, elmo, capa | branco em 3 tons de cinza, recebe a cor da raridade (§3) |

Luvas **não** são slot (o jogo não tem). A mão é do `corpo`.

### 1.2 Ordem das camadas (de baixo para cima)

| # | SE / SW (de frente) | NE / NW (de costas) |
|---|---|---|
| 1 | `capa` | `arma` (se na mão do lado oposto à câmera) |
| 2 | `corpo` | `corpo` |
| 3 | `roupa` | `roupa` |
| 4 | `botas` | `botas` |
| 5 | `armadura` (+acento) | `armadura` (+acento) |
| 6 | `cabelo` | `capa` (+acento) |
| 7 | `elmo` (+acento) | `cabelo` |
| 8 | `mao2` (+acento) | `elmo` (+acento) |
| 9 | `arma` (+acento) | `mao2`, `arma` (+acento) |

Regra para não precisar de camadas "frente/trás" por peça: **a oclusão é assada no render**. Cada peça é renderizada com o corpo (e a armadura base) como *holdout*, então a parte da espada atrás do tronco já sai recortada e a peça pode ficar por cima. Só `capa` muda de lugar por direção (abaixo do corpo de frente; sobre a armadura de costas). Se um caso real falhar (ex.: escudo no braço do lado oposto em NE), basta mudar **uma linha** de uma tabela `Z_POR_DIRECAO[slot][dir]` ("frente" | "tras"); a tabela é dado, não código espalhado. A tabela é validada visualmente no M2 com a espada.

- **Animações** (parado, andar, ataque, skill, morte, e também hit e esquiva, que já existem em `sprites-core.ts`): a ordem é a **mesma** em todas; todas as camadas renderizam todas as animações (a morte inclui as peças caindo junto, pois são o mesmo esqueleto).
- **Espelhamento:** SW/NW usam `flipX` em **todas** as camadas (mesmo quadro, mesmo pivô, mesma origem), então a tabela de SE/NE vale para SW/NW. **Decisão aprovada (§9): as camadas assimétricas (arma, mão secundária, capa) são desenhadas nas 4 diagonais e não espelham**; corpo e peças simétricas (armadura, elmo, botas, roupa, cabelo) ainda espelham em SW/NW.

## 2. Formato dos assets e as duas alternativas

### 2.1 Convenção

- Quadro **128x128**, pivô **(64, 104)**, **mesmo pivô e mesmo tamanho em todas as camadas**. Escala 0,5 no mundo (igual ao hoje).
- Um **atlas por `slot × variante × pose-set × grupo de animações`**, PNG indexado ≤ 32 cores + JSON Phaser (nomes de quadro `anim_dir_NN`, como hoje, para a camada poder copiar o nome do quadro do corpo).
- Nome: `assets/characters/layers/<slot>_<variante>_<posset>_<grupo>.png|json`, tudo minúsculo com sublinhado. Exemplos: `corpo_warrior_m1_loco.png`, `armadura_couraca_ferro_warrior_m_combat.png`, `armadura_couraca_ferro_warrior_m_combat_acento.png`.
  - `posset` = classe (`warrior|archer|cleric|mage`): ataque e skill mudam por classe; equipamento já é exclusivo de classe via `ItemDef.cls`. Itens sem `cls` (ex.: capa) são renderizados em cada pose-set que os usa.
  - Para peça que serve m/f com forma diferente, sufixo `_m`/`_f` (o encaixe muda; os 2 personagens de cada gênero compartilham o mesmo corpo, ver §5).
  - `grupo`: **`loco`** (idle, walk, hit, dodge: 16 quadros/direção) e **`combat`** (attack, skill, death: 18 quadros/direção). `combat` só carrega na primeira luta vista ou ao entrar em zona de combate.
- Peça **simétrica** (2 direções desenhadas, SE e NE): 34 × 2 = **68 quadros** (`loco` 32 + `combat` 36). Peça **assimétrica** (arma, mão secundária, capa; 4 diagonais desenhadas): 34 × 4 = **136 quadros** (`loco` 64 + `combat` 72), pois SW/NW têm quadros próprios (`walk_sw`, `walk_nw`…; o `pickDirection` já prefere a direção própria quando existe). Premissas de duração: idle 4, walk 6, attack 6, skill 6, hit 2, dodge 4, death 6 (o atlas atual tem 60 quadros em 14 tags, mesma ordem de grandeza).
- **Trim permitido nos atlas de camada** (mudança no M1: `validateAtlasJson` hoje rejeita). O Phaser já posiciona quadros com trim por `spriteSourceSize`. Sem trim, um elmo ocuparia 4,4 MB de GPU para ~8% de pixels úteis.
- Âncora: cada quadro vem com o canvas 128x128 completo no `sourceSize`, então a peça trimada cai no lugar certo sem pivô próprio. Peças de mão têm ponto de empunhadura só na arte (fica na imagem).

### 2.2 Alternativa A: camadas empilhadas no cliente (recomendada)

O `ActorView` mantém o sprite do corpo como mestre e um sprite filho por camada ativa. A cada atualização cada filho faz `setFrame(corpo.frame.name)`, `flipX`, posição e `depth = depth do ator + i*0.001`. Só o corpo tem objeto de animação do Phaser (os filhos **não** criam anims); os atlas das camadas precisam só ter os mesmos nomes de quadro.

### 2.3 Alternativa B: composição pré-assada por combinação

(B1) Gerar no Blender uma folha por combinação: inviável. Um recorte modesto (8 corpos x 3 cabelos x 6 armas x 4 armaduras x 4 elmos x 3 botas x 3 capas x 8 raridades) dá ~**500 mil** folhas de 4,4 MB; mesmo só 1 classe com 1 corpo dá ~14 mil.
(B2) Compor **em tempo de execução** (RenderTexture por "assinatura de visual", cache LRU): sem arte extra; custo é CPU/GPU na primeira vez (~68 quadros x ~7 camadas = ~480 desenhos por visual), mais uma textura cheia por visual, e invalida ao trocar de peça ou raridade.

### 2.4 Comparação com números (premissas em itálico)

*Cena de cidade: 20 jogadores visíveis; atlas trimados (área útil média por camada ~15% do quadro, +30% de empacotamento); `loco`+`combat` residentes.*

| | A: camadas | B2: bake em runtime | B1: pré-assado |
|---|---|---|---|
| Memória de GPU por camada-variante (68 quadros) | 4,45 MB sem trim; **~0,9 MB com trim** | n/a | n/a |
| Variantes residentes na cena (6 corpos, 2 roupas, 5 cabelos, 10 armaduras, 8 armas, 4 elmos, 4 botas, 3 capas, +9 acentos ≈ 51) | **~46 MB** (sem trim: ~230 MB, estoura celular) | 20 visuais x 1,6 MB (trim) = ~32 MB **mais** as camadas-fonte (~46 MB) enquanto compõe | ~20 x 4,4 MB = ~89 MB |
| Sprites por frame | 20 x ~6 = **~120** (CPU trivial) | 20 | 20 |
| Draw calls de personagens (Phaser 3.80 junta até N texturas por lote; N costuma ser 8 a 16 no celular) | ~**15 a 40** (estimativa; ordem z intercala texturas) | ~5 a 10 | ~5 a 10 |
| Trocar peça/raridade | instantâneo (setFrame/tint) | recompor (~480 desenhos) | n/a |
| Arte a gerar | por peça (escala linear) | por peça | por combinação (explode) |
| Download (PNG indexado ~2 KB/quadro) | ~140 KB por camada-variante; ~**7 MB** para ver as 51 acima, sob demanda | igual a A | enorme |

### 2.5 Medição real do M1 (12/12/2026)

Prévia `http://localhost:5173/camadas.html` (`?bench=1` mede sozinha; botão "Medir"). Camadas = **placeholders** do Guerreiro (corpo, couraça + acento, espada + acento; 5 atlas `loco` trimados, **1,75 MB de textura no total**; `combat` baixa só no 1º ataque, +0,9 MB). GPU: AMD RX 6600M (ANGLE/D3D11), Chrome embutido no app. Média de ~4 s andando:

| Atores | Sprites | CPU lógica+sync (ms/quadro) | Draw calls | (base: 1 sprite/ator) lógica / draw calls |
|---|---|---|---|---|
| 1 | 5 | 0,27 | 1 | 0,19 / 1 |
| 10 | 56 (inclui cópias aditivas) | 0,32 | 13 | 0,23 / 1 |
| 30 | 174 | 0,70 | 9 | 0,24 / 1 |

- **FPS não medido de forma confiável**: o painel do navegador do app estava oculto e o Chrome limitou o `requestAnimationFrame` (até o modo base com 1 sprite caiu para ~30 e 4 FPS). Falta rodar "Medir" num celular e num PC com a aba em primeiro plano.
- Custo de CPU das camadas é pequeno (0,7 ms com 30 atores). O risco real é **draw calls**: a cópia aditiva (Lendário+, só os 8 mais próximos) e a mistura de texturas quebram o lote; 13 com 10 atores, dentro da meta (≤ 60).
- Memória: bem abaixo da estimativa da tabela acima porque as peças de teste são simples; os números reais só valem com a arte do M2.

**Recomendação: A.** É a única que escala linearmente com a arte, aceita trocar equipamento e raridade ao vivo e é testável pelo servidor (só ids). Riscos de A (CPU de muitos sprites, draw calls) são medidos no M1, com **metas: ≤ 60 draw calls totais na cena, 60 FPS num celular médio com 20 jogadores**. Se estourar, ligar B2 **só** para jogadores distantes/parados (otimização futura, sem mudar assets nem rede). Meta de memória: ≤ 80 MB de texturas de personagem no celular, com despejo LRU de camadas fora de vista.

## 3. Raridade por cor

Opções comparadas:

| Opção | Cores | Memória | Brilho | Veredito |
|---|---|---|---|---|
| (a) **Camada `_acento` cinza + `setTint` por raridade** (já previsto no pipeline) | camada de acento = 3 tons; 8 raridades saem do **tint em runtime**, não da paleta | +1 camada-variante por peça com acento (~+30% no total, pequena porque é trimada) | tween de intensidade do tint | **recomendada** |
| (b) Paleta indexada 32 cores trocada por shader | 32 cores com 4 a 6 reservadas para acento | zero extra | no shader | pipeline próprio do Phaser: quebra lote de draw call e arrisca celulares; deixar como evolução se a memória apertar |
| (c) 8 variantes pré-renderizadas | 8x as cores e os arquivos | x8 | assado | descartada (escala mal e foge de "mesmo modelo, cor muda") |

Detalhes de (a):
- A cor vem de `RARITY_COLOR` (`items.ts`, ordem Lixo→Normal→Incomum→Raro→Épico→Lendário→Mítico→Ancestral). Lixo e Normal podem usar tint neutro (sem acento aceso).
- **Brilho de épico em diante:** (1) pulso suave de brilho no tint do sprite de acento (sem sprite extra); (2) de Lendário em diante, uma cópia aditiva (`ADD`) do acento com alfa pulsando, **limitada aos 8 jogadores mais próximos** (blend `ADD` quebra lote); (3) o círculo atual de `weapon-aura.ts` fica até esse caminho substituí-lo e então sai.
- Limite de cores: **32 por arquivo de atlas**, não por imagem composta (que passa disso na tela, como já acontece hoje com corpo 12 + couraça 9 + espada 5 + acento). Os 8 tints não entram em arquivo nenhum. Pendência: confirmar essa leitura da regra (pergunta 4).
- Famílias "Ferro" (Lixo a Raro) e "Abissal" (Épico a Ancestral) de `PIPELINE_PERSONAGENS_3D.md` §7.1 continuam pendentes; este desenho funciona com 1 ou 2 modelos por família (a 2ª só dobra os atlas **daquela** família).

## 4. Rede e servidor

Princípio: o cliente **nunca** manda aparência; o servidor deriva do que está equipado (autoritativo) e replica ids.

- **Novo campo `look` (string) no `Player`**, ao lado de `weaponRarity` (`entities.ts:39`), calculado onde `weaponRarity` é hoje (`ZoneRoom.ts:788`, depois de equipar/desequipar/aplicar build) e na entrada do jogador. Formato posicional e fixo, ex.: `m1.h2|swd_ferro:2|-|elm_x:0|couraca_ferro:3|-|-`: `corpo.cabelo` seguido de `weapon|offhand|helmet|armor|boots|cape`, cada um `visual:indiceRaridade` ou `-`.
- Tamanho: ~70 a 90 bytes por jogador, enviado na entrada e **só quando muda** (delta do Colyseus). 20 jogadores ≈ 1,8 KB iniciais; desprezível ante posição (que muda todo tick).
- **Campo novo `ItemDef.visual?: string`** (família visual; padrão = o próprio `id`), para que várias variantes mecânicas (ex.: `+refino`, afixos) partilhem o mesmo modelo. **Não** replicar refino, afixos, gemas nem nível: continuam só no `Evt.Inspect` (`ZoneRoom.ts:337`), sob pedido.
- `corpo` (0..3 por classe) e `cabelo` passam a ser colunas do personagem (migração de banco, escopo do marco M7; antes disso, padrão 0 por classe).
- `weaponRarity` pode ser derivado de `look` e removido depois que o cliente parar de usá-lo (compatibilidade: manter os dois durante a transição).
- **Cliente:** parse de `look` por jogador; ids desconhecidos ou atlas ausentes simplesmente **não desenham** aquela camada (mesmo comportamento tolerante de `loadAtlases` hoje). Carrega atlas sob demanda (§2) e despeja por LRU.
- **Visibilidade:** `look` é aparência pública (como na maioria dos MMOs). `gmInvis` continua escondendo o jogador por inteiro. "Nome oculto no PvP" ainda não existe no código: se vier, esconde só o nome/placa; classe, corpo e equipamento continuam visíveis e, juntos, identificam jogador. Opção barata para quem quiser anonimato real nas zonas de PvP: o servidor envia um `look` uniformizado (só silhueta de classe e raridade) a quem não é do grupo. Decisão em aberto (pergunta 5).
- O servidor continua decidindo tudo que vale (dano, colisão, equipar); `look` não tem efeito de jogo.

## 5. Personagem base e criação

- **4 personagens por classe = 2 masculinos + 2 femininos, só visuais.** Proposta técnica: dois **corpos** por classe (m, f) e os dois personagens de cada gênero diferem por **rosto e cabelo** (camada `cabelo` e um tom de pele via tint do corpo). Assim os atlas de corpo/roupa/equipamento são **2 por classe (m, f)** e não 4, e a arte "personagem 1 vs 2" é só cabelo/rosto. Se o usuário quiser corpos de forma diferente também, o custo de **toda** peça de equipamento dobra (ver pergunta 2).
- `roupa` básica é a camada 3 (ou `roupa` ausente se `armor`). Novo personagem nasce com `look` = `corpo.cabelo` + roupa, sem arma (regra de nascer sem equipamento é de jogo e fica fora deste documento).
- **O que muda na tela de criação:** mostra o boneco montado pelo **mesmo** renderizador do jogo (corpo + roupa + cabelo, parado, SE), 4 miniaturas por classe com seta de troca, e envia ao servidor só `cls` + `corpo` (0..3) (+ `cabelo`); o servidor valida o intervalo. Reaproveitar o `ActorView` em um modo "sem mundo" (sem sombra/placa).
- Personagens já existentes: assumem `corpo` 0 da classe e cabelo 0 (sem troca forçada).

## 6. Plano em etapas (marcos)

Corte vertical mínimo (**M1+M2**): **Guerreiro, corpo masculino 1, slots corpo + roupa + armadura (couraça) + arma (espada), 2 raridades (Normal e Épica, só por tint), 4 diagonais (SE/NE desenhadas, SW/NW espelhadas), idle + walk**. Prova: empilhamento, z-order, ocultar roupa sob a armadura, espelhamento, tint por raridade, brilho, memória e draw calls.

| Marco | Entrega | Arte (usuário gera/aprova) | Quadros |
|---|---|---|---|
| **M0 (concluído 12/12/2026)** | Este documento aprovado + respostas da §7 (ver §9) | 7 perguntas respondidas | 0 |
| **M1** | Cliente: `ActorView` em camadas (frame-sync, flip, `Z_POR_DIRECAO`, trim permitido, tint, fallback), `loco/combat`, métricas de FPS/draw calls/memória; testes unitários em `sprites-core`. Roda com as camadas atuais do `warrior` (corpo+couraça+espada já renderizados) sem arte nova | nenhuma (usa o que o `personagem_mh.py` já gera) | 0 novos |
| **M2** | Corte vertical em arte: corpo m1, roupa, couraça, espada + `_acento`; idle+walk, SE+NE; provas na cena de teste | rodar `personagem_mh.py`+`pos_camadas.py` (`--dirs se,ne,sw,nw` para espada e acento); **aprovar**: tabela de z-order, encaixe, tint Normal x Épica | corpo, roupa, couraça e acento da couraça 4 x 20 + espada e acento da espada 2 x 40 = **160** (era 120) |
| **M3** | Rede: `ItemDef.visual`, `Player.look`, derivação no servidor, cliente lê `look` dos outros jogadores; testes do servidor (look muda ao equipar, não vaza refino) | nenhuma | 0 |
| **M4** | Demais slots do Guerreiro: elmo (cabelo oculto), botas, capa (z por direção), mão secundária; arma 2 mãos | 1 peça por slot (ferro) + acento; aprovar capa de frente e de costas | simétricas (elmo, botas) 2 x 20 x 1,5 = 60 + assimétricas (capa, mão secundária) 2 x 40 x 1,5 = 120 = ~**180** |
| **M5** | `combat`: attack, skill, hit, dodge, death em todas as camadas, carregamento sob demanda | animações de combate do Guerreiro para todas as camadas | +36 x 2 por camada simétrica e +36 x 4 por assimétrica (~**650** para o conjunto do M4 e do M2; o corpo também desenha as 4 diagonais em `combat`, ver §9) |
| **M6** | Arqueiro, Clérigo, Mago (pose-sets e primeiras peças) | 1 corpo + 1 arma + 1 armadura por classe + animações | ~3 x (**700**) |
| **M7** | Corpos femininos, 4 personagens por classe, tela de criação, migração de banco | 4 corpos f + roupa f + 8 cabelos/rostos; refazer o encaixe das peças em f | ~**1.400** + peças em f |
| **M8** | 8 direções e famílias restantes; opcional B2/paleta shader se a medição pedir | 5 direções desenhadas em vez de 2; novas famílias de itens | +150% por camada |

Volume total de longo prazo, **reestimado após as decisões da §9** (premissa **~23 famílias por classe**: 11 simétricas = elmo, armadura, botas; 12 assimétricas = arma, mão secundária, capa; 4 classes, 2 corpos, +50% de acento, 2 modelos Ferro/Abissal por família): por classe e corpo, 11 x 68 + 12 x 136 = 2.380 quadros; x 2 modelos x 2 corpos x 4 classes x 1,5 ≈ **57 mil quadros** (antes 19 mil; ≈ 115 MB de PNG indexado, baixado sob demanda; sem os 2 modelos seriam ~28 mil). Cada família nova custa ~140 a 270 quadros por corpo (simétrica x assimétrica); é arte automatizável pelo script, o gargalo humano é **modelar e aprovar**, não renderizar.

## 7. Riscos e perguntas em aberto

Riscos principais: (1) memória/draw calls no celular com 20+ jogadores (mitigações: trim, `loco/combat`, LRU, B2 por distância; medido no M1); (2) oclusão errada entre peças (mitigação: tabela `Z_POR_DIRECAO` e holdout; caso extremo = camadas `_b` só nas peças com problema); (3) arma trocando de mão ao espelhar; (4) combinatória de arte se os corpos diferirem demais; (5) rigidez de `validateAtlasJson` (muda no M1); (6) personagens existentes e itens sem `visual`/atlas devem degradar para o desenho atual (círculo/atlas de classe), sem quebrar.

Perguntas (responda com a letra):

1. **Armadura cobre tronco + pernas (um slot), ou criar slot de calça?** a) um slot (recomendado) · b) slot de calça (mais arte e mais um slot no jogo).
2. **Os 4 personagens por classe diferem por:** a) só rosto/cabelo, 2 corpos m/f por classe (recomendado) · b) 4 corpos de forma diferente (arte x2 em tudo) · c) só 2 por enquanto (m/f).
3. **Arma na mão direita vira esquerda nas direções espelhadas (SW/NW):** a) aceitar (recomendado) · b) desenhar as 4 diagonais (2 a mais por camada com assimetria: arma, mão secundária, capa) · c) só nas armas.
4. **Limite de 32 cores vale:** a) por arquivo de atlas/camada (recomendado) · b) por imagem composta na tela (inviável com camadas).
5. **No PvP, identidade visual:** a) nome oculto, aparência pública (recomendado, mais simples) · b) o servidor uniformiza `look` para quem não é do grupo · c) sem ocultação.
6. **Brilho de Lendário+:** a) pulso no acento + cópia aditiva só para os 8 mais próximos (recomendado) · b) só pulso · c) partículas (mais pesado no celular).
7. **Famílias "Ferro" e "Abissal" por arma/armadura (§7.1 do pipeline):** a) 2 modelos por família (Épico+ muda a forma) · b) 1 modelo, só a cor muda (menos arte, mas menos diferença visual).

## 8. Recomendação (resumo)

Camadas empilhadas no cliente (A), com 9 slots visuais, oclusão assada pelo holdout do Blender, atlas **trimados** `loco`/`combat` por camada e carga sob demanda, raridade por camada `_acento` tingida em runtime, e rede com um único campo compacto `look` derivado pelo servidor. Começar pelo corte vertical M1+M2 (Guerreiro, corpo + roupa + couraça + espada, Normal e Épica, idle+walk) e só então abrir rede (M3) e demais slots.

## 9. Decisões aprovadas (12/12/2026)

| # | Decisão | Efeito neste documento |
|---|---|---|
| 1 | a) **Um slot de armadura** (tronco + pernas) | sem slot de calça; 9 slots visuais mantidos |
| 2 | a) 4 personagens por classe = **2 corpos (masc/fem)**, variação só de rosto, cabelo e cor | corpo/roupa/equipamento por gênero (m/f), não por personagem |
| 3 | b) **Desenhar as 4 diagonais** das peças assimétricas: arma, mão secundária e capa não espelham em SW/NW; corpo e peças simétricas ainda espelham | peças assimétricas passam de 68 para **136 quadros**; M2 de 120 para **160** quadros; total de longo prazo de 19 mil para **57 mil** (com a decisão 7) |
| 4 | a) **32 cores por arquivo de atlas/camada** | §3 confirmada; os tints de raridade não entram na conta |
| 5 | a) **Nome oculto, aparência pública** | `look` replicado a todos; sem uniformização por PvP |
| 6 | a) Pulso no acento + cópia aditiva só para os **8 mais próximos** | como na §3 |
| 7 | a) **2 modelos por família** (Ferro: Lixo a Raro; Abissal: Épico a Ancestral) | dobra os atlas de cada família; contado no total acima |

Consequências a validar no M2 (não são decisões):
- **Corpo e mão da arma:** o punho fechado da mão da arma só espelha bem em pose parada/andando; no `combat` (ataque, skill) o braço da arma é assimétrico, então o corpo deve ser **desenhado nas 4 diagonais no grupo `combat`** (+36 quadros por corpo e pose-set; já contado no M5). Se o espelho do corpo em `loco` mostrar a mão errada, o `loco` também passa a 4 diagonais.
- Com SW/NW desenhadas, a tabela `Z_POR_DIRECAO` ganha 4 colunas (uma por diagonal), sem mudar o mecanismo.
- A "pergunta 3" e as demais da §7 ficam como histórico; todas respondidas.

## 10. M2 entregue (12/12/2026): corte vertical em arte real

Guerreiro, corpo masculino 1, **arte renderizada** por `tools/arte3d/personagem_mh.py` (`--pecas roupa,couraca,espada --dirs se,ne,sw,nw`) + `tools/arte3d/pos_camadas.py ... --camadas assets/characters/layers`. Substitui os placeholders do M1 (os `*_combat` placeholders foram removidos; `combat` volta no M5).

| Camada | Arquivo (`assets/characters/layers/`, grupo `loco`) | Direções desenhadas | Quadros |
|---|---|---|---|
| corpo | `corpo_base_warrior_m1` | 4 | 56 |
| cabelo | `cabelo_curto_warrior_m1` | SE, NE (SW/NW espelham) | 28 |
| roupa básica | `roupa_basica_warrior_m` (some sob a couraça) | SE, NE | 28 |
| couraça + acento | `couraca_ferro_warrior_m`, `couraca_acento_ferro_warrior_m` | SE, NE | 28 + 28 |
| espada + acento | `espada_ferro_warrior_m`, `espada_acento_ferro_warrior_m` | 4 (assimétrica) | 56 + 56 |

Idle 6 + walk 8 quadros por direção. Cores: pele (corpo, cabelo, roupa) 14 + equipamento 15 + contorno ≈ 30 por conjunto, dentro do limite de 32 por atlas. Prévia: `/camadas.html` (Nu × Normal × Épica; botões de direção e idle/walk). Prints em `docs/prints/modular/`.

Medição na prévia (Chrome do app, aba em primeiro plano, RX 6600M, monitor ~165 Hz; **não vale para celular**): 30 atores = 204 sprites, **9 draw calls**, CPU lógica 0,24 ms/quadro, FPS no teto do monitor; 3,2 MB de textura (7 atlas `loco`). Falta repetir num celular médio.

**Aprovado pelo usuário (12/12/2026):** corpo/aparência do personagem; ordem de camadas (§1.2); espada mais larga (feito); tint Normal × Épica **só para este primeiro momento** (o acento final do jogo será maior: ombreiras, friso etc.); cabelo discreto.

**Regra de encaixe decidida:** a armadura (peitoral) cobre tronco, quadris, braços até as mãos e pernas até o tornozelo; as **botas** assumem a partir da canela; o **elmo** cobre a cabeça inteira; a **capa** cobre as costas. Roupa básica e cabelo somem sob armadura e elmo, respectivamente.

**Correção pós-revisão:** em SW/NW o espelho de SE/NE deslocava a couraça do corpo (a pose não é simétrica). Agora corpo, cabelo, roupa, couraça e espada têm as **4 diagonais desenhadas** (56 quadros por camada em `loco`; atlases ainda abaixo de 1 MB cada).

## 11. M4 entregue (12/12/2026): elmo, botas, capa e escudo do Guerreiro

Atlas `loco` (idle 6 + walk 8, **4 diagonais desenhadas**, 56 quadros cada, ≤ 32 cores por atlas) em `assets/characters/layers/`: `elmo_ferro_warrior_m`, `botas_ferro_warrior_m`, `capa_ferro_warrior`, `escudo_ferro_warrior`, cada um com par `_acento`. Slots: elmo = `elmo` (cobre a cabeça inteira; o cabelo some), botas = `botas` (da canela para baixo, por baixo da couraça na ordem de camadas), capa = `capa`, escudo = `mao2`. `Z_POR_DIRECAO` não foi alterada (a capa fica sob o corpo de frente e sobre a couraça de costas). Como a paleta de equipamento é compartilhada, os atlas da couraça e da espada foram regerados. Prévia: `/camadas.html` (botões nu / completo / peças). Prints: `docs/prints/modular/m4_walk_*_estados.png` (nu, roupa, botas, couraça, capa, elmo, espada, escudo, completo). **A aprovar:** encaixe de cada peça, z-order da capa e do escudo.

## 12. M5 entregue (13/12/2026): combate em camadas (Guerreiro)

Todas as 15 camadas do Guerreiro (corpo, cabelo, roupa, couraça, botas, capa, elmo, espada, escudo + acentos) agora têm as animações de combate, **4 diagonais desenhadas**, renderizadas por `tools/arte3d/personagem_mh.py` (Blender, sem créditos Tripo) e empacotadas por `pos_camadas.py` (≤ 32 cores por atlas).

| Grupo | Animações (quadros por direção) | Quadros por camada | Quando carrega |
|---|---|---|---|
| `loco` | idle 6, walk 8, **hit 2**, **dodge 5** | 84 | ao criar o personagem |
| `combat` | **attack 5, skill 6, death 5** | 64 | na primeira ação de combate vista (`pedirCombate`) |

- `attack` = golpe horizontal (`attack1`), `skill` = Investida (`skill1`); as demais poses de golpe (`attack2/3`, `skill2/3`, `ultimate`) já existem no script e entram quando as skills ganharem animação própria no cliente.
- **Novas poses** (`hit`, `death`): chaves `t1/t2` (recuo) e `m1..m4` (queda para trás) em `GOLPE_CHAVES`, com os parâmetros novos `tomba` (giro do corpo em torno do quadril) e `afunda`.
- `hit` e `dodge` ficam no `loco` (regra de `grupoDaAnim`), então os atlas `loco` foram regerados (a paleta de equipamento é compartilhada).
- Sincronia: o cliente já resolvia `[combat, loco]` por camada (M1); nada de código novo no `ActorView`. A prévia `/camadas.html` ganhou os botões ataque, skill, dano, esquiva e morte (morte alterna morto/vivo a cada 2,2 s).
- Memória estimada na GPU (RGBA, atlas 512 × altura): `loco` 8,7 MB + `combat` 7,8 MB por conjunto completo de 15 camadas; só o `loco` fica residente até a primeira luta.
- Prints: `docs/prints/modular/m5_combate_{se,ne,sw,nw}.png` (linhas: dano, esquiva, ataque, skill, morte; personagem completo, acento laranja = Normal/Épica de prévia).
- **A aprovar:** poses de dano e morte (novas), encaixe das camadas durante o golpe (capa, escudo e espada), e o recorte do quadro de 128 px: na direção SE o 1º quadro do ataque encosta na borda esquerda (a lâmina estendida) e pode ser cortada.
- `?camadas=1` continua desligado por padrão; com o `combat` pronto, ligar por padrão é o passo seguinte (decisão do usuário).

**Roupão do Mago (M6):** a camada `armadura` cobre tronco, braços, mãos e pernas até a canela (barra acima do tornozelo); **cabeça e pés ficam para as camadas de elmo e calçado**. O capuz pontudo é a camada `elmo` (`mage_helmet`, esconde o cabelo, sem acento) e as sandálias de pano são a camada `botas` (`mage_boots`, tira de acento). Azul e dourado são fixos; a cor da raridade fica na gema do peito, no orbe da varinha e na tira da sandália. A veste longa do Clérigo segue a mesma regra (barra acima dos pés). Print: `docs/prints/modular/m6_mago_roupao_elmo_sandalias.png`.

**Arqueiro (M6, ajuste):** a camada `armadura` (gibão) agora inclui a calça e cobre as pernas até a canela; cabeça e pés ficam para as camadas de elmo e calçado. O capuz do Caçador é a camada `elmo` (`archer_helmet`, esconde o cabelo, sem acento) e os sapatos de couro simples são a camada `botas` (`archer_boots`, tira de acento). Nome exibido: "Sapatos de Mata" (só `GEAR_NAMES`; ids e visual iguais). Print: `docs/prints/modular/m6_arqueiro_calca_capuz_sapatos.png`.
