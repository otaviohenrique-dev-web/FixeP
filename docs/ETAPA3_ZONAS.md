# Etapa 3: Bosque Retorcido (zona 7) e Fenda do Eclipse (zona 8)

Revisão de ritmo de nível, faixa esperada e quests iniciais. Números conferidos em `packages/shared/src/zones.ts`, `packages/shared/src/index.ts` (`xpToNext`, `enemyHp`, `enemyDmg`), `packages/shared/src/economy.ts` (`mobIron`, `ZONE_COINS`) e `packages/server/data/quests`.

## Faixa de nível atual

| Zona | Risco | Inimigos comuns | Chefe | Entrada (nivelMin das quests) |
|---|---|---|---|---|
| 6 Orla de Cinzas | azul | esqueletos 1 a 7 | Rei Ossudo, nível 6 | 1 |
| 7 Bosque Retorcido | amarela | lobos 8 a 12, esqueletos 9 a 10 | Lobo Alfa, nível 11 | 6 (cadeia_09) |
| 8 Fenda do Eclipse | preta | espectros 16 a 21, esqueletos 18 a 19 | Soberano das Catacumbas, nível 21 | 14 (contrato_5) |

## O que está desbalanceado

1. **Buraco de nível entre zona 7 e zona 8.** O Bosque termina em 12 e a Fenda começa em 16. Quem está em 13 a 15 não tem zona de combate adequada. Sugestão: subir a faixa dos espectros para 13 a 15 nas primeiras salas, ou ampliar a faixa de lobos e esqueletos no bosque até 13.
2. **Entrada no Bosque antes da faixa.** `cadeia_09_floresta` libera a zona 7 no nível 6, mas os lobos começam em 8. Um personagem de nível 6 ou 7 chega e apanha sem ter o que caçar. Sugestão: subir `nivelMin` da cadeia_09 para 7 ou 8, ou trocar lobos de 8 a 9 por 6 a 7 nas bordas do mapa.
3. **Fenda aberta antes da faixa.** `contrato_5_espectros` (nível 14) e `contrato_6_soberano` (nível 18) não bloqueiam a entrada na zona 8, então quem está em 14 entra com inimigos de 16 a 21. O portal não tem nível mínimo. Sugestão: exigir nível mínimo no portal da zona 7 para a zona 8 (ou decidir que a zona preta é para o nível 16+) e tratar a quest do nível 14 como preparação.
4. **Soberano (contrato_6) com nivelMin 18 contra chefe de nível 21.** Tudo bem se o chefe for para grupo; se for para solo, a quest exige mais do que a faixa anuncia. Decidir antes da etapa 3.
5. **XP de quest na zona 8.** `contrato_5` paga 1200 XP por 20 espectros no nível 14. Uma subida de nível no 14 custa cerca de 1820 XP (`xpToNext`). Está generoso para quem só faz a quest; conferir depois de ver o ritmo real de abates.
6. **Chefes pagam cerca de um nível de XP.** `contrato_4_alfa` (nível 11, 900 XP) e `contrato_6_soberano` (nível 18, 2200 XP) ficam perto de 1 nível pela curva de `xpToNext` (931 e 2274). Proporcionalmente coerente; nada a mudar agora.
7. **`zonas_config.json` está defasado.** O arquivo `packages/server/data/zonas/zonas_config.json` ainda descreve `zona_1`, `zona_2` e `zona_3` com os nomes antigos (Orla, Bosque e Fenda com ids diferentes do código, que agora usa 6, 7 e 8). Nenhum `.ts` lê esse arquivo hoje. Sugestão: atualizar ou remover na etapa 3, junto com a remoção dos resíduos da etapa 2b.
8. **Drops da Fenda.** `lootMult` 2.4 e `gear` 0.16 com peso de 80 por cento para incomum sem nenhum comum no topo. Parece intencional (zona preta), mas vale checar com a economia de mercado antes de liberar a zona.

## Aplicado depois da revisão (06/12/2026)

- Bosque: grupos do norte subiram para 12 a 15 (o Lobo Alfa continua no nível 11).
- `cadeia_09` a `cadeia_12`: `nivelMin` 8 (XP 456).
- Fenda: entrada livre; o aviso de risco informa quando o nível está abaixo de 16.

## Quests criadas nesta etapa

Bosque (zona 7), em `packages/server/data/quests`:

- `bosque_1_couro_da_mata`: coletar 6 Couro Curtido. Nível 9, depois de `cadeia_14_lobos_2`. 480 XP, 35 ferro.
- `bosque_2_pedreira`: abater 6 esqueletos na zona 7. Nível 10. 600 XP, 40 ferro.
- `bosque_3_caca_solitaria`: abater 8 lobos na zona 7. Nível 10. 640 XP, 45 ferro.

Fenda (zona 8):

- `fenda_1_portal_do_eclipse`: chegar à zona 8. Nível 14, depois de `bosque_3_caca_solitaria`. 1000 XP, 60 ferro.
- `fenda_2_sombras`: abater 8 espectros na zona 8. Nível 16. 900 XP, 80 ferro, peça incomum da classe.

Nenhuma arte nova foi criada. As recompensas usam só itens que já existem (poção, matérias e equipamento incomum). Ficaram de fora as recompensas de equipamento raro e épico, que não saem de quest.

## Fora de escopo (itens para a etapa 3)

- Decidir a faixa de nível dos espectros (item 1) e o nível mínimo do portal (item 3). São mudanças de design, não de número.
- Ajustar XP das quests antigas (itens 5 e 6) depois de medir um teste com jogadores.
- Atualizar ou remover `zonas_config.json` (item 7).
- Quests de coleta de grau 2 e 3 (madeira de sangue, espectros de alma) dependem de confirmar que os recursos viram itens de quest (`ITEMS`). Hoje só os materiais de craft são itens; os recursos de coleta ficam em `profissoes.ts`.
