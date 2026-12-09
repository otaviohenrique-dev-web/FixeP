# Balanceamento da Fase 4A

Medido por `packages/shared/src/loadout_sim.ts` (nova, pura e determinística) e travado por `packages/server/test/loadout-balance.unit.ts`.
Reuse a simulação sempre que mudar números de skills, conjuntos ou proficiência: `npx tsx test/loadout-balance.unit.ts` (de `packages/server`).

## Método
- **Loadout** = arma (E) × opção do Elmo (D) × do Peitoral (R) × das Botas (F) × conjunto × 2 ou 3 peças. São 486 a 648 combinações por classe.
- Rotação gananciosa de 60 s no nível 30, alvo com 20% de armadura, com buffs simulados com duração real (dano próprio, ataque rápido, crítico, recarga, dobro, recurso). Kit da arma, bônus do conjunto e recarga entram como no jogo.
- **Poder** = dano médio (50% alvo único, 50% grupo de 5) × (1 + 0,7 × sobrevivência extra) + cura/s + utilidade (controle, ritmo e proteção em segundos × 10% da vida do alvo). É uma heurística: serve para comparar opções entre si na mesma classe, não como DPS absoluto.
- Critério: a média do poder de cada opção (sobre todas as combinações) fica entre ×0,88 e ×1,15 da média da classe (conjuntos: ×0,88 a ×1,12); o melhor loadout fica em até ×1,45 e o pior em no mínimo ×0,70.

## Outliers encontrados e ajustes
| Item | Problema | Antes | Depois |
|---|---|---|---|
| Chuva (E, Arco Curto) | E com recarga de 10 s (fora de 35–45 s) | cd 10, custo 35, dano 17 | cd 36, custo 70, dano 36 |
| Julgamento (E, Cetro) | idem, recarga 7 s | cd 7, custo 30, dano 26 | cd 36, custo 70, dano 44 |
| Chuva de Fogo (E, Cajado Arcano) | idem, recarga 11 s | cd 11, custo 45, dano 36 | cd 38, custo 80, dano 52 |
| Martelo Sagrado (E, Maça) | idem, recarga 9 s | cd 9, custo 35, dano 30 | cd 36, custo 70, dano 44 |
| Raio em Cadeia (E, Varinha) | idem, recarga 14 s | cd 14, custo 40, dano 22 | cd 36, custo 65, dano 58 |
| Salva Final (E, Arco Longo) | ficou fraca perto da Chuva reforçada | dano 26 | dano 46 |
| Golpe Cruzado (E, Espada 1M) | área por segundo ~1/3 da Queda do Colosso | dano 22 | dano 40 |
| Concentração (D Mago) | ×1,34 do poder da classe: custo 0 e +200% de mana | cd 20, custo 0, +200% | cd 24, custo 20, +100% |
| Foco Divino (D Clérigo) | ×1,19: custo 10 devolvia 45 | cd 20, custo 10, +45 | cd 22, custo 20, +40 |
| Bênção (D Clérigo) | ×0,88 | guarda 15% | guarda 22% |
| Barreira Arcana (D Mago) | ×0,83 | 30% por 4 s | 35% por 5 s |
| Mente Clara (D Mago) | ×0,83 | −30% recarga por 5 s | −35% por 6 s |
| Prece Rápida (R Clérigo) | recarga 6 s (fora de 8–25 s) | cd 6, cura 36 | cd 8, cura 44 |
| `hitsFor` (balance.ts) | Raio em Cadeia contava 1 alvo em vez de até 3 | – | chain acerta `chainJumps` |
| Proficiência | ver abaixo | 0,2 por nível; 4·n^1,2 | 0,035 por nível; 3,5·n^1,2 |

Não foram tocados: Q/W das classes, os números dos conjuntos (já ficaram dentro de ×0,90 a ×1,10 depois dos ajustes acima), as skills de peça restantes e as capas (passivas fora de combate: movimento, regeneração de vida e XP de proficiência).

## Proficiência
- **Curva:** XP para sair do nível n = 3,5·n^1,2 (antes 4·n^1,2). Nível 100 em ≈ 39,5 mil XP. Num abate do grau mínimo (2 XP) são ≈ 20 mil abates, ≈ 50 h a 400 abates/h só com o grau mínimo; na prática mata-se também acima do grau mínimo (+1 XP por grau) e chefes (20 XP), então ≈ 30–40 h para o item principal. Marcos: 25 em ≈ 1,8 mil XP (≈ 2 h), 50 em ≈ 8,5 mil (≈ 11 h), 75 em ≈ 21 mil (≈ 26 h), sempre a 400 abates/h no grau mínimo.
- **Requisito de grau** (`profGrauMinimo`): mantido (n<15 grau 1; <40 grau 2; <70 grau 3; <90 grau 4; depois grau 5). Ele já limita o ritmo no fim; é o ponto mais arriscado, pois depende de existir caça de grau 4–5 (nível de inimigo 14+ e 22+) com densidade suficiente.
- **Bônus:** antes 0,2 ponto de poder por nível, o que dava +140 pontos com tudo no 100 (arma, secundária e 3 peças + 20% das irmãs): mais que um equipamento ancestral inteiro (≈ +150). Agora 0,035 por nível: **≈ +24,5 pontos** com tudo no 100 (testes: ≤ 27 por classe), perto de +25% de dano. A parcela das irmãs (20%) ficou como estava.
- A UI do cliente (`arvore/combate.ts`) usa as constantes; o arredondamento de `PROF_BONUS_POR_NIVEL × 100` mostra "+4%" no nível 100 (o valor real é +3,5). Ajuste de texto fica para a 4C.

## Tabelas por classe (geradas)
### Guerreiro  (poder médio 138.7; 648 combinações)

| Slot | Opção | Recarga | Custo | Dano (1 alvo / área 5) por s | Efeito | Poder relativo |
|---|---|---|---|---|---|---|
| E | Queda do Colosso (Montante) | 40s | 80 | 1.0 / 5.0 | stunS 1.8 | ×0.92 |
| E | Redemoinho de Lâminas (Espada Larga) | 36s | 70 | 0.8 / 4.2 | slowPct 30 | ×1.04 |
| E | Sentença Rúnica (Lâmina Rúnica) | 38s | 75 | 0.9 / 4.5 | shredPct 20 | ×1.02 |
| E | Golpe Cruzado (Espada de Uma Mão) | 35s | 65 | 1.1 / 3.4 | – | ×1.02 |
| D | Grito de Guerra | 16s | 25 | – | tauntS 4 | ×0.98 |
| D | Olhar Aterrador | 18s | 30 | 0.2 / 1.1 | slowPct 40 | ×0.98 |
| D | Foco de Batalha | 22s | 25 | – | hasteAtkPct 60 | ×1.04 |
| R | Escudo de Aço | 14s | 35 | – | reduction 0.5, tauntS 4 | ×1.00 |
| R | Muralha Inabalável | 24s | 35 | – | guardPct 25 | ×0.98 |
| R | Fúria Sanguinária | 25s | 20 | – | selfDmgPct 35 | ×1.02 |
| F | Salto Sísmico | 18s | 30 | 1.1 / 3.3 | stunS 0.8 | ×0.97 |
| F | Passada Veloz | 20s | 20 | – | moveHastePct 40 | ×0.97 |
| F | Pisão | 9s | 20 | 1.8 / 8.9 | slowPct 35 | ×1.05 |

| Conjunto | Bônus 2 peças | Bônus 3 peças |  Poder relativo 2p / 3p |
|---|---|---|---|
| tanque | {"hp":25,"dr":3} | {"hp":55,"dr":7} | ×0.98 / ×1.04 |
| dano | {"dmgPct":4,"crit":2} | {"dmgPct":10,"crit":4} | ×0.97 / ×1.02 |
| utilidade | {"cdr":3,"hp":12} | {"cdr":6,"hp":25,"regen":0.5} | ×0.95 / ×1.03 |

Melhor combinação ×1.22 (espada_1m, D2 R2 F2, tanque 3p); pior ×0.83 (montante, D1 R0 F0, dano 2p).

### Arqueiro  (poder médio 89.0; 486 combinações)

| Slot | Opção | Recarga | Custo | Dano (1 alvo / área 5) por s | Efeito | Poder relativo |
|---|---|---|---|---|---|---|
| E | Salva Final (Arco Longo) | 40s | 80 | 1.1 / 5.8 | – | ×0.97 |
| E | Chuva (Arco Curto) | 36s | 70 | 1.0 / 5.0 | hasteAtkPct 60 | ×1.01 |
| E | Virote Explosivo (Besta) | 38s | 70 | 1.3 / 6.3 | – | ×1.01 |
| D | Olhar de Águia | 22s | 25 | – | critPct 20 | ×0.99 |
| D | Marca do Caçador | 14s | 20 | 0.4 / 0.4 | shredPct 15 | ×0.97 |
| D | Disparo de Aviso | 12s | 20 | 0.7 / 3.3 | stunS 0.8 | ×1.04 |
| R | Tiro Certeiro | 18s | 40 | 3.9 / 3.9 | – | ×1.01 |
| R | Rajada Rápida | 20s | 30 | – | hasteAtkPct 80 | ×0.99 |
| R | Camuflagem | 25s | 30 | – | reduction 0.4 | ×0.99 |
| F | Rolamento Longo | 12s | 20 | – | invulnS 0.4 | ×0.97 |
| F | Passo Fantasma | 14s | 20 | – | invulnS 0.3 | ×0.97 |
| F | Armadilha Veloz | 10s | 25 | 1.2 / 6.0 | slowPct 50 | ×1.05 |

| Conjunto | Bônus 2 peças | Bônus 3 peças |  Poder relativo 2p / 3p |
|---|---|---|---|
| dano contínuo | {"dmgPct":4,"cdr":2} | {"dmgPct":9,"cdr":4} | ×1.01 / ×1.06 |
| crítico e alcance | {"crit":3} | {"crit":7,"dmgPct":4} | ×0.96 / ×1.01 |
| mobilidade | {"cdr":3} | {"cdr":6,"dr":3} | ×0.97 / ×1.00 |

Melhor combinação ×1.22 (besta, D2 R0 F2, dano contínuo 3p); pior ×0.87 (arco_longo, D0 R0 F0, crítico e alcance 2p).

### Clérigo  (poder médio 54.5; 486 combinações)

| Slot | Opção | Recarga | Custo | Dano (1 alvo / área 5) por s | Efeito | Poder relativo |
|---|---|---|---|---|---|---|
| E | Luz Divina (Cajado Sagrado) | 45s | 90 | – | heal 80, guardPct 25 | ×1.07 |
| E | Julgamento (Cetro) | 36s | 70 | 1.2 / 6.1 | – | ×1.00 |
| E | Martelo Sagrado (Maça) | 36s | 70 | 1.2 / 6.1 | allyHealPct 50 | ×0.93 |
| D | Bênção | 18s | 25 | – | guardPct 22 | ×0.96 |
| D | Foco Divino | 22s | 20 | – | manaGain 40 | ×1.02 |
| D | Aura de Coragem | 22s | 30 | – | dmgPct 15 | ×1.02 |
| R | Purificar | 16s | 25 | – | heal 18 | ×1.03 |
| R | Escudo da Fé | 14s | 30 | – | guardPct 40 | ×0.97 |
| R | Prece Rápida | 8s | 28 | – | heal 44 | ×1.01 |
| F | Passo Sagrado | 12s | 20 | – | – | ×0.95 |
| F | Pés Alados | 25s | 30 | – | speedPct 35 | ×1.02 |
| F | Âncora Santa | 25s | 30 | – | ccImmuneS 2 | ×1.03 |

| Conjunto | Bônus 2 peças | Bônus 3 peças |  Poder relativo 2p / 3p |
|---|---|---|---|
| cura | {"dmgPct":4,"mana":8} | {"dmgPct":9,"mana":16,"regen":0.4} | ×0.98 / ×1.07 |
| dano sagrado | {"dmgPct":5,"crit":2} | {"dmgPct":11,"crit":4} | ×0.99 / ×1.05 |
| suporte | {"cdr":3,"mana":8} | {"cdr":6,"mana":18,"hp":25} | ×0.94 / ×0.97 |

Melhor combinação ×1.38 (cajado_sagrado, D2 R2 F2, cura 3p); pior ×0.80 (maca, D0 R1 F0, suporte 2p).

### Mago  (poder médio 73.6; 486 combinações)

| Slot | Opção | Recarga | Custo | Dano (1 alvo / área 5) por s | Efeito | Poder relativo |
|---|---|---|---|---|---|---|
| E | Meteoro (Orbe Instável) | 45s | 100 | 1.2 / 6.2 | rootS 2 | ×0.91 |
| E | Chuva de Fogo (Cajado Arcano) | 38s | 80 | 1.4 / 6.8 | rootS 1.5 | ×0.99 |
| E | Raio em Cadeia (Varinha) | 36s | 65 | 1.6 / 4.8 | chainJumps 3 | ×1.10 |
| D | Concentração | 24s | 20 | – | manaRegenPct 100 | ×1.11 |
| D | Barreira Arcana | 18s | 20 | – | guardPct 35 | ×0.95 |
| D | Mente Clara | 25s | 20 | – | cdrPct 35 | ×0.94 |
| R | Nova Arcana | 16s | 35 | 1.6 / 1.6 | – | ×1.00 |
| R | Escudo de Gelo | 20s | 30 | – | slowPct 40, absorb 60 | ×1.01 |
| R | Duplo Arcano | 25s | 40 | – | doubleS 8 | ×0.99 |
| F | Piscar | 10s | 25 | – | – | ×0.92 |
| F | Rastro Gélido | 20s | 30 | – | slowPct 45 | ×1.05 |
| F | Impulso Arcano | 14s | 20 | – | moveHastePct 30 | ×1.02 |

| Conjunto | Bônus 2 peças | Bônus 3 peças |  Poder relativo 2p / 3p |
|---|---|---|---|
| fogo | {"dmgPct":5} | {"dmgPct":12,"crit":3} | ×0.99 / ×1.06 |
| recurso e recarga | {"mana":10,"cdr":2} | {"mana":24,"cdr":5,"regen":0.5} | ×0.96 / ×1.04 |
| controle | {"cdr":3,"mana":8} | {"cdr":6,"mana":14,"dr":4} | ×0.96 / ×0.99 |

Melhor combinação ×1.42 (varinha, D0 R1 F1, recurso e recarga 3p); pior ×0.75 (orbe_instavel, D2 R2 F0, recurso e recarga 2p).

### Curva de proficiência

| Nível | XP acumulado | Abates no grau mínimo (2 XP) | Horas a 400 abates/h |
|---|---|---|---|
| 10 | 224 | 112 | 0.3 h |
| 15 | 569 | 285 | 0.7 h |
| 25 | 1809 | 905 | 2.3 h |
| 40 | 5177 | 2589 | 6.5 h |
| 50 | 8505 | 4253 | 10.6 h |
| 70 | 17945 | 8973 | 22.4 h |
| 75 | 20910 | 10455 | 26.1 h |
| 90 | 31307 | 15654 | 39.1 h |
| 100 | 39523 | 19762 | 49.4 h |
