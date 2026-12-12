# Simulação de balanceamento das builds V2

> Gerado por `npx tsx scripts/simular-builds-v2.ts --escrever` (determinístico: 24 sementes fixas por cenário; mesmo código = mesmos números). Motor: [packages/shared/src/simulador_builds.ts](../packages/shared/src/simulador_builds.ts); builds: [simulador_builds_dados.ts](../packages/shared/src/simulador_builds_dados.ts); teste: `packages/server/test/simulacao-builds.unit.ts`. **Nenhum número de balanceamento foi alterado**: tudo aqui é recomendação.

## 1. Método

- **Modelo real de slots.** Cada build é resolvida por `slotAction` (Q/W fixos, **E da arma equipada** via `ARMA_E`, **D/R/F** pelas escolhas de `OPCOES_PECA`, **Q alternativo** do Clérigo por `qMode`, **variações** por `modificadoresDaEscolha`), com equipamento real: arma epic do tipo, peças do conjunto `s1` (capacidade de dano; igual em todas as builds), mão secundária da build e `gearBonuses` + `effectiveAction` (kit da arma, recarga, custo). Nível 30. Se algum slot ficasse vazio, o simulador lançaria erro (nenhum ficou).
- **Regras de controle reais** de `efeitos.ts`: resistência progressiva por alvo em jogadores (100/50/25/0% em 12 s, contador de controle separado do de deslocamento), raiz máxima de 2 s em jogador (`rootPvpS` quando menor), tetos de lentidão (50%) e de quebra (20%), "maior valor sem soma" para guarda e bônus de grupo (`combinarMaior`), `BOSS_CC_RESIST` nos chefes e cópia do Duplo Arcano a `DUPLO_COPIA_PVP`. Cura Focada acumula como no servidor; Martelo Sagrado cura por % do dano efetivo com teto de alvos.
- **Abstração (limitações).** Sem posição: o acerto é uma probabilidade por tipo de habilidade (PvE: corpo a corpo 95%, projétil 85%, chuva 80%, armadilha 75%...; PvP: corpo a corpo 70%, projétil 60%, chuva 45%, armadilha 40%, cadeia 85%...), melhor contra alvo atordoado e levemente melhor contra raiz/lentidão. Mobilidade pura (Piscar, corridas, Rastro, Passo Sagrado, Pés Alados) e o Rolamento/Passo (fora a janela de invulnerabilidade) **não são medidos**. IA gananciosa por prioridade de slot (R, D, F, E, W, Q, básico), intervalo de 0,6 s entre habilidades, passo de 0,1 s, foco de dano no inimigo de menor vida, auras e curas atingem os 3 aliados mais feridos.
- **Cenários.** *PvE solo*: herói contra 2 esqueletos nível 30 sempre repostos, 120 s; se morre, volta com tudo (conta como morte) para o DPS sustentado não ser truncado. *Chefe*: Soberano das Catacumbas (vida 120-base do jogo, dano de grupo ×1, fúria por tempo e pancada de área) com um tanque de referência e, se o herói não é Clérigo, um curandeiro de referência de 45 vida/s; 300 s. *PvP 1x1*: o herói enfrenta a build de PvP solo das 4 classes (inclui o espelho), 120 s. *PvP 5x5*: Guerreiro + Clérigo + 2 Arqueiros + Mago contra a mesma composição; o herói substitui o membro da sua classe (os outros usam as builds de PvP 5x5 recomendadas), 150 s.
- **Métricas.** DPS sustentado = dano causado / tempo vivo. Cura efetiva = vida realmente recuperada (descontando excesso) / tempo vivo (inclui cura em aliados). Tempo sob controle = segundos de atordoamento/raiz/puxão **realmente aplicados** (já com a resistência progressiva e a redução de chefe) por segundo vivo; lentidão é medida à parte. Acerto = habilidades de dano que acertaram ao menos um alvo / usadas (exclui o básico). Custo = recurso gasto por segundo; "sem recurso" = % do tempo em que uma habilidade pronta não saiu por falta de recurso. **Índice de contribuição** = DPS + cura efetiva/s + (controle + 0,5·lentidão) × (vida de um alvo de referência / 10): usado só para comparar builds da MESMA classe.

## 2. Builds simuladas (de `docs/REVISAO_SKILLS_5X5.md`)

| Build | Foco | Arma (E) | Mão sec. | Q | W | E | D | R | F |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | PvE solo | Espada Larga | — | Investida | Correntes | Redemoinho de Lâminas | Foco de Batalha | Cura de Emergência | Passada Veloz |
| Guerreiro PvE grupo | PvE grupo / chefe | Espada de Uma Mão | escudo_guerra | Investida | Correntes | Golpe Cruzado | Brado de Guerra | Escudo de Aço | Pisão Repulsor |
| Guerreiro PvP solo | PvP 1x1 | Espada de Uma Mão | adaga_sombria | Investida | Correntes | Golpe Cruzado | Olhar Aterrador | Escudo de Aço | Passada Veloz |
| Guerreiro PvP 5x5 | PvP 5x5 | Montante | — | Investida | Correntes | Queda do Colosso | Olhar Aterrador | Escudo de Aço | Salto Sísmico |
| Arqueiro PvE solo | PvE solo | Arco Curto | aljava | Perfurar | Cilada | Chuva | Olhar de Águia | Cura de Emergência | Rolamento Longo |
| Arqueiro PvE grupo | PvE grupo / chefe | Arco Longo | — | Perfurar | Cilada | Salva Final | Olhar de Águia | Rajada Rápida | Estrepes |
| Arqueiro PvP solo | PvP 1x1 | Besta | aljava | Perfurar | Cilada | Virote Explosivo | Flecha de Rede | Cobertura de Folhas | Passo Fantasma |
| Arqueiro PvP 5x5 | PvP 5x5 | Arco Longo | — | Perfurar | Cilada | Salva Final | Disparo de Aviso | Cobertura de Folhas | Rolamento Longo |
| Clérigo PvE solo | PvE solo | Cetro | relicario | Cura em Área | Compressor de Ar | Julgamento | Prece de Mana | Cura de Emergência | Passo Sagrado |
| Clérigo PvE grupo (Q Focada) | PvE grupo / chefe | Cajado Sagrado | — | Cura Focada | Compressor de Ar | Luz Divina | Bênção | Escudo da Fé | Passo Sagrado |
| Clérigo PvE grupo (Q Área) | alternativa de Q | Cajado Sagrado | — | Cura em Área | Compressor de Ar | Luz Divina | Bênção | Escudo da Fé | Passo Sagrado |
| Clérigo PvP solo | PvP 1x1 | Cetro | escudo_sagrado | Cura em Área | Compressor de Ar | Julgamento | Prece de Mana | Purificar | Âncora Santa |
| Clérigo PvP 5x5 (Q Área) | PvP 5x5 | Cajado Sagrado | — | Cura em Área | Compressor de Ar | Luz Divina | Bênção | Purificar | Pés Alados |
| Clérigo PvP 5x5 (Q Focada) | alternativa de Q | Cajado Sagrado | — | Cura Focada | Compressor de Ar | Luz Divina | Bênção | Purificar | Pés Alados |
| Mago PvE solo | PvE solo | Varinha | tomo_arcano | Bola de Fogo | Relâmpago | Raio em Cadeia | Concentração | Cura de Emergência | Piscar |
| Mago PvE grupo | PvE grupo / chefe | Cajado Arcano | — | Bola de Fogo | Relâmpago | Chuva de Fogo | Mente Clara | Duplo Arcano | Rastro Gélido |
| Mago PvP solo | PvP 1x1 | Varinha | orbe_flutuante | Bola de Fogo | Relâmpago | Raio em Cadeia | Barreira Arcana | Nova Arcana | Piscar |
| Mago PvP 5x5 | PvP 5x5 | Orbe Instável | — | Bola de Fogo | Relâmpago | Meteoro | Barreira Arcana | Nova Arcana | Piscar |

## 3. PvE solo

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 227 | 10,5 | 0,98 | 0,78 | 98% | 12,6 | 11% | 22,9 | 2,2 | 90 |
| Guerreiro PvE grupo | 218 | 0,0 | 0,89 | 0,48 | 98% | 14,4 | 40% | 22,0 | 2,6 | 84 |
| Guerreiro PvP solo | 233 | 0,0 | 0,90 | 0,95 | 99% | 14,0 | 27% | 23,5 | 2,5 | 69 |
| Guerreiro PvP 5x5 | 190 | 0,0 | 1,00 | 1,04 | 99% | 15,1 | 37% | 19,1 | 2,8 | 91 |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 142 | 6,0 | 0,00 | 0,64 | 98% | 11,2 | 39% | 14,3 | 1,3 | 84 |
| Arqueiro PvE grupo | 132 | 0,0 | 0,00 | 0,81 | 97% | 13,1 | 21% | 13,3 | 1,9 | 86 |
| Arqueiro PvP solo | 132 | 0,0 | 0,12 | 0,84 | 96% | 12,4 | 0% | 13,3 | 1,9 | 86 |
| Arqueiro PvP 5x5 | 116 | 0,0 | 0,12 | 0,77 | 97% | 13,0 | 28% | 11,7 | 1,8 | 94 |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 90 | 21,7 | 0,24 | 0,00 | 98% | 15,3 | 20% | 9,0 | 1,0 | 220 |
| Clérigo PvE grupo (Q Focada) | 42 | 16,3 | 0,20 | 0,00 | 97% | 11,6 | 31% | 4,0 | 1,2 | 446 |
| Clérigo PvE grupo (Q Área) | 48 | 18,8 | 0,21 | 0,00 | 98% | 12,2 | 23% | 4,7 | 1,0 | 383 |
| Clérigo PvP solo | 76 | 14,7 | 0,26 | 0,00 | 97% | 15,9 | 25% | 7,6 | 1,5 | 243 |
| Clérigo PvP 5x5 (Q Área) | 53 | 22,8 | 0,22 | 0,00 | 97% | 11,9 | 19% | 5,2 | 1,0 | 381 |
| Clérigo PvP 5x5 (Q Focada) | 47 | 23,0 | 0,22 | 0,00 | 98% | 11,4 | 21% | 4,6 | 1,1 | 452 |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 123 | 8,4 | 0,22 | 0,97 | 99% | 16,6 | 25% | 12,4 | 1,0 | 97 |
| Mago PvE grupo | 109 | 0,0 | 0,16 | 0,88 | 98% | 18,1 | 17% | 10,9 | 2,0 | 113 |
| Mago PvP solo | 134 | 0,0 | 0,29 | 0,77 | 99% | 17,3 | 30% | 13,5 | 1,8 | 81 |
| Mago PvP 5x5 | 115 | 0,0 | 0,35 | 0,63 | 98% | 18,7 | 26% | 11,6 | 2,1 | 105 |

## 4. Chefe

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 122 | 0,0 | 0,09 | 0,08 | 91% | 7,2 | 63% | 100% |
| Guerreiro PvE grupo | 98 | 0,0 | 0,05 | 0,02 | 95% | 6,6 | 74% | 100% |
| Guerreiro PvP solo | 109 | 0,0 | 0,05 | 0,09 | 91% | 6,8 | 75% | 100% |
| Guerreiro PvP 5x5 | 82 | 0,0 | 0,04 | 0,11 | 91% | 6,3 | 80% | 100% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 135 | 0,0 | 0,00 | 0,06 | 87% | 8,4 | 63% | 100% |
| Arqueiro PvE grupo | 92 | 0,0 | 0,00 | 0,10 | 86% | 7,6 | 69% | 100% |
| Arqueiro PvP solo | 95 | 0,0 | 0,03 | 0,11 | 85% | 7,6 | 44% | 100% |
| Arqueiro PvP 5x5 | 83 | 0,0 | 0,02 | 0,08 | 82% | 7,5 | 63% | 100% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 71 | 22,3 | 0,03 | 0,00 | 82% | 12,6 | 42% | 0% |
| Clérigo PvE grupo (Q Focada) | 42 | 14,5 | 0,02 | 0,00 | 83% | 10,6 | 58% | 0% |
| Clérigo PvE grupo (Q Área) | 42 | 15,6 | 0,03 | 0,00 | 86% | 10,5 | 50% | 0% |
| Clérigo PvP solo | 62 | 16,1 | 0,03 | 0,00 | 80% | 13,0 | 44% | 0% |
| Clérigo PvP 5x5 (Q Área) | 46 | 19,6 | 0,03 | 0,00 | 86% | 10,3 | 45% | 0% |
| Clérigo PvP 5x5 (Q Focada) | 48 | 16,7 | 0,02 | 0,00 | 83% | 10,7 | 56% | 0% |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 86 | 0,0 | 0,03 | 0,09 | 83% | 11,6 | 55% | 100% |
| Mago PvE grupo | 48 | 0,0 | 0,01 | 0,02 | 82% | 8,3 | 82% | 71% |
| Mago PvP solo | 66 | 0,0 | 0,02 | 0,03 | 88% | 8,8 | 80% | 100% |
| Mago PvP 5x5 | 49 | 0,0 | 0,03 | 0,02 | 86% | 8,3 | 85% | 100% |

## 5. PvP 1x1

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 38,4 | 14,7 | 0,16 | 0,11 | 60% | 65% | 14,5 | 5% | 65% |
| Guerreiro PvE grupo | 41,4 | 0,0 | 0,18 | 0,12 | 67% | 64% | 17,4 | 20% | 58% |
| Guerreiro PvP solo | 46,7 | 0,0 | 0,18 | 0,13 | 63% | 64% | 18,2 | 9% | 63% |
| Guerreiro PvP 5x5 | 35,3 | 0,0 | 0,17 | 0,12 | 64% | 66% | 16,8 | 29% | 21% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 38,1 | 15,6 | 0,00 | 0,12 | 100% | 54% | 17,0 | 7% | 51% |
| Arqueiro PvE grupo | 41,8 | 0,0 | 0,00 | 0,15 | 100% | 59% | 20,0 | 0% | 15% |
| Arqueiro PvP solo | 36,6 | 0,0 | 0,12 | 0,14 | 100% | 60% | 16,8 | 0% | 15% |
| Arqueiro PvP 5x5 | 35,1 | 0,0 | 0,03 | 0,13 | 100% | 58% | 19,6 | 5% | 23% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 28,1 | 31,7 | 0,09 | 0,09 | 82% | 52% | 18,3 | 3% | 100% |
| Clérigo PvE grupo (Q Focada) | 17,3 | 18,5 | 0,06 | 0,08 | 88% | 60% | 13,2 | 37% | 36% |
| Clérigo PvE grupo (Q Área) | 18,7 | 21,0 | 0,06 | 0,08 | 85% | 56% | 14,0 | 23% | 68% |
| Clérigo PvP solo | 25,8 | 23,8 | 0,08 | 0,08 | 85% | 52% | 19,0 | 12% | 91% |
| Clérigo PvP 5x5 (Q Área) | 20,3 | 29,8 | 0,08 | 0,08 | 84% | 56% | 14,3 | 6% | 97% |
| Clérigo PvP 5x5 (Q Focada) | 18,0 | 26,4 | 0,06 | 0,08 | 86% | 57% | 12,9 | 30% | 68% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 34,3 | 15,3 | 0,06 | 0,11 | 77% | 55% | 20,7 | 1% | 40% |
| Mago PvE grupo | 33,0 | 0,0 | 0,06 | 0,14 | 85% | 50% | 28,0 | 0% | 10% |
| Mago PvP solo | 41,8 | 0,0 | 0,10 | 0,13 | 87% | 61% | 23,3 | 2% | 39% |
| Mago PvP 5x5 | 32,8 | 0,0 | 0,12 | 0,13 | 87% | 57% | 25,4 | 1% | 6% |

## 6. PvP 5x5

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 92,3 | 12,6 | 0,35 | 0,52 | 31% | 91% | 21,0 | 1% | 33% | 33% |
| Guerreiro PvE grupo | 96,9 | 0,0 | 0,41 | 0,29 | 36% | 93% | 20,6 | 11% | 38% | 46% |
| Guerreiro PvP solo | 102,4 | 0,0 | 0,21 | 0,52 | 23% | 84% | 21,2 | 3% | 29% | 46% |
| Guerreiro PvP 5x5 | 99,2 | 0,0 | 0,24 | 0,54 | 19% | 83% | 25,6 | 24% | 29% | 42% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 52,9 | 12,7 | 0,00 | 0,65 | 100% | 74% | 22,2 | 0% | 38% | 42% |
| Arqueiro PvE grupo | 73,7 | 0,0 | 0,00 | 0,56 | 100% | 83% | 26,7 | 0% | 33% | 38% |
| Arqueiro PvP solo | 85,3 | 0,0 | 0,26 | 0,70 | 78% | 84% | 26,2 | 0% | 21% | 46% |
| Arqueiro PvP 5x5 | 79,3 | 0,0 | 0,25 | 0,40 | 80% | 94% | 26,3 | 3% | 33% | 42% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 58,8 | 50,8 | 0,29 | 1,00 | 54% | 74% | 23,2 | 0% | 29% | 29% |
| Clérigo PvE grupo (Q Focada) | 22,1 | 83,0 | 0,32 | 0,77 | 48% | 71% | 24,8 | 6% | 29% | 29% |
| Clérigo PvE grupo (Q Área) | 23,1 | 89,9 | 0,31 | 0,75 | 43% | 71% | 23,2 | 6% | 33% | 38% |
| Clérigo PvP solo | 59,6 | 74,4 | 0,24 | 0,54 | 29% | 89% | 27,2 | 4% | 29% | 33% |
| Clérigo PvP 5x5 (Q Área) | 22,9 | 120,8 | 0,37 | 0,65 | 47% | 75% | 21,2 | 3% | 38% | 42% |
| Clérigo PvP 5x5 (Q Focada) | 22,9 | 124,2 | 0,41 | 0,67 | 49% | 79% | 24,1 | 3% | 33% | 33% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 82,7 | 7,9 | 0,13 | 0,97 | 33% | 72% | 29,8 | 0% | 38% | 42% |
| Mago PvE grupo | 69,8 | 0,0 | 0,05 | 1,07 | 28% | 56% | 39,5 | 0% | 29% | 38% |
| Mago PvP solo | 125,3 | 0,0 | 0,88 | 1,05 | 66% | 89% | 29,9 | 1% | 38% | 50% |
| Mago PvP 5x5 | 142,2 | 0,0 | 1,09 | 1,01 | 51% | 88% | 38,5 | 0% | 33% | 42% |

## 7. Tempo para matar alvos de referência (s, sem retaliação)

Mob = 1 esqueleto nível 30; matilha = 4 esqueletos; chefe = Soberano das Catacumbas (teto 600 s); PvP = um guerreiro de PvP 5x5 parado (sem esquiva, com redução de dano da armadura; teto 120 s).

**Guerreiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Guerreiro PvE solo | 2,5 | 5,6 | 86 | 8,7 |
| Guerreiro PvE grupo | 2,5 | 7,8 | 100 | 10,9 |
| Guerreiro PvP solo | 1,9 | 7,1 | 90 | 10,5 |
| Guerreiro PvP 5x5 | 2,5 | 6,9 | 124 | 13,5 |

**Arqueiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Arqueiro PvE solo | 3,1 | 10,6 | 78 | 8,8 |
| Arqueiro PvE grupo | 2,7 | 12,7 | 114 | 10,2 |
| Arqueiro PvP solo | 3,5 | 12,5 | 109 | 12,6 |
| Arqueiro PvP 5x5 | 4,6 | 13,7 | 122 | 14,6 |

**Clérigo**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Clérigo PvE solo | 6,9 | 20,3 | 153 | 16,8 |
| Clérigo PvE grupo (Q Focada) | 10,3 | 38,8 | 203 | 25,0 |
| Clérigo PvE grupo (Q Área) | 10,3 | 38,8 | 203 | 25,0 |
| Clérigo PvP solo | 7,8 | 22,5 | 173 | 18,2 |
| Clérigo PvP 5x5 (Q Área) | 10,3 | 38,8 | 203 | 25,0 |
| Clérigo PvP 5x5 (Q Focada) | 10,3 | 38,8 | 203 | 25,0 |

**Mago**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Mago PvE solo | 3,1 | 11,2 | 122 | 11,2 |
| Mago PvE grupo | 2,5 | 8,7 | 216 | 17,3 |
| Mago PvP solo | 2,4 | 9,7 | 160 | 11,4 |
| Mago PvP 5x5 | 2,2 | 11,0 | 218 | 16,2 |

## 8. Outliers (índice de contribuição vs. mediana da classe)

Razão = índice da build / mediana do índice das builds da MESMA classe no mesmo cenário. Limiares: **forte demais > 1,5x**, **fraca demais < 0,6x**. Duas populações: as builds recomendadas (algumas foram desenhadas para outro cenário; ficar abaixo no cenário alheio é esperado) e as armas neutras (mesmas peças D/R/F, sem mão secundária: isola a E e o kit da arma).

**Builds recomendadas**

| Classe | Build | PvE solo | Chefe | PvP 1x1 | PvP 5x5 |
|---|---:|---:|---:|---:|---:|
| Guerreiro | Guerreiro PvE solo | 1,06 | 1,20 | 1,11 | 0,97 |
| Guerreiro | Guerreiro PvE grupo | 0,95 | 0,94 | 0,88 | 0,75 |
| Guerreiro | Guerreiro PvP solo | 1,05 | 1,06 | 1,08 | 1,03 |
| Guerreiro | Guerreiro PvP 5x5 | 0,93 | 0,80 | 0,92 | 1,15 |
| Arqueiro | Arqueiro PvE solo | 1,04 | 1,40 | 1,23 | 0,84 |
| Arqueiro | Arqueiro PvE grupo | 0,97 | 0,97 | 1,00 | 0,94 |
| Arqueiro | Arqueiro PvP solo | 1,03 | 1,03 | 1,00 | 1,06 |
| Arqueiro | Arqueiro PvP 5x5 | 0,91 | 0,88 | 0,90 | 1,15 |
| Clérigo | Clérigo PvE solo | 1,46 | 1,42 | 1,28 | 0,91 |
| Clérigo | Clérigo PvE grupo (Q Focada) | 0,81 | 0,87 | 0,77 | 0,89 |
| Clérigo | Clérigo PvE grupo (Q Área) | 0,93 | 0,88 | 0,85 | 0,94 |
| Clérigo | Clérigo PvP solo | 1,23 | 1,19 | 1,06 | 1,06 |
| Clérigo | Clérigo PvP 5x5 (Q Área) | 1,04 | 1,01 | 1,08 | 1,19 |
| Clérigo | Clérigo PvP 5x5 (Q Focada) | 0,96 | 0,99 | 0,94 | 1,23 |
| Mago | Mago PvE solo | 1,06 | 1,53 ⚠ forte | 1,22 | 0,83 |
| Mago | Mago PvE grupo | 0,88 | 0,83 | 0,90 | 0,59 ⚠ fraca |
| Mago | Mago PvP solo | 1,06 | 1,14 | 1,10 | 1,17 |
| Mago | Mago PvP 5x5 | 0,94 | 0,86 | 0,90 | 1,34 |

**Armas neutras (E + kit)**

| Classe | Build | PvE solo | Chefe | PvP 1x1 |
|---|---:|---:|---:|---:|
| Guerreiro | Montante (neutra) | 0,93 | 0,89 | 0,96 |
| Guerreiro | Espada Larga (neutra) | 1,11 | 1,12 | 1,10 |
| Guerreiro | Lâmina Rúnica (neutra) | 0,94 | 0,93 | 0,88 |
| Guerreiro | Espada de Uma Mão (neutra) | 1,06 | 1,07 | 1,04 |
| Arqueiro | Arco Longo (neutra) | 0,93 | 0,96 | 0,98 |
| Arqueiro | Arco Curto (neutra) | 1,11 | 1,31 | 1,09 |
| Arqueiro | Besta (neutra) | 1,00 | 1,00 | 1,00 |
| Clérigo | Cajado Sagrado (neutra) | 0,86 | 0,96 | 0,99 |
| Clérigo | Cetro (neutra) | 1,05 | 1,09 | 1,03 |
| Clérigo | Maça (neutra) | 1,00 | 1,00 | 1,00 |
| Mago | Orbe Instável (neutra) | 1,00 | 0,89 | 0,94 |
| Mago | Cajado Arcano (neutra) | 0,98 | 1,00 | 1,00 |
| Mago | Varinha (neutra) | 1,07 | 1,16 | 1,08 |

**Resumo dos outliers (>1,5x ou <0,6x)**

| População | Classe | Build | Cenário | Razão | Veredito |
|---|---:|---:|---:|---:|---:|
| recomendada | Mago | Mago PvE solo | Chefe | 1,53 | forte demais |
| recomendada | Mago | Mago PvE grupo | PvP 5x5 | 0,59 | fraca demais |

## 9. Armas e E (builds neutras)

**Guerreiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Montante | Queda do Colosso | 181 | 10,5 | 95 | 0,17 | 45% |
| Espada Larga | Redemoinho de Lâminas | 227 | 10,5 | 122 | 0,16 | 65% |
| Lâmina Rúnica | Sentença Rúnica | 181 | 10,9 | 97 | 0,14 | 40% |
| Espada de Uma Mão | Golpe Cruzado | 217 | 10,5 | 118 | 0,15 | 60% |

**Arqueiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Arco Longo | Salva Final | 101 | 6,4 | 88 | 0,00 | 21% |
| Arco Curto | Chuva | 129 | 5,4 | 122 | 0,00 | 39% |
| Besta | Virote Explosivo | 109 | 6,2 | 91 | 0,00 | 22% |

**Clérigo**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Cajado Sagrado | Luz Divina | 53 | 24,6 | 47 | 0,08 | 100% |
| Cetro | Julgamento | 76 | 20,9 | 64 | 0,08 | 100% |
| Maça | Martelo Sagrado | 72 | 19,3 | 58 | 0,08 | 99% |

**Mago**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Orbe Instável | Meteoro | 103 | 6,4 | 59 | 0,08 | 8% |
| Cajado Arcano | Chuva de Fogo | 106 | 6,4 | 67 | 0,05 | 16% |
| Varinha | Raio em Cadeia | 112 | 6,7 | 77 | 0,06 | 26% |

## 10. Variações (Q, W e E por arma) contra a base

Cada variação é comparada com a mesma build sem ela (peças neutras; a E usa a arma que tem a skill da variação). «Valor da skill» = dano + cura efetiva + controle (ponderado como o índice) causados SÓ por aquele slot, por segundo; é a medida certa para uma variação, porque o índice total dilui uma E de 20–40 s. Marcadas: **inerte** (|Δ| < 1% nos dois cenários) e **grande** (|Δ| > 25%, limite de projeto de `variacoes.ts`). «Inerte» em variações de área (raio) ou de duração costuma ser limitação do modelo (sem posição, o raio só muda a contagem de alvos em 5x5), não defeito da variação.

| Classe | Slot | Variação | Δ valor da skill PvE solo | Δ valor da skill PvP 1x1 | Δ índice total PvE solo | Marca |
|---|---:|---:|---:|---:|---:|---:|
| Guerreiro | Q | Investida Pesada | +3,9% | +3,0% | +0,5% |  |
| Guerreiro | Q | Investida Veloz | +33,1% | +46,0% | -2,6% | grande |
| Guerreiro | Q | Investida Atordoante | +23,0% | +21,0% | +2,6% |  |
| Guerreiro | W | Correntes de Gelo | +17,0% | +27,3% | +3,2% | grande |
| Guerreiro | W | Correntes Pesadas | +7,0% | +2,6% | +1,4% |  |
| Guerreiro | W | Correntes Longas | +25,0% | +0,0% | +5,4% | grande |
| Guerreiro | E (Montante) | Colosso Sísmico | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Montante) | Colosso Pesado | +13,5% | +17,2% | +1,1% |  |
| Guerreiro | E (Montante) | Colosso Ágil | +0,0% | -0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Cortante | +6,0% | +8,4% | +0,3% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Veloz | +8,5% | +2,1% | -0,0% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Pesada | +11,7% | +14,8% | -0,1% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Duradoura | +0,0% | -1,3% | +0,0% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Veloz | +13,4% | +3,8% | +0,8% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Pesado | +13,8% | +15,7% | +1,7% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Veloz | +0,5% | +4,5% | -0,1% |  |
| Arqueiro | Q | Flecha Gelada | +143,8% | +128,0% | +26,8% | grande |
| Arqueiro | Q | Flecha Pesada | +19,3% | +7,8% | +4,7% |  |
| Arqueiro | Q | Flecha Veloz | +22,4% | +20,8% | +1,2% |  |
| Arqueiro | W | Cilada Explosiva | +8,4% | +2,3% | +1,8% |  |
| Arqueiro | W | Cilada Duradoura | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | W | Cilada Dupla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Densa | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Certeira | +11,3% | +12,2% | +2,1% |  |
| Arqueiro | E (Arco Curto) | Chuva Frenética | +4,8% | +3,9% | +4,6% |  |
| Arqueiro | E (Arco Longo) | Salva Pesada | +3,7% | +11,7% | +0,3% |  |
| Arqueiro | E (Arco Longo) | Salva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Longo) | Salva Rápida | -1,5% | +0,0% | -7,3% |  |
| Arqueiro | E (Besta) | Virote Pesado | +8,8% | +11,6% | +0,8% |  |
| Arqueiro | E (Besta) | Virote Estilhaçante | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Besta) | Virote Ágil | -1,9% | +0,0% | -3,3% |  |
| Clérigo | Q | Cura Abençoada | +11,0% | +9,8% | +2,2% |  |
| Clérigo | Q | Cura Abençoada (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Serena | -3,2% | -4,8% | -0,7% |  |
| Clérigo | Q | Cura Serena (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Firme | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Atordoante | +21,7% | +23,4% | +4,3% |  |
| Clérigo | W | Compressor Rápido | +42,3% | +9,5% | +5,3% | grande |
| Clérigo | E (Cetro) | Julgamento Sagrado | +18,4% | +9,2% | +3,1% |  |
| Clérigo | E (Cetro) | Julgamento Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | E (Cetro) | Julgamento Veloz | +11,6% | +4,8% | +1,7% |  |
| Clérigo | E (Cajado Sagrado) | Luz Abundante | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | E (Cajado Sagrado) | Luz Protetora | -8,9% | +0,7% | -1,2% |  |
| Clérigo | E (Cajado Sagrado) | Luz Breve | +7,0% | +0,0% | -1,2% |  |
| Clérigo | E (Maça) | Martelo Pesado | +14,3% | +13,1% | +2,2% |  |
| Clérigo | E (Maça) | Martelo Piedoso | +0,9% | +3,3% | +0,1% |  |
| Clérigo | E (Maça) | Martelo Veloz | -3,3% | +20,7% | +0,5% |  |
| Mago | Q | Chama Econômica | +25,8% | +4,6% | +11,6% | grande |
| Mago | Q | Bola Pesada | +8,3% | +4,3% | +2,8% |  |
| Mago | Q | Bola Veloz | +23,9% | +43,9% | +5,0% | grande |
| Mago | W | Relâmpago Longo | +16,3% | +14,6% | +0,6% |  |
| Mago | W | Raio Concentrado | +10,6% | +7,5% | +2,5% |  |
| Mago | W | Raio Veloz | +10,9% | +2,9% | -1,7% |  |
| Mago | E (Cajado Arcano) | Fogo Econômico | -7,7% | +0,3% | -0,4% |  |
| Mago | E (Cajado Arcano) | Chuva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Cajado Arcano) | Chuva Ardente | +11,6% | +18,0% | +0,8% |  |
| Mago | E (Orbe Instável) | Meteoro Pesado | +3,1% | +10,4% | +0,7% |  |
| Mago | E (Orbe Instável) | Meteoro Gélido | +26,3% | +14,7% | +3,0% | grande |
| Mago | E (Orbe Instável) | Meteoro Veloz | +1,8% | +0,0% | -3,9% |  |
| Mago | E (Varinha) | Cadeia Longa | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Varinha) | Cadeia Forte | +8,7% | +11,5% | -0,2% |  |
| Mago | E (Varinha) | Cadeia Veloz | +6,2% | +10,1% | -1,1% |  |

**Ruído da simulação.** Reexecutando as 26 builds neutras com outro conjunto de 24 sementes, o índice total muda |Δ| = 1,5% (mediana), 4,2% (percentil 90) e 6,6% (máximo). Diferenças de variação menores que isso são acaso; no valor de uma única skill o ruído é maior (poucas conjurações por luta).

## 11. Sensibilidade da vitória em PvP 1x1 à premissa de acerto

Vitória das builds de PvP solo quando as probabilidades de acerto em jogador são multiplicadas por 0,8 e por 1,2 (o resultado do relatório usa 1,0). Builds cuja posição relativa muda muito dependem da premissa; leia os veredictos com cautela.

| Build | acerto ×0,8 | acerto ×1,0 | acerto ×1,2 |
|---|---:|---:|---:|
| Guerreiro PvE solo | 69% | 65% | 59% |
| Guerreiro PvE grupo | 60% | 58% | 56% |
| Guerreiro PvP solo | 60% | 63% | 61% |
| Guerreiro PvP 5x5 | 21% | 21% | 18% |
| Arqueiro PvE solo | 49% | 51% | 47% |
| Arqueiro PvE grupo | 21% | 15% | 15% |
| Arqueiro PvP solo | 9% | 15% | 16% |
| Arqueiro PvP 5x5 | 17% | 23% | 20% |
| Clérigo PvE solo | 100% | 100% | 100% |
| Clérigo PvE grupo (Q Focada) | 42% | 36% | 36% |
| Clérigo PvE grupo (Q Área) | 71% | 68% | 61% |
| Clérigo PvP solo | 90% | 91% | 85% |
| Clérigo PvP 5x5 (Q Área) | 96% | 97% | 97% |
| Clérigo PvP 5x5 (Q Focada) | 73% | 68% | 63% |
| Mago PvE solo | 45% | 40% | 43% |
| Mago PvE grupo | 5% | 10% | 7% |
| Mago PvP solo | 46% | 39% | 39% |
| Mago PvP 5x5 | 9% | 6% | 7% |

## 12. Achados

### 12.1 Builds fortes ou fracas demais (faixa 0,6x–1,5x da mediana da classe)

- **Só um desvio passa dos limites (seção 8): o Mago PvE solo (Varinha, E barata de 36 s e kit de custo −15%) fica em ~1,56x da mediana da classe contra o chefe** (76 de DPS contra 43 a 56 das outras três builds do Mago); nos demais cenários fica em 0,9x–1,3x. Nenhuma build fica abaixo de 0,6x. O Mago de grupo (Cajado + Mente Clara/Duplo/Rastro) fica na faixa baixa porque Rastro Gélido e a parte defensiva de Mente Clara não são medidos.
- **Em armas (E + kit) a dispersão é pequena**: nenhuma arma passa de 1,3x nem cai abaixo de 0,85x da mediana da classe (Arco Curto é a mais alta do Arqueiro, ~1,28x contra o chefe; o Cajado Sagrado a mais baixa do Clérigo, ~0,87x).
- **PvP 1x1 é onde as classes se separam** (tabelas 5 e 9, com sensibilidade na 11): o Clérigo vence a maior parte dos duelos (build de PvP solo ~64–70%; as neutras com Cajado, Cetro e Maça entre ~85% e 96%) porque a Cura em Área recupera mais do que um único adversário causa; o Guerreiro de Espada Larga ou de Uma Mão fica em ~82–85% (Montante e Lâmina Rúnica ~65–70%); o **Arqueiro perde a maior parte dos duelos (Arco Curto ~54%, Besta ~30%, Arco Longo ~27%; a build de PvP solo com Besta ~17–25%)** e o **Mago com Orbe Instável ou Cajado Arcano ~20–26%** (Varinha ~42%). A ordem é estável para acerto ×0,8 e ×1,2 (seção 11), ou seja, não é só efeito da premissa de acerto.

### 12.2 Gargalos de recurso

- **Em lutas longas todas as classes ficam sem recurso a maior parte do tempo.** No chefe (300 s) o tempo "sem recurso" é ~64–81% no Guerreiro, ~49–72% no Arqueiro, ~56–86% no Mago (Mago PvP 5x5: 86%) e ~42–56% no Clérigo; em PvE solo é 1–40% e em PvP 1x1 8–46%. A regeneração (5 a 7 por segundo, mais o bônus de equipamento) paga só ~1/3 do gasto de uma rotação completa (custo médio de 11–19 por segundo no PvE solo).
- Consequência medida: **variações de recarga da E não aumentam o uso da E quando a classe está limitada por recurso** (Colosso Ágil: Δ do valor da skill ≈ 0%; Salva Rápida: +1% em PvP 1x1), e as variações de custo (Chama Econômica, Fogo Econômico) valem proporcionalmente mais no Mago.

### 12.3 Variações

- **Valor modesto como projetado** (≤ ~25% do valor da skill para a maioria), mas **dez passam de 25% do valor da própria skill em pelo menos um cenário** (Investida Veloz e Atordoante, Correntes de Gelo, Flecha Gelada, Compressor Atordoante e Rápido, Chama Econômica, Bola Veloz, Relâmpago Longo e Meteoro Gélido). As de Q/W escalam mais que as de E porque a recarga e o controle entram no valor de uma skill que se repete a cada 4–12 s; medidas no índice total do personagem elas somam só +0,5% a +12% (o ruído é ~1–3%).
- **Outlier claro: Flecha Gelada** (Perfurar com lentidão de 25% por 3 s), valor da skill muito acima das outras variações de Q (>+100% no índice da skill; ~+25% no índice total, o maior de todas as variações). Parte vem do peso fixo da lentidão no índice (0,5 por segundo, sem escalar com a porcentagem), então é **suspeito, não comprovado**; ainda assim, uma lentidão de 25% com 75% de cobertura (3 s de efeito em recarga de 4 s) sobre um projétil que perfura é a única variação que muda o papel da skill.
- **Sem efeito mensurável** neste modelo (17 de 68): variações de **raio, duração e limite** (Cilada Duradoura, Cilada Dupla, Cura Ampla, Compressor Firme, Chuva Densa, Chuva Ampla, Salva Ampla, Cadeia Longa, Redemoinho Amplo, Cruzado Amplo, Julgamento Amplo, Virote Estilhaçante e Colosso Sísmico) porque o simulador não tem posição (o raio só mudaria o número de alvos, sempre ≥ os alvos disponíveis), e **Luz Abundante** porque a Luz Divina já cura além da vida que falta ao alvo nas lutas simuladas (cura efetiva = vida realmente recuperada). Para essas, o resultado é **"não medido"**, não "inútil"; valide-as em combate real (grupo com vários feridos, 5x5).

## 13. Bugs e inconsistências encontrados

Nenhum bug claro de números; nada foi alterado em `balance`/definições. Itens para triagem:

1. **Variações do Q do Clérigo ficam silenciosamente inertes com a Cura Focada** (Cura Abençoada, Cura Serena, Cura Ampla com `qMode=1`: Δ = 0,0% exatos). O comentário de `variacoes.ts` já avisa; falta o jogador ser avisado na interface (ou a variação valer nas duas curas). Hoje a escolha continua guardada e some do efeito ao trocar o Q.
2. **Id e nome divergentes**: a variação `m_chu_persistente` tem nome "Fogo Econômico" (só reduz custo em 8); o id sugere "persistente" (zona mais longa). Cosmético, mas confunde buscas e migrações.
3. **Mente Clara e Duplo Arcano** (Mago de grupo): o simulador respeita as travas descritas (cópia a `DUPLO_COPIA_PVP`, sem duplicar controle), mas o efeito de Mente Clara sobre a E já em recarga não é medido aqui; vale um teste de servidor dedicado se ainda não existe.
4. **Martelo Sagrado**: confirmado no código que o teto de cura usa o dano **já escalado** (`dmg` com o poder do jogador) e não o dano base da tabela; o texto "dano de até 3 alvos" está correto, e a cura do Martelo é, portanto, proporcional ao poder (não é bug, mas a "Cura Piedosa/Piedoso" +10 pontos só pesa em grupos com vários feridos).
5. **Fúria Sanguinária** e outras habilidades com `hpCostPct` são reconhecidas pelo simulador; o `hpKeepPct` impede o uso abaixo da margem (ok).

## 14. Recomendações de ajuste numérico (não aplicadas)

1. **Arqueiro em PvP 1x1** (a classe mais fraca nos duelos): subir o dano sustentado em duelo em ~25–30% (de ~26 para ~33 de DPS, paridade com o Mago de PvP solo). Opções de menor risco: **Flecha básica +8%**, **Perfurar 15 → 17 de dano** ou **Virote Explosivo 48 → 54**; evitar mexer na Cilada (já sobe o controle). Reavaliar depois com o 5x5, onde o Arqueiro de Arco Longo está em paridade.
2. **Clérigo em 1x1**: a Cura em Área recupera mais que um adversário causa. Em vez de reduzir a cura (ela é o papel do Clérigo no 5x5), **reduzir a cura sobre o próprio conjurador em duelo** (por exemplo 70% quando só há um inimigo no raio e nenhum aliado ferido) ou **subir o custo de 26 para 30**; ou aceitar o Clérigo como duelista de resistência e rebaixar a vantagem do Cetro (dano +20%).
3. **Recurso em lutas longas**: aumentar a regeneração base em ~20–30% (Fúria 5 → 6,5; Foco 6 → 7,5; Mana 6/7 → 7,5/8,5) **ou** reduzir ~10% o custo das skills de uso contínuo (W e Q). O alvo é cair de ~50–85% para ~25–40% de tempo sem recurso no chefe. Se preferir não mexer na base, a Prece de Mana (+recuperação) pode ganhar +25%.
4. **Flecha Gelada**: reduzir a lentidão para 15–20% ou a duração para 2 s, e manter a regra de maior valor sem soma; confirmar em combate real antes (ver 12.3).
5. **Variações de recarga de Q/W** (Investida Veloz, Compressor Rápido, Bola Veloz): trocar o ganho para −1,5 s / −3 s / −1 s (≈ 20–25% do valor atual) para ficarem no mesmo patamar das variações de dano.
6. **Variações de raio/duração/limite**: sem efeito medível aqui; antes de ajustar, medir em 5x5 real (contagem de alvos atingidos por conjuração).
7. **Mago PvE solo (Varinha) no chefe**: ~1,56x da mediana da classe; se confirmado em jogo, a saída mais simples é reduzir o bônus de custo da Varinha (−15% → −10%) em vez de mexer em dano.

## 15. Como reproduzir

```powershell
npx.cmd tsx scripts/simular-builds-v2.ts --escrever
npm.cmd run test:simulacao-builds:unit -w @frixep/server
```

Os resultados são idênticos a cada execução (semente fixa por cenário e por índice de repetição). Alterar uma skill, variação ou slot em `packages/shared` muda as tabelas; regenere o relatório depois.
