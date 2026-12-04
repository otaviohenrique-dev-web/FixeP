# Relatório Técnico de Estado Atual e Levantamento de Requisitos — FrixeP

**Base de análise:** Branch `origin/main` do repositório [`otaviohenrique-dev-web/FixeP`](https://github.com/otaviohenrique-dev-web/FixeP)  
**Último commit analisado:** `3d23c98` (`Merge pull request #221 from otaviohenrique-dev-web/dev`)  
**Data do levantamento:** 03/12/2026  

---

## 1. Visão Geral do Repositório

O **FrixeP** é um **MMORPG 2D isométrico (2.5D de apresentação) de fantasia sombria**, jogado no navegador (desktop e mobile/PWA), com **servidor autoritativo** em Node.js + Colyseus + Express, cliente em TypeScript + Phaser 3 + Vite, e banco PostgreSQL (Supabase em produção, PGlite embutido em desenvolvimento/testes).

### Métricas do Projeto (`origin/main`)
- **Arquivos rastreados no Git:** 674 arquivos
- **Pacotes (`workspaces`):**
  - `packages/client` (TypeScript, Phaser 3, Vite, PWA)
  - `packages/server` (Node.js, Colyseus, Express, `pg` / `@electric-sql/pglite`)
  - `packages/shared` (Regras de negócio, fórmulas, catálogos, tipos e constantes compartilhadas)
- **Banco de Dados:** 24 arquivos de migração SQL (`packages/server/migrations/001` a `023`, incluindo duas migrações `009_*` e `021_*`).
- **Quests em JSON:** 28 arquivos em `packages/server/data/quests/` (5 tutoriais, 17 cadeias de história, 6 contratos repetíveis pós-história).
- **Suítes de Teste:** 53 arquivos em `packages/server/test/` (entre testes unitários `.unit.ts` e testes de integração `.mjs` contra servidor real) + `packages/client/test/sprites-core.test.ts`.
- **Documentação existente:** 17+ arquivos em `docs/` (incluindo `PROGRESSO.md`, `ZONAS.md`, `ART_GUIDE.md`, `DIRECAO_ARTE.md`, `PIPELINE_PERSONAGENS_3D.md`, `SEGURANCA.md`, `BACKUP_RESTAURACAO.md`, `PAINEL_ADMIN.md`).

---

## 2. Estado Atual por Área (O que já está pronto vs. O que falta)

### 2.1. Núcleo de Gameplay e Combate
- **Classes jogáveis (4):** Guerreiro (tanque/controle), Arqueiro (dano/quebra de armadura), Clérigo (suporte/cura/escudo/purificação) e Mago (dano em área/controle/meteoro).
- **Efeitos visuais de classe:** Implementados recentemente para Guerreiro, Arqueiro (`archer-fx.ts` - PR #217) e Clérigo (`cleric-fx.ts` - PR #220).
- **Progressão e Builds:**
  - Nível máximo (`LEVEL_CAP`), sistema de Poder Total, 8 raridades (incluindo `Lixo` e `Ancestral` - PR #206).
  - **Variações de habilidades**, **Árvore de Talentos** (`talentos.ts`), **Loadouts / Builds** (3 slots salvos por personagem), **Sets de equipamento** e **Afixos**.
- **Combate e PvP:** Canalização de PvP, janela de proteção pós-portal (`ARRIVAL_SHIELD`), auto-poção configurável, buffs/debuffs, chefes de zona com resistência a controle (`BOSS_CC_RESIST`) e mecânica de *enrage*.

### 2.2. Economia, Itens e Social
- **Mochila, Equipamentos e Baú (Vault):** Funcionais, com atalhos de PC (`Shift+clique` para equipar/mover pilhas - PR #208) e persistência transacional.
- **Ofícios na Ferreira:** Craftar (armas e peças de set), Refinar, Desmontar e Engastar/Remover Gemas.
- **Economia:** Tostões e Óbolos de Sangue, Mercado/Casa de Leilões (`market.ts`), Troca direta entre jogadores (*Trade*).
- **Social:** Grupos (*Party*), Chat de zona e de grupo (`/g`), sistema de denúncias.

### 2.3. Quests, Tutorial e Pós-História
- Motor de quests orientado a dados (`packages/server/data/quests/`), Diário (tecla `J`) e Rastreador na HUD.
- 5 passos de tutorial, 17 missões da cadeia principal e **6 contratos repetíveis** do Garrick para pós-história (PR #215).

### 2.4. Conta, Segurança, Admin e Infraestrutura
- **Múltiplos personagens:** Até 4 por conta, com tela de seleção e **exclusão de personagem** com confirmação pelo nome (PR #218).
- **Moderação e Painel Admin:** Comandos `/silenciar`, `/banir`, `/desbanir`, `/denuncias`; Painel administrativo web (`packages/client/src/painel/`) e **Modo Deus** para GMs (`gm/modo-deus.ts`).
- **Telemetria:** Tabela `eventos`, registro de funil (login, criação, 1º abate, nível 5, saída).
- **Deploy atual:** Cliente estático no Render (`frixep.com`) e servidor Node local/VPS via túnel Cloudflare (`api.frixep.com`), banco no Supabase.

### 2.5. Arte, Mapas e Câmera (Ponto de atenção crítico)
- **Câmera:** Inclinada a 45° (losango `64x46 px`) com zoom no scroll do mouse (PR #205).
- **Personagens:** Sprites em `128x128` desenhados em escala `0.5` (PR #209). Pipeline de personagens 3D pré-renderizados no Blender documentado em `docs/PIPELINE_PERSONAGENS_3D.md` (`tools/arte3d/`).
- **Zonas e Mapas (`docs/ZONAS.md` - 27/11/2026):**
  - **Decisão oficial:** Mapas atuais (`48x48` e `36x36`) são **provisórios**. O alvo são zonas de **240x240 tiles** criadas no **Tiled (`.tmj`)**, **nunca mais por código**.
  - **Legado a remover:** `packages/client/src/town.ts` e `townart.ts` (Brasalume desenhada por código).
  - **Pendência de design:** Ainda não foram fechados os números de densidade de mobs, quantidade de dungeons, tipos de eventos e coleta de recursos por zona.

---

## 3. Diagnóstico Técnico: Gargalos e Dívidas Atuais

1. **Testes e Validação Visual (Pendências do `PROGRESSO.md`):**
   - Várias telas novas (Talentos, Builds, Seleção de Personagens) têm pendências de validação visual em resoluções móveis (`375x812`, `700x340`) e desktop (`1280x720`).
   - Algumas suítes de integração no CI têm falhas intermitentes tratadas com retry; falta leitura de eventos de telemetria diretamente no banco nos testes.
2. **Infraestrutura e Operação:**
   - **Card C0.3 (VPS no Brasil):** O responsável informa que o servidor já está em São Paulo e o acesso direto pelo navegador apresenta aproximadamente 14 ms de ping. Falta apenas registrar o processo gerenciado (PM2/systemd) e a validação operacional do HTTPS/WSS.
   - **Card C0.2 e C0.4:** Falta testar restauração completa com `pg_dump`/`pg_restore` e rotacionar chaves antigas com validação de `DATABASE_CA`.
3. **Produção de Mapas (Maior gargalo de conteúdo):**
   - O motor de jogo já suporta muita coisa, mas o mundo ainda é pequeno e provisório (`48x48`). A migração para mapas `.tmj` (Tiled) de `240x240` exige um **leitor/loader de `.tmj`** no cliente e no servidor (colisão e spawns) + **ferramenta de preview** antes de integrar.
4. **Atualização de DOM em painéis:**
   - Painéis como Talentos e Variações se redesenham por intervalo (`700 ms`), podendo perder cliques; ideal migrar para atualização reativa apenas quando o estado muda.

---

## 4. Levantamento de Requisitos Sequencial (Roadmap Organizado)

Para colocar o jogo em produção sólida e escalável sem retrabalho, a execução deve seguir **4 Fases Sequenciais**:

### Fase 1: Estabilização, Segurança e Infraestrutura (Pré-lançamento)
*Objetivo: Garantir que o que já existe não quebre, não perca dados e rode estável 24/7.*
- [ ] **REQ-1.1 (Segurança/Banco):** Rotacionar chaves antigas, configurar `DATABASE_CA` em produção e validar `/health` (fecha C0.4). O código agora recusa banco externo sem `DATABASE_CA` quando `NODE_ENV=production`.
- [ ] **REQ-1.2 (Backup):** Executar teste real de backup e restauração com `pg_dump` / `pg_restore` (fecha C0.2).
- [~] **REQ-1.3 (Hospedagem BR):** Servidor informado pelo responsável como já hospedado em São Paulo, com ~14 ms de ping direto. Falta documentar PM2/systemd e validar HTTPS/WSS de forma operacional.
- [ ] **REQ-1.4 (Qualidade Mobile/PC):** Varrer e aprovar visualmente todas as telas pendentes (Seleção de Personagem, Talentos, Builds, Medidor de Dano) em `375x812` e `1280x720`.
- [ ] **REQ-1.5 (UX de Painéis):** Corrigir o redesenho por timer (`700 ms`) nos painéis de Talentos/Variações para atualização baseada em mudança de estado.

### Fase 2: Pipeline de Mapas 2.5D (Tiled) e Substituição do Legado
*Objetivo: Sair dos mapas provisórios de código e habilitar o mundo real do jogo.*
- [x] **REQ-2.1 (Fechamento de Design - `ZONAS.md`):** Números oficiais por zona registrados em `docs/ZONAS.md`, incluindo estado atual, alvo de mobs em mapas 240×240, dungeons, eventos e nós de coleta.
- [~] **REQ-2.2 (Preview de Mapas):** Preview isolado criado em `tools/map-preview/index.html` para arquivos `.tmj`, com projeção 45° (`64x46`), camadas de terreno/objetos e presets de iluminação. A validação visual final depende dos primeiros mapas exportados pelo Tiled.
- [~] **REQ-2.3 (Loader `.tmj`):** Parser compartilhado, carregador/cache validado no servidor e renderizador Phaser com culling implementados. O piso aprovado de Brasalume já está conectado ao runtime, enquanto os adereços legados permanecem durante a migração.
- [~] **REQ-2.4 (Nova Brasalume):** Mapa-base de Brasalume montado no Tiled, com ruas e caminhos conectados por toda a área `120x120`. O runtime da cidade usa a dimensão completa; casas distribuídas pelos distritos têm pegadas compartilhadas entre cliente e servidor e colisão na camada `colisao` do `.tmj`. Moradores de ambientação foram acrescentados. O mapa reserva um pátio de arena a leste do centro, com ringue de areia, faixa para quatro bonecos de treino e ponto para um futuro tutorial. A arte e a lógica de casas, iluminação, vegetação e NPCs ainda precisam migrar inteiramente para objetos do Tiled antes da remoção de `town.ts` e `townart.ts`.

**Arena de Brasalume:** pátio cercado com entrada oeste, ringue livre de árvores e seis bonecos de treinamento (três de dano e três de cura). Duelo consensual está disponível pelo menu do jogador na cidade, inclusive na arena; o PvP comum permanece desligado. O derrotado fica com 1 de vida, sem perda de itens ou equipamento. As regras de aposta e término estão registradas na seção de desafios consensuais abaixo. O ponto de tutorial permanece reservado para quests opcionais de novatos. Esta área é diferente da Arena Sangrenta, zona separada de PvP.

### Fase 3: Expansão de Conteúdo e Arte (Pipeline 3D → 2.5D)
*Objetivo: Povoar o mundo com zonas grandes (`240x240`) e visual definitivo.*
- [ ] **REQ-3.1 (Arte de Personagens e Mobs):** Executar o pipeline do Blender (`tools/arte3d/`) para finalizar os kits das 4 classes, NPCs e monstros.
- [ ] **REQ-3.2 (Zonas de Combate `240x240`):** Produzir e aprovar no preview as zonas de combate expandidas, integrando spawns, portais e chefes.
- [ ] **REQ-3.3 (Coleta e Dungeons):** Implementar nós de coleta (minério, ervas, madeira) ligados ao Craft e instâncias/entradas de dungeons.

### Fase 4: Polimento, Retenção e Lançamento Aberto
*Objetivo: Preparar o jogo para receber fluxo contínuo de jogadores.*
- [ ] **REQ-4.1 (Moderação em UI):** Criar tela dedicada de moderação para admins (substituindo dependência exclusiva de comandos `/denuncias` no chat).
- [ ] **REQ-4.2 (Telemetria e Funil):** Validar funil completo de eventos no banco real (`tools/funil_7dias.sql`) para medir retenção D1/D7.
- [ ] **REQ-4.3 (Performance):** Garantir 60 FPS estáveis em dispositivos móveis médios nas zonas `240x240` com *culling* de câmera (renderizar apenas tiles/objetos visíveis no viewport).


### Brasalume: ambientação, treinamento e desafios consensuais

- Muralhas no perímetro e neblina externa; cercas da arena compartilham a grade de colisão do servidor, com acesso pelo lado oeste. Arena livre de árvores.
- Casas e muralhas ficam parcialmente transparentes ao encobrir o jogador local. Os serviços ficam em frente às casas: Garrick na loja, Brasa na ferraria e Ossian no salão.
- Moradores na escala dos jogadores, crianças menores e percursos de ambientação com pausas; alguns moradores permanecem fixos para futuras quests.
- Treinamento: três bonecos de dano imortais e três de cura que começam com 5% de vida. A vida permanece estável durante o combo, com total acumulado visível. Após 5 segundos sem dano ou cura, o boneco de dano volta a 100% e o de cura a 5%; o contador zera. O dano não reduz a vida abaixo de 5%. Sem recompensas de abate.
- Duelo consensual na cidade pelo menu de jogador: convite de 25 segundos, aposta igual em Tostões ou zero; equipamento alterado cancela o convite. Mochila e economia ficam bloqueadas durante o combate. Terceiros não causam dano nem curam duelistas. Vitória deixa o derrotado com 1 de vida e transfere a aposta entre os dois saldos em uma transação. Desconexão concede vitória ao adversário; sair do raio de 20 tiles ao redor do ponto inicial concede vitória ao adversário; duração de 3 minutos encerra sem transferir aposta. Interrupção abrupta do processo cancela duelos sem debitar apostas pendentes.
