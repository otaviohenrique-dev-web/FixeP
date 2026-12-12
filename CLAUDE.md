# FrixeP: contexto para assistentes de IA

> **Este é um projeto que JÁ EXISTE.** Nunca crie um projeto novo, nunca pergunte qual stack ou tipo de aplicação
> usar (React, Next.js, Python...) e nunca use assistentes de "criação/configuração de projeto". Trabalhe sempre
> sobre este repositório: https://github.com/otaviohenrique-dev-web/FixeP

## Plano oficial
O roadmap e os requisitos vigentes estão em **[Documentação Oficial/RELATORIO_ESTADO_E_REQUISITOS.md](Documentação%20Oficial/RELATORIO_ESTADO_E_REQUISITOS.md)**. Em caso de divergência sobre prioridades, fases ou estado do produto, esse relatório prevalece sobre documentos anteriores em `docs/`. As tarefas operacionais de produção (credenciais, backup e hospedagem) exigem validação no ambiente real; não marque uma fase como concluída por uma alteração apenas local.

## O que é
MMO RPG 2D isométrico de fantasia sombria, jogado no navegador (computador e celular). Servidor autoritativo:
o cliente envia só intenções (mover, usar ação) e o servidor decide todos os resultados.

## Tecnologia
- **Cliente:** TypeScript, Phaser 3, Vite (`packages/client`)
- **Servidor:** Node.js, Colyseus, Express (`packages/server`)
- **Compartilhado:** regras e tipos usados pelos dois (`packages/shared`)
- **Banco:** PostgreSQL. Sem `DATABASE_URL` o servidor usa um banco embutido (PGlite, pasta `.data/`); em produção, Supabase.
- **Deploy atual conforme o plano oficial:** cliente estático no Render; servidor Node via túnel Cloudflare; banco no Supabase. O guia `docs/DEPLOY_SUPABASE_RENDER.md` descreve uma configuração alternativa e não substitui o estado registrado no plano oficial.

## Estrutura
```
assets/      toda a arte (characters, monsters, npcs, tiles, props, ui, fx, cosmetics, source)
docs/        guias (ART_GUIDE.md, DEPLOY_SUPABASE_RENDER.md, SETUP_DEV_ARTE.pdf)
packages/    client/  server/  shared/   (código)
```

## Comandos (Windows)
No PowerShell use **`npm.cmd`** no lugar de `npm` (o PowerShell bloqueia scripts).
```
npm.cmd install            # instalar dependências (raiz do projeto)
npm.cmd run dev:server     # servidor em http://localhost:2567
npm.cmd run dev:client     # cliente em  http://localhost:5173
npm.cmd run typecheck      # confere os tipos de todos os pacotes
```
Para jogar em desenvolvimento: abrir http://localhost:5173, "Jogar como convidado", criar personagem (4 classes:
Guerreiro, Arqueiro, Clérigo, Mago).

## Ambiente local
Arquivo `.env` na raiz (ignorado pelo Git). Para desenvolvimento bastam 3 linhas, que **não são segredos**:
```
JWT_SECRET=qualquer-texto-longo-so-para-desenvolvimento-local-123456
SERVER_URL=http://localhost:2567
CLIENT_URL=http://localhost:5173
```
Não é preciso Google, Discord nem Supabase para desenvolver.

## Git
- A branch **`main` é protegida**: ninguém envia direto. Todo trabalho vai por **branch própria + Pull Request**.
- Nomes de branch: `feat/...` (código e arte), `docs/...` (documentação).
- Nunca use `git push --force`, `git reset --hard` ou `git clean` sem explicar o risco e pedir confirmação.
- Arquivos de arte pesados (`.psd`, `.aseprite`, PNG em `assets/`, `.wav`...) ficam no **Git LFS** (`git lfs install` uma vez por máquina).

## Segurança
- Nunca peça, leia, imprima ou grave senhas, tokens, chaves de API ou o conteúdo de `.env`.
- Nunca faça commit de `.env`, `.data/` ou `node_modules/`.
- O login no GitHub é feito pela própria pessoa, no navegador.

## Papéis
Projeto solo: uma pessoa cuida de código (`packages/`), arte (`assets/`, `docs/ART_GUIDE.md`), banco, deploy e integração. Não há mais dev de arte nem divisão de papéis.

## Especificações de arte (resumo; completo em `docs/ART_GUIDE.md`)
- Pixel art. Tile do chão **64 x 46 px** (câmera inclinada a ~45°, estilo Albion; decidido em 27/11/2026, antes era 64 x 32). Medidas no código: `packages/client/src/iso.ts`. Personagens em quadro de **128 x 128 px** com até **32 cores** (padrão desde 27/11/2026; o jogo desenha em escala 0,5, então ocupa o mesmo espaço do antigo 64 x 64 e fica mais nítido no zoom; arte antiga em 64 x 64 ainda é aceita). Sem dithering; um tamanho de quadro por atlas.
- Direções: **decidido (17/11/2026) começar com 4 diagonais** (desenhar SE e NE; o jogo espelha SW e NW). As 8 direções (5 desenhadas + 3 espelhadas) entram depois, no marco M8 de `docs/GUIA_ARTE_INICIAL.pdf`.
- Entrega: PNG com transparência + JSON de atlas no formato do Phaser; atlas de no máximo **2048 x 2048 px**.
- Nomes de arquivo em minúsculas, com sublinhado, sem acento nem espaço (ex.: `warrior_walk_se_00.png`).
- Finais em `assets/<categoria>/`; editáveis (`.aseprite`, `.psd`) em `assets/source/`.
- Ícones de item: `item_<id>.png` (48 x 48 px). Sem iluminação pintada no sprite (dia e noite são feitos por código).

## Testes (dev principal)
Suítes em `packages/server/test/` (anti-trapaça, persistência, inventário, classes). Instruções no `README.md`.

## Histórico consolidado de implementações

Este registro resume o estado entregue ao projeto até dezembro de 2026. A `main` contém as mudanças dos PRs indicados; branches de trabalho fechados não devem ser tratados como funcionalidades ativas.

### Mapas, sandbox e Brasalume

- **PR #230:** preview isolado de mapas Tiled (`.tmj`), com suporte às camadas e visualização sem iniciar o jogo completo.
- **PR #231:** base da Fase 2 sandbox: quatro áreas iniciais (Brasalume e três zonas de `240x240`), regras de travessia a pé/montado, coleta Tier 1–3, portais, spawns e territórios.
- **PR #232:** loader compartilhado de `.tmj`, matriz de colisão, nós de coleta, portais, spawns, territórios e camadas de tiles; carregamento/cache no servidor com validação de recursos e colisões; renderização isométrica com viewport culling no cliente.
- **PR #234:** caminhos de Brasalume em escala `120x120`, pátio de arena, distribuição de caminhos e sincronização de colisões.
- **PR #235:** liberação do mapa completo de Brasalume, casas e telhados, colisões autoritativas, limites de câmera/zoom e tratamento do terreno fora da área jogável.
- **PR #236:** muralhas e neblina do limbo, cercas com entradas, arena segura sem vegetação, cidadãos ambulantes e fixos, bonecos de treino, melhorias no chafariz e ambientação de cidade.

Brasalume usa câmera isométrica com tiles de chão `64x46`, caminhos pavimentados, perímetro com portão norte, arena cercada e colisão validada no servidor. Casas usam ordenação de profundidade e transparência parcial quando cobrem o personagem, mantendo o jogador visível.

### Treinamento e NPCs

- Foram adicionados três bonecos de dano e três bonecos de cura.
- Bonecos de dano exibem a vida reduzida durante o combo, nunca descem abaixo de 5%, acumulam o dano recebido e resetam após um curto período sem impacto.
- Bonecos de cura exibem a vida subindo com as curas recebidas, permitindo medir um combo completo do healer.
- Ossian foi reposicionado/corrigido para não ficar escondido pela casa.
- A cidade possui cidadãos adultos e crianças, alguns com movimento em loop e outros reservados para quests futuras.

### Inspeção, inventário e duelos

- O menu de interação de jogadores inclui **Inspecionar (Y)**.
- A inspeção replica a leitura visual do inventário: silhueta central e equipamentos posicionados nos slots correspondentes ao corpo.
- A inspeção exibe classe com ícone, nível, atributos e IP em destaque.
- O convite de duelo exibe o equipamento/set do desafiante, IP e bônus de conjuntos usando a mesma apresentação da inspeção.
- Duelos consensuais passaram a ser enviados ao jogador correto por nome/identidade do personagem, com integração WebSocket real.
- O convite permite duelo amistoso ou aposta em tostões, aceite/recusa e expiração automática; troca de equipamento durante convite pendente invalida o convite.
- O cartão de jogador selecionado foi reposicionado para não cobrir as barras de vida/energia.

### Servidor, banco e operação

- **PR #228:** produção exige `DATABASE_CA` para validar o certificado TLS do PostgreSQL/Supabase.
- **PR #233:** o servidor passou a usar o `.env` do projeto principal durante a inicialização operacional.
- O servidor é autoritativo para movimento, colisões, combate, coleta, inventário e duelos.
- O repositório está público neste momento para usar os runners padrão gratuitos do GitHub Actions. Os PRs experimentais de runner próprio (#240 e #241) foram fechados e seus branches remotos removidos.
- O PR #239 foi aprovado, passou por typecheck, suítes unitárias e quatro grupos de suítes do servidor, e foi integrado à `main` no commit `f004014`.

### Arte e pipeline

- A direção visual aprovada para Brasalume é medieval viva e segura, com paleta neutra, blocos irregulares, caminhos, vegetação moderada, casas iluminadas, comércio, cidadãos, animais domésticos, bancos, caixas, fogueiras e postes.
- Foram produzidas quatro artes PixelLab de referência para árvore, moradora, gato e banca de mercado. A aprovação visual foi registrada; a integração em volume e animações permanece uma etapa posterior.
- Arte nova deve seguir `docs/ART_GUIDE.md`: pixel art sem dithering, transparência, até 32 cores, quadros de personagem `128x128`, atlas Phaser de no máximo `2048x2048` e quatro diagonais iniciais.
