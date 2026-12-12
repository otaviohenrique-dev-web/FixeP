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
| Guerreiro PvE solo | 221 | 10,5 | 1,00 | 0,81 | 99% | 12,7 | 10% | 22,3 | 2,3 | 94 |
| Guerreiro PvE grupo | 211 | 0,0 | 0,88 | 0,48 | 98% | 14,5 | 40% | 21,3 | 2,7 | 87 |
| Guerreiro PvP solo | 227 | 0,0 | 0,91 | 0,95 | 99% | 14,1 | 26% | 22,9 | 2,6 | 73 |
| Guerreiro PvP 5x5 | 185 | 0,0 | 1,00 | 1,04 | 99% | 14,8 | 38% | 18,6 | 2,7 | 94 |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 130 | 5,9 | 0,00 | 0,62 | 97% | 11,1 | 39% | 13,1 | 1,2 | 91 |
| Arqueiro PvE grupo | 124 | 0,0 | 0,00 | 0,83 | 97% | 13,1 | 19% | 12,4 | 1,9 | 95 |
| Arqueiro PvP solo | 123 | 0,0 | 0,12 | 0,80 | 95% | 12,0 | 1% | 12,4 | 1,7 | 88 |
| Arqueiro PvP 5x5 | 107 | 0,0 | 0,12 | 0,74 | 97% | 12,6 | 31% | 10,7 | 1,7 | 101 |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 82 | 21,3 | 0,24 | 0,00 | 98% | 15,2 | 20% | 8,1 | 1,0 | 236 |
| Clérigo PvE grupo (Q Focada) | 37 | 16,2 | 0,21 | 0,00 | 98% | 11,6 | 32% | 3,6 | 1,2 | 504 |
| Clérigo PvE grupo (Q Área) | 43 | 18,6 | 0,21 | 0,00 | 99% | 12,1 | 24% | 4,2 | 1,1 | 435 |
| Clérigo PvP solo | 69 | 14,8 | 0,26 | 0,00 | 97% | 15,9 | 25% | 6,9 | 1,5 | 266 |
| Clérigo PvP 5x5 (Q Área) | 47 | 22,7 | 0,23 | 0,00 | 98% | 12,1 | 19% | 4,6 | 1,0 | 432 |
| Clérigo PvP 5x5 (Q Focada) | 42 | 23,0 | 0,22 | 0,00 | 99% | 11,4 | 22% | 4,0 | 1,1 | 521 |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 117 | 8,3 | 0,22 | 0,97 | 98% | 16,8 | 25% | 11,7 | 1,1 | 104 |
| Mago PvE grupo | 103 | 0,0 | 0,15 | 0,86 | 97% | 17,8 | 18% | 10,2 | 2,0 | 119 |
| Mago PvP solo | 127 | 0,0 | 0,28 | 0,76 | 98% | 17,4 | 30% | 12,7 | 1,9 | 87 |
| Mago PvP 5x5 | 107 | 0,0 | 0,33 | 0,63 | 98% | 18,1 | 29% | 10,7 | 2,0 | 108 |

## 4. Chefe

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 117 | 0,0 | 0,09 | 0,08 | 92% | 7,0 | 64% | 100% |
| Guerreiro PvE grupo | 95 | 0,0 | 0,05 | 0,02 | 94% | 6,7 | 74% | 100% |
| Guerreiro PvP solo | 104 | 0,0 | 0,05 | 0,09 | 90% | 6,7 | 76% | 100% |
| Guerreiro PvP 5x5 | 77 | 0,0 | 0,04 | 0,10 | 88% | 6,2 | 81% | 100% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 115 | 0,0 | 0,00 | 0,06 | 87% | 8,0 | 66% | 100% |
| Arqueiro PvE grupo | 80 | 0,0 | 0,00 | 0,08 | 86% | 7,4 | 72% | 100% |
| Arqueiro PvP solo | 82 | 0,0 | 0,03 | 0,10 | 86% | 7,4 | 49% | 100% |
| Arqueiro PvP 5x5 | 73 | 0,0 | 0,02 | 0,08 | 84% | 7,3 | 64% | 100% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 62 | 21,8 | 0,03 | 0,00 | 83% | 12,3 | 44% | 0% |
| Clérigo PvE grupo (Q Focada) | 32 | 14,1 | 0,02 | 0,00 | 82% | 10,3 | 56% | 0% |
| Clérigo PvE grupo (Q Área) | 33 | 15,6 | 0,03 | 0,00 | 86% | 10,2 | 47% | 0% |
| Clérigo PvP solo | 55 | 16,8 | 0,03 | 0,00 | 82% | 13,2 | 42% | 0% |
| Clérigo PvP 5x5 (Q Área) | 39 | 20,8 | 0,03 | 0,00 | 87% | 10,0 | 46% | 0% |
| Clérigo PvP 5x5 (Q Focada) | 41 | 17,1 | 0,02 | 0,00 | 81% | 10,8 | 55% | 0% |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 77 | 0,0 | 0,03 | 0,09 | 84% | 11,4 | 56% | 100% |
| Mago PvE grupo | 43 | 0,0 | 0,01 | 0,02 | 83% | 8,2 | 83% | 29% |
| Mago PvP solo | 57 | 0,0 | 0,02 | 0,02 | 87% | 8,6 | 81% | 100% |
| Mago PvP 5x5 | 43 | 0,0 | 0,03 | 0,01 | 85% | 8,2 | 86% | 54% |

## 5. PvP 1x1

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 31,0 | 11,5 | 0,15 | 0,10 | 60% | 65% | 13,3 | 10% | 82% |
| Guerreiro PvE grupo | 31,8 | 0,0 | 0,15 | 0,10 | 68% | 64% | 14,7 | 35% | 69% |
| Guerreiro PvP solo | 36,5 | 0,0 | 0,14 | 0,10 | 58% | 64% | 15,6 | 20% | 78% |
| Guerreiro PvP 5x5 | 27,8 | 0,0 | 0,15 | 0,11 | 62% | 66% | 14,5 | 37% | 33% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 28,3 | 11,1 | 0,00 | 0,09 | 100% | 55% | 14,4 | 19% | 66% |
| Arqueiro PvE grupo | 28,1 | 0,0 | 0,00 | 0,13 | 100% | 60% | 17,0 | 3% | 13% |
| Arqueiro PvP solo | 27,1 | 0,0 | 0,10 | 0,11 | 100% | 61% | 14,5 | 0% | 17% |
| Arqueiro PvP 5x5 | 25,1 | 0,0 | 0,04 | 0,12 | 100% | 56% | 16,4 | 17% | 15% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 20,2 | 22,5 | 0,08 | 0,08 | 81% | 53% | 16,2 | 7% | 100% |
| Clérigo PvE grupo (Q Focada) | 10,5 | 12,1 | 0,04 | 0,06 | 85% | 57% | 10,7 | 48% | 36% |
| Clérigo PvE grupo (Q Área) | 11,8 | 14,1 | 0,05 | 0,05 | 82% | 55% | 11,5 | 35% | 59% |
| Clérigo PvP solo | 15,8 | 14,0 | 0,06 | 0,06 | 83% | 51% | 15,0 | 32% | 64% |
| Clérigo PvP 5x5 (Q Área) | 13,3 | 20,0 | 0,07 | 0,06 | 80% | 56% | 11,7 | 9% | 84% |
| Clérigo PvP 5x5 (Q Focada) | 10,9 | 17,7 | 0,04 | 0,06 | 83% | 54% | 10,5 | 38% | 64% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 26,1 | 12,2 | 0,05 | 0,09 | 73% | 55% | 19,2 | 8% | 65% |
| Mago PvE grupo | 24,1 | 0,0 | 0,05 | 0,13 | 83% | 50% | 23,7 | 3% | 6% |
| Mago PvP solo | 31,2 | 0,0 | 0,10 | 0,11 | 87% | 61% | 21,8 | 9% | 39% |
| Mago PvP 5x5 | 23,0 | 0,0 | 0,09 | 0,11 | 86% | 54% | 21,5 | 13% | 7% |

## 6. PvP 5x5

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 85,0 | 9,2 | 0,33 | 0,38 | 31% | 92% | 19,0 | 5% | 38% | 38% |
| Guerreiro PvE grupo | 78,7 | 0,0 | 0,33 | 0,24 | 33% | 92% | 16,8 | 18% | 50% | 54% |
| Guerreiro PvP solo | 82,1 | 0,0 | 0,21 | 0,52 | 21% | 82% | 18,4 | 13% | 46% | 54% |
| Guerreiro PvP 5x5 | 82,2 | 0,0 | 0,33 | 0,55 | 26% | 77% | 22,9 | 23% | 25% | 29% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 51,0 | 9,2 | 0,00 | 0,71 | 100% | 71% | 21,1 | 1% | 33% | 42% |
| Arqueiro PvE grupo | 55,3 | 0,0 | 0,00 | 0,73 | 100% | 72% | 25,2 | 1% | 46% | 50% |
| Arqueiro PvP solo | 63,6 | 0,0 | 0,25 | 0,69 | 72% | 75% | 21,4 | 0% | 33% | 46% |
| Arqueiro PvP 5x5 | 60,8 | 0,0 | 0,28 | 0,58 | 82% | 86% | 23,5 | 3% | 29% | 29% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 51,3 | 53,2 | 0,22 | 0,96 | 55% | 72% | 18,6 | 1% | 21% | 21% |
| Clérigo PvE grupo (Q Focada) | 15,5 | 59,4 | 0,26 | 0,80 | 58% | 67% | 21,0 | 7% | 21% | 21% |
| Clérigo PvE grupo (Q Área) | 15,4 | 74,9 | 0,24 | 0,77 | 51% | 67% | 19,6 | 6% | 25% | 29% |
| Clérigo PvP solo | 45,5 | 61,1 | 0,23 | 0,64 | 34% | 79% | 25,3 | 4% | 21% | 25% |
| Clérigo PvP 5x5 (Q Área) | 17,7 | 130,2 | 0,28 | 0,68 | 45% | 75% | 21,4 | 4% | 29% | 29% |
| Clérigo PvP 5x5 (Q Focada) | 17,7 | 117,0 | 0,27 | 0,68 | 45% | 75% | 22,8 | 4% | 29% | 33% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 75,0 | 5,5 | 0,10 | 0,99 | 33% | 73% | 27,2 | 0% | 25% | 33% |
| Mago PvE grupo | 63,2 | 0,0 | 0,06 | 1,12 | 26% | 54% | 36,8 | 1% | 21% | 38% |
| Mago PvP solo | 89,4 | 0,0 | 0,53 | 0,77 | 57% | 82% | 22,6 | 1% | 46% | 54% |
| Mago PvP 5x5 | 102,2 | 0,0 | 0,81 | 0,84 | 51% | 86% | 32,6 | 3% | 25% | 29% |

## 7. Tempo para matar alvos de referência (s, sem retaliação)

Mob = 1 esqueleto nível 30; matilha = 4 esqueletos; chefe = Soberano das Catacumbas (teto 600 s); PvP = um guerreiro de PvP 5x5 parado (sem esquiva, com redução de dano da armadura; teto 120 s).

**Guerreiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Guerreiro PvE solo | 2,6 | 5,8 | 89 | 11,7 |
| Guerreiro PvE grupo | 2,6 | 7,9 | 104 | 15,4 |
| Guerreiro PvP solo | 1,9 | 7,2 | 94 | 11,8 |
| Guerreiro PvP 5x5 | 2,5 | 7,0 | 127 | 18,6 |

**Arqueiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Arqueiro PvE solo | 3,1 | 10,7 | 91 | 14,3 |
| Arqueiro PvE grupo | 3,7 | 13,3 | 128 | 19,0 |
| Arqueiro PvP solo | 3,5 | 12,4 | 122 | 17,8 |
| Arqueiro PvP 5x5 | 5,2 | 14,4 | 135 | 16,6 |

**Clérigo**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Clérigo PvE solo | 8,0 | 22,3 | 173 | 24,0 |
| Clérigo PvE grupo (Q Focada) | 11,7 | 41,2 | 234 | 38,3 |
| Clérigo PvE grupo (Q Área) | 11,7 | 41,2 | 234 | 38,3 |
| Clérigo PvP solo | 9,0 | 25,0 | 204 | 27,3 |
| Clérigo PvP 5x5 (Q Área) | 11,7 | 41,2 | 234 | 38,3 |
| Clérigo PvP 5x5 (Q Focada) | 11,7 | 41,2 | 234 | 38,3 |

**Mago**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Mago PvE solo | 3,3 | 11,8 | 137 | 15,1 |
| Mago PvE grupo | 3,3 | 8,3 | 243 | 41,5 |
| Mago PvP solo | 2,7 | 10,1 | 185 | 12,7 |
| Mago PvP 5x5 | 2,3 | 12,6 | 248 | 24,8 |

## 8. Outliers (índice de contribuição vs. mediana da classe)

Razão = índice da build / mediana do índice das builds da MESMA classe no mesmo cenário. Limiares: **forte demais > 1,5x**, **fraca demais < 0,6x**. Duas populações: as builds recomendadas (algumas foram desenhadas para outro cenário; ficar abaixo no cenário alheio é esperado) e as armas neutras (mesmas peças D/R/F, sem mão secundária: isola a E e o kit da arma).

**Builds recomendadas**

| Classe | Build | PvE solo | Chefe | PvP 1x1 | PvP 5x5 |
|---|---:|---:|---:|---:|---:|
| Guerreiro | Guerreiro PvE solo | 1,07 | 1,20 | 1,14 | 0,99 |
| Guerreiro | Guerreiro PvE grupo | 0,95 | 0,95 | 0,87 | 0,68 |
| Guerreiro | Guerreiro PvP solo | 1,05 | 1,05 | 1,06 | 1,01 |
| Guerreiro | Guerreiro PvP 5x5 | 0,94 | 0,79 | 0,94 | 1,14 |
| Arqueiro | Arqueiro PvE solo | 1,02 | 1,39 | 1,21 | 0,98 |
| Arqueiro | Arqueiro PvE grupo | 0,98 | 0,97 | 0,96 | 0,81 |
| Arqueiro | Arqueiro PvP solo | 1,02 | 1,03 | 1,04 | 1,02 |
| Arqueiro | Arqueiro PvP 5x5 | 0,90 | 0,91 | 0,86 | 1,10 |
| Clérigo | Clérigo PvE solo | 1,46 | 1,42 | 1,47 | 0,99 |
| Clérigo | Clérigo PvE grupo (Q Focada) | 0,82 | 0,79 | 0,77 | 0,76 |
| Clérigo | Clérigo PvE grupo (Q Área) | 0,92 | 0,83 | 0,89 | 0,88 |
| Clérigo | Clérigo PvP solo | 1,23 | 1,22 | 1,03 | 1,01 |
| Clérigo | Clérigo PvP 5x5 (Q Área) | 1,04 | 1,01 | 1,15 | 1,38 |
| Clérigo | Clérigo PvP 5x5 (Q Focada) | 0,96 | 0,99 | 0,97 | 1,27 |
| Mago | Mago PvE solo | 1,08 | 1,56 ⚠ forte | 1,26 | 0,89 |
| Mago | Mago PvE grupo | 0,89 | 0,85 | 0,88 | 0,62 |
| Mago | Mago PvP solo | 1,07 | 1,13 | 1,12 | 1,11 |
| Mago | Mago PvP 5x5 | 0,93 | 0,87 | 0,84 | 1,25 |

**Armas neutras (E + kit)**

| Classe | Build | PvE solo | Chefe | PvP 1x1 |
|---|---:|---:|---:|---:|
| Guerreiro | Montante (neutra) | 0,92 | 0,88 | 0,95 |
| Guerreiro | Espada Larga (neutra) | 1,12 | 1,13 | 1,13 |
| Guerreiro | Lâmina Rúnica (neutra) | 0,94 | 0,93 | 0,93 |
| Guerreiro | Espada de Uma Mão (neutra) | 1,06 | 1,07 | 1,05 |
| Arqueiro | Arco Longo (neutra) | 0,94 | 0,94 | 1,00 |
| Arqueiro | Arco Curto (neutra) | 1,13 | 1,28 | 1,15 |
| Arqueiro | Besta (neutra) | 1,00 | 1,00 | 1,00 |
| Clérigo | Cajado Sagrado (neutra) | 0,87 | 0,94 | 1,00 |
| Clérigo | Cetro (neutra) | 1,06 | 1,08 | 1,05 |
| Clérigo | Maça (neutra) | 1,00 | 1,00 | 0,98 |
| Mago | Orbe Instável (neutra) | 1,00 | 0,92 | 0,99 |
| Mago | Cajado Arcano (neutra) | 1,00 | 1,00 | 1,00 |
| Mago | Varinha (neutra) | 1,06 | 1,19 | 1,14 |

**Resumo dos outliers (>1,5x ou <0,6x)**

| População | Classe | Build | Cenário | Razão | Veredito |
|---|---:|---:|---:|---:|---:|
| recomendada | Mago | Mago PvE solo | Chefe | 1,56 | forte demais |

## 9. Armas e E (builds neutras)

**Guerreiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Montante | Queda do Colosso | 175 | 10,6 | 89 | 0,14 | 70% |
| Espada Larga | Redemoinho de Lâminas | 221 | 10,5 | 117 | 0,15 | 82% |
| Lâmina Rúnica | Sentença Rúnica | 176 | 10,7 | 93 | 0,13 | 65% |
| Espada de Uma Mão | Golpe Cruzado | 211 | 10,5 | 113 | 0,13 | 85% |

**Arqueiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Arco Longo | Salva Final | 94 | 6,1 | 75 | 0,00 | 27% |
| Arco Curto | Chuva | 121 | 5,2 | 105 | 0,00 | 54% |
| Besta | Virote Explosivo | 100 | 6,0 | 80 | 0,00 | 30% |

**Clérigo**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Cajado Sagrado | Luz Divina | 45 | 25,3 | 39 | 0,07 | 96% |
| Cetro | Julgamento | 70 | 20,5 | 55 | 0,07 | 96% |
| Maça | Martelo Sagrado | 65 | 18,9 | 50 | 0,06 | 85% |

**Mago**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Orbe Instável | Meteoro | 99 | 6,7 | 52 | 0,07 | 20% |
| Cajado Arcano | Chuva de Fogo | 103 | 6,6 | 57 | 0,04 | 26% |
| Varinha | Raio em Cadeia | 108 | 6,1 | 68 | 0,05 | 42% |

## 10. Variações (Q, W e E por arma) contra a base

Cada variação é comparada com a mesma build sem ela (peças neutras; a E usa a arma que tem a skill da variação). «Valor da skill» = dano + cura efetiva + controle (ponderado como o índice) causados SÓ por aquele slot, por segundo; é a medida certa para uma variação, porque o índice total dilui uma E de 20–40 s. Marcadas: **inerte** (|Δ| < 1% nos dois cenários) e **grande** (|Δ| > 25%, limite de projeto de `variacoes.ts`). «Inerte» em variações de área (raio) ou de duração costuma ser limitação do modelo (sem posição, o raio só muda a contagem de alvos em 5x5), não defeito da variação.

| Classe | Slot | Variação | Δ valor da skill PvE solo | Δ valor da skill PvP 1x1 | Δ índice total PvE solo | Marca |
|---|---:|---:|---:|---:|---:|---:|
| Guerreiro | Q | Investida Pesada | +6,6% | +4,2% | -0,4% |  |
| Guerreiro | Q | Investida Veloz | +34,3% | +36,2% | -4,7% | grande |
| Guerreiro | Q | Investida Atordoante | +23,5% | +29,2% | +0,5% | grande |
| Guerreiro | W | Correntes de Gelo | +10,2% | +37,4% | +1,5% | grande |
| Guerreiro | W | Correntes Pesadas | +3,1% | +1,7% | +0,6% |  |
| Guerreiro | W | Correntes Longas | +24,9% | +0,0% | +5,7% |  |
| Guerreiro | E (Montante) | Colosso Sísmico | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Montante) | Colosso Pesado | +18,8% | +16,4% | +1,4% |  |
| Guerreiro | E (Montante) | Colosso Ágil | +0,0% | -1,0% | +0,0% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Cortante | +4,9% | +9,0% | +0,5% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Veloz | +6,4% | +1,4% | -0,3% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Pesada | +8,0% | +14,6% | -0,3% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Duradoura | +0,0% | +1,2% | +0,0% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Veloz | +12,4% | +7,0% | -0,0% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Pesado | +11,9% | +16,0% | +2,1% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Veloz | +2,0% | +3,8% | +0,3% |  |
| Arqueiro | Q | Flecha Gelada | +135,7% | +149,3% | +26,6% | grande |
| Arqueiro | Q | Flecha Pesada | +16,5% | +8,9% | +3,7% |  |
| Arqueiro | Q | Flecha Veloz | +19,1% | +23,4% | -1,4% |  |
| Arqueiro | W | Cilada Explosiva | +10,5% | +2,5% | +3,4% |  |
| Arqueiro | W | Cilada Duradoura | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | W | Cilada Dupla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Densa | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Certeira | +19,5% | +9,2% | +1,9% |  |
| Arqueiro | E (Arco Curto) | Chuva Frenética | +0,4% | -3,7% | +0,6% |  |
| Arqueiro | E (Arco Longo) | Salva Pesada | +8,9% | +11,6% | +1,6% |  |
| Arqueiro | E (Arco Longo) | Salva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Longo) | Salva Rápida | +10,9% | +1,0% | -5,1% |  |
| Arqueiro | E (Besta) | Virote Pesado | +12,1% | +11,1% | +2,5% |  |
| Arqueiro | E (Besta) | Virote Estilhaçante | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Besta) | Virote Ágil | -2,1% | +0,0% | -1,7% |  |
| Clérigo | Q | Cura Abençoada | +14,9% | +8,6% | +2,7% |  |
| Clérigo | Q | Cura Abençoada (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Serena | -1,7% | -6,1% | -1,3% |  |
| Clérigo | Q | Cura Serena (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Firme | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Atordoante | +22,5% | +31,7% | +2,9% | grande |
| Clérigo | W | Compressor Rápido | +41,2% | +29,3% | +5,3% | grande |
| Clérigo | E (Cetro) | Julgamento Sagrado | +13,3% | +21,0% | +2,0% |  |
| Clérigo | E (Cetro) | Julgamento Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | E (Cetro) | Julgamento Veloz | +4,6% | +21,1% | +1,1% |  |
| Clérigo | E (Cajado Sagrado) | Luz Abundante | +0,0% | +0,1% | +0,0% | inerte |
| Clérigo | E (Cajado Sagrado) | Luz Protetora | +2,6% | -5,6% | -0,4% |  |
| Clérigo | E (Cajado Sagrado) | Luz Breve | +10,4% | -0,3% | -1,3% |  |
| Clérigo | E (Maça) | Martelo Pesado | +16,0% | +16,4% | +1,9% |  |
| Clérigo | E (Maça) | Martelo Piedoso | +3,0% | +4,2% | -0,3% |  |
| Clérigo | E (Maça) | Martelo Veloz | +4,0% | -10,7% | +0,4% |  |
| Mago | Q | Chama Econômica | +25,7% | +9,4% | +11,7% | grande |
| Mago | Q | Bola Pesada | +8,8% | +4,0% | +3,6% |  |
| Mago | Q | Bola Veloz | +27,7% | +36,5% | +7,2% | grande |
| Mago | W | Relâmpago Longo | +18,9% | +26,5% | +5,1% | grande |
| Mago | W | Raio Concentrado | +8,6% | +7,1% | +2,5% |  |
| Mago | W | Raio Veloz | +12,0% | +9,7% | -1,4% |  |
| Mago | E (Cajado Arcano) | Fogo Econômico | -6,8% | -4,8% | -2,3% |  |
| Mago | E (Cajado Arcano) | Chuva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Cajado Arcano) | Chuva Ardente | +11,5% | +18,2% | -1,1% |  |
| Mago | E (Orbe Instável) | Meteoro Pesado | +12,9% | +13,6% | +0,5% |  |
| Mago | E (Orbe Instável) | Meteoro Gélido | +27,1% | +17,1% | +3,0% | grande |
| Mago | E (Orbe Instável) | Meteoro Veloz | -5,4% | +3,2% | -3,4% |  |
| Mago | E (Varinha) | Cadeia Longa | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Varinha) | Cadeia Forte | +4,9% | +11,6% | -0,2% |  |
| Mago | E (Varinha) | Cadeia Veloz | -1,2% | +7,2% | -2,9% |  |

**Ruído da simulação.** Reexecutando as 26 builds neutras com outro conjunto de 24 sementes, o índice total muda |Δ| = 1,3% (mediana), 2,8% (percentil 90) e 5,7% (máximo). Diferenças de variação menores que isso são acaso; no valor de uma única skill o ruído é maior (poucas conjurações por luta).

## 11. Sensibilidade da vitória em PvP 1x1 à premissa de acerto

Vitória das builds de PvP solo quando as probabilidades de acerto em jogador são multiplicadas por 0,8 e por 1,2 (o resultado do relatório usa 1,0). Builds cuja posição relativa muda muito dependem da premissa; leia os veredictos com cautela.

| Build | acerto ×0,8 | acerto ×1,0 | acerto ×1,2 |
|---|---:|---:|---:|
| Guerreiro PvE solo | 95% | 82% | 76% |
| Guerreiro PvE grupo | 76% | 69% | 65% |
| Guerreiro PvP solo | 78% | 78% | 75% |
| Guerreiro PvP 5x5 | 38% | 33% | 28% |
| Arqueiro PvE solo | 81% | 66% | 61% |
| Arqueiro PvE grupo | 18% | 13% | 9% |
| Arqueiro PvP solo | 25% | 17% | 19% |
| Arqueiro PvP 5x5 | 19% | 15% | 14% |
| Clérigo PvE solo | 98% | 100% | 100% |
| Clérigo PvE grupo (Q Focada) | 40% | 36% | 24% |
| Clérigo PvE grupo (Q Área) | 54% | 59% | 63% |
| Clérigo PvP solo | 66% | 64% | 70% |
| Clérigo PvP 5x5 (Q Área) | 83% | 84% | 88% |
| Clérigo PvP 5x5 (Q Focada) | 73% | 64% | 56% |
| Mago PvE solo | 86% | 65% | 56% |
| Mago PvE grupo | 2% | 6% | 5% |
| Mago PvP solo | 44% | 39% | 38% |
| Mago PvP 5x5 | 15% | 7% | 5% |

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
