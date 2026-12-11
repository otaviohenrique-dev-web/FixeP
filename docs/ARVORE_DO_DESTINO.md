# Árvore do Destino

Tela única (tecla **K** ou botão **Destino** do menu) que reúne a evolução do personagem em volta dele: **Combate**, **Profissões** e **Craft e Produção**. Regra: a árvore mostra só níveis e progressão (arma, equipamentos, ferramentas de ofício), nunca tarefas, contagens de itens ou chamadas de ação ("vá até..."). Os ramos Talentos e Variações saíram em 11/12/2026 (obsoletos: as skills variam por arma e peça). Código em `packages/client/src/arvore/`. O cliente só mostra: XP, nível, receitas e regras vêm do servidor e do `packages/shared`.

## Como funciona

| Arquivo | Papel |
|---|---|
| `modelo.ts` | Motor puro (sem DOM): tipos `NoDef`/`RamoProvedor`/`ContextoArvore`, layout radial, zoom/arrastar, culling, busca e filtros. |
| `ramos.ts` | Lista `RAMOS` na ordem em volta do personagem (o primeiro fica no topo). |
| `combate.ts`, `profissoes.ts`, `craft.ts` | Um **provedor** por ramo: recebe o contexto e devolve nós. |
| `resumo.ts` | Painel "Resumo" (toque no personagem), arma favorita, próximos marcos, selo de marco novo. |
| `ui.ts` | DOM + SVG: desenha, trata gestos e teclado, visual limpo: nós em escudo com contador `n/max`, raízes cinza (bloqueado/sem progresso) ou douradas (em evolução) e um tooltip curto ao tocar no nó (nome, nível, próximo marco, botões de escolha; folha inferior no celular). Não há lista lateral. |
| `packages/client/test/arvore.test.ts` | Testes puros (`npm.cmd run test:arvore -w @frixep/client`). |

Fluxo: `main.ts` entrega o contexto (`opts.contexto()`); `montarArvore(RAMOS, ctx)` junta os nós e calcula o layout; `ui.ts` desenha. Ações (botões do painel) saem como `opcao(id)` e o `main.ts` traduz o id em mensagem ao servidor, que confere tudo de novo.

## Plugar um ramo novo

1. Crie `arvore/meuramo.ts` com um `RamoProvedor`: `{ ramo: { id, nome, cor }, construir(ctx) → NoDef[] }`. O primeiro nó tem `pai: null` (liga ao centro); os demais apontam o `pai` por id. Ids únicos, com prefixo do ramo.
2. Se precisar de dados novos, acrescente campos **opcionais** em `ContextoArvore` e preencha em `main.ts` (`mountArvore({ contexto })`).
3. Registre em `ramos.ts` (ou troque um `ramoEmBreve(...)` de mesmo id). Layout, tela e filtros não mudam.
4. Botões no painel: `opcoes: [{ id, rotulo, ativa, desativada?, motivo? }]`. Escolha um prefixo de id e trate no `opcao` do `main.ts`.
5. "Tem algo para fazer": preencha `acao` (texto curto). O nó ganha o selo dourado **!**, entra na contagem do botão "Evoluir agora" e no Resumo.
6. Escreva testes em `arvore.test.ts` (provedor puro: contexto → nós).

Campos úteis do `NoDef`: `nivel`/`max`/`xpNivel`/`xpProx` (anel e barra), `rank: true` (n/max sem XP), `recompensas` (marcos), `requisitos`, `linhas`, `desbloqueios`, `grupo` (nó de agrupamento).

## Ramo Craft e Produção

Nós: armas (por família da classe), peças de set (3 conjuntos) e capas, e ferramentas de ofício (graus 1–3) com o conjunto de coleta. Secundárias ficam só no ramo Combate. Saíram em 11/12/2026: "Melhorar" (refino, engaste, conserto, desmontar), "Materiais e moedas" e o atalho "Abrir a Ferreira", por não mostrarem progressão. O "nível" de uma receita é a **prontidão**: quantas raridades o jogador consegue pagar agora (nível mínimo, ingredientes, Tostões e Óbolos, via `faltasReceita`).

**Lacuna de dados:** o servidor não guarda quantos itens o jogador já criou nem receitas aprendidas; por isso não existe "progresso de craft" histórico, só prontidão.

## Celular e acessibilidade

- Gestos: arrastar, pinça (2 dedos), roda do mouse, **toque longo** num nó aproxima e centraliza; setas, `+`, `-` e `0` no teclado; Tab percorre os nós.
- Alvo de toque: o círculo invisível de cada nó cresce ao afastar o zoom (até ~44 px) e a escala inicial no celular nunca é menor que 0,7.
- Detalhes em **folha inferior** (≤ 820 px de largura). Culling remove nós fora da tela.
- `prefers-reduced-motion`: o brilho de "subiu de nível" vira um destaque fixo e as transições do painel são desligadas.
- Dicas: na primeira abertura aparece uma faixa de ajuda (guardada em `localStorage`, uma vez); a dica `arvore_destino` (nível 3+) apresenta a tecla K e é gravada pelo servidor como as demais.
