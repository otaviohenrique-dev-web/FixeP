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
