# Simulação de balanceamento das builds V2

> Gerado por `npx tsx scripts/simular-builds-v2.ts --escrever` (determinístico: 24 sementes fixas por cenário; mesmo código = mesmos números). Motor: [packages/shared/src/simulador_builds.ts](../packages/shared/src/simulador_builds.ts); builds: [simulador_builds_dados.ts](../packages/shared/src/simulador_builds_dados.ts); teste: `packages/server/test/simulacao-builds.unit.ts`. Os números refletem o balanceamento já ajustado conforme as recomendações da seção 14 (comparação antes/depois na seção 15).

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
| Guerreiro PvE solo | 237 | 10,4 | 1,10 | 0,89 | 99% | 13,7 | 7% | 24,0 | 2,1 | 83 |
| Guerreiro PvE grupo | 220 | 0,0 | 0,91 | 0,43 | 99% | 14,8 | 26% | 22,2 | 2,3 | 72 |
| Guerreiro PvP solo | 237 | 0,0 | 0,92 | 1,00 | 99% | 14,8 | 20% | 23,9 | 2,5 | 63 |
| Guerreiro PvP 5x5 | 191 | 0,0 | 1,04 | 1,07 | 99% | 15,1 | 5% | 19,2 | 2,5 | 84 |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 164 | 7,1 | 0,00 | 0,93 | 97% | 12,3 | 30% | 16,5 | 1,2 | 71 |
| Arqueiro PvE grupo | 153 | 0,0 | 0,00 | 0,97 | 98% | 13,8 | 0% | 15,5 | 1,9 | 75 |
| Arqueiro PvP solo | 145 | 0,0 | 0,13 | 0,84 | 96% | 11,6 | 0% | 14,6 | 1,8 | 77 |
| Arqueiro PvP 5x5 | 134 | 0,0 | 0,13 | 0,91 | 98% | 13,6 | 5% | 13,5 | 1,7 | 78 |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 85 | 23,5 | 0,26 | 0,00 | 97% | 15,2 | 22% | 8,5 | 0,7 | 230 |
| Clérigo PvE grupo (Q Focada) | 47 | 21,2 | 0,22 | 0,00 | 97% | 12,2 | 20% | 4,6 | 1,0 | 409 |
| Clérigo PvE grupo (Q Área) | 51 | 19,7 | 0,25 | 0,00 | 99% | 12,9 | 21% | 5,0 | 1,0 | 360 |
| Clérigo PvP solo | 79 | 18,4 | 0,24 | 0,00 | 97% | 16,8 | 22% | 7,8 | 1,0 | 233 |
| Clérigo PvP 5x5 (Q Área) | 54 | 23,4 | 0,24 | 0,00 | 97% | 12,7 | 18% | 5,3 | 0,9 | 369 |
| Clérigo PvP 5x5 (Q Focada) | 49 | 25,6 | 0,22 | 0,00 | 99% | 11,2 | 20% | 4,7 | 0,9 | 441 |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 129 | 8,9 | 0,23 | 1,09 | 98% | 18,6 | 14% | 12,9 | 1,0 | 91 |
| Mago PvE grupo | 130 | 0,0 | 0,18 | 1,01 | 97% | 19,8 | 14% | 13,1 | 2,0 | 92 |
| Mago PvP solo | 137 | 0,0 | 0,27 | 0,92 | 98% | 19,0 | 29% | 13,8 | 1,8 | 77 |
| Mago PvP 5x5 | 126 | 0,0 | 0,38 | 0,81 | 99% | 19,8 | 13% | 12,6 | 1,9 | 91 |

## 4. Chefe

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 123 | 0,0 | 0,15 | 0,12 | 91% | 8,7 | 39% | 100% |
| Guerreiro PvE grupo | 105 | 0,0 | 0,08 | 0,03 | 92% | 8,3 | 66% | 100% |
| Guerreiro PvP solo | 115 | 0,0 | 0,10 | 0,11 | 88% | 8,5 | 65% | 100% |
| Guerreiro PvP 5x5 | 87 | 0,0 | 0,10 | 0,13 | 87% | 8,0 | 65% | 100% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 157 | 0,0 | 0,00 | 0,18 | 86% | 10,3 | 37% | 100% |
| Arqueiro PvE grupo | 117 | 0,0 | 0,00 | 0,13 | 86% | 9,6 | 36% | 100% |
| Arqueiro PvP solo | 118 | 0,0 | 0,04 | 0,16 | 87% | 9,4 | 3% | 100% |
| Arqueiro PvP 5x5 | 102 | 0,0 | 0,02 | 0,12 | 86% | 9,1 | 34% | 100% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 71 | 24,7 | 0,04 | 0,00 | 86% | 13,5 | 37% | 0% |
| Clérigo PvE grupo (Q Focada) | 49 | 14,6 | 0,03 | 0,00 | 88% | 12,1 | 54% | 0% |
| Clérigo PvE grupo (Q Área) | 47 | 17,9 | 0,04 | 0,00 | 87% | 11,7 | 49% | 0% |
| Clérigo PvP solo | 66 | 19,5 | 0,05 | 0,00 | 81% | 14,6 | 39% | 0% |
| Clérigo PvP 5x5 (Q Área) | 47 | 22,0 | 0,04 | 0,00 | 87% | 11,0 | 42% | 0% |
| Clérigo PvP 5x5 (Q Focada) | 50 | 16,8 | 0,04 | 0,00 | 89% | 11,8 | 50% | 0% |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 94 | 0,0 | 0,04 | 0,14 | 85% | 14,6 | 43% | 100% |
| Mago PvE grupo | 65 | 0,0 | 0,02 | 0,06 | 82% | 10,8 | 76% | 100% |
| Mago PvP solo | 71 | 0,0 | 0,03 | 0,03 | 88% | 10,9 | 77% | 100% |
| Mago PvP 5x5 | 60 | 0,0 | 0,04 | 0,05 | 86% | 10,6 | 76% | 100% |

## 5. PvP 1x1

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 37,4 | 15,7 | 0,17 | 0,12 | 59% | 65% | 14,5 | 1% | 70% |
| Guerreiro PvE grupo | 41,8 | 0,0 | 0,19 | 0,13 | 63% | 64% | 18,7 | 9% | 78% |
| Guerreiro PvP solo | 46,9 | 0,0 | 0,18 | 0,13 | 62% | 63% | 18,4 | 3% | 83% |
| Guerreiro PvP 5x5 | 35,4 | 0,0 | 0,17 | 0,12 | 58% | 64% | 17,8 | 7% | 21% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 42,2 | 17,4 | 0,00 | 0,12 | 100% | 55% | 17,4 | 0% | 82% |
| Arqueiro PvE grupo | 46,0 | 0,0 | 0,00 | 0,15 | 100% | 58% | 19,6 | 0% | 25% |
| Arqueiro PvP solo | 40,8 | 0,0 | 0,12 | 0,14 | 100% | 60% | 16,4 | 0% | 23% |
| Arqueiro PvP 5x5 | 38,4 | 0,0 | 0,03 | 0,13 | 100% | 55% | 19,7 | 0% | 22% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 25,4 | 24,6 | 0,09 | 0,10 | 81% | 55% | 19,6 | 0% | 96% |
| Clérigo PvE grupo (Q Focada) | 18,7 | 17,3 | 0,06 | 0,09 | 84% | 59% | 15,3 | 32% | 48% |
| Clérigo PvE grupo (Q Área) | 19,6 | 14,3 | 0,07 | 0,09 | 88% | 55% | 16,7 | 20% | 46% |
| Clérigo PvP solo | 25,6 | 11,8 | 0,08 | 0,09 | 86% | 51% | 20,8 | 4% | 48% |
| Clérigo PvP 5x5 (Q Área) | 20,0 | 19,5 | 0,08 | 0,09 | 84% | 55% | 16,6 | 7% | 61% |
| Clérigo PvP 5x5 (Q Focada) | 19,6 | 22,7 | 0,07 | 0,09 | 89% | 56% | 15,4 | 19% | 68% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 33,4 | 15,6 | 0,06 | 0,12 | 76% | 54% | 21,7 | 0% | 39% |
| Mago PvE grupo | 33,1 | 0,0 | 0,06 | 0,14 | 85% | 50% | 27,0 | 0% | 1% |
| Mago PvP solo | 42,1 | 0,0 | 0,10 | 0,13 | 88% | 61% | 24,9 | 0% | 43% |
| Mago PvP 5x5 | 32,9 | 0,0 | 0,12 | 0,13 | 87% | 56% | 25,1 | 0% | 3% |

## 6. PvP 5x5

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 93,5 | 10,9 | 0,36 | 0,50 | 30% | 90% | 19,8 | 1% | 38% | 42% |
| Guerreiro PvE grupo | 94,3 | 0,0 | 0,41 | 0,29 | 33% | 90% | 20,6 | 8% | 33% | 42% |
| Guerreiro PvP solo | 101,1 | 0,0 | 0,25 | 0,51 | 26% | 83% | 21,6 | 2% | 33% | 46% |
| Guerreiro PvP 5x5 | 98,3 | 0,0 | 0,27 | 0,54 | 20% | 85% | 26,6 | 7% | 38% | 42% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 56,1 | 14,1 | 0,00 | 0,73 | 100% | 73% | 22,7 | 0% | 33% | 42% |
| Arqueiro PvE grupo | 77,1 | 0,0 | 0,00 | 0,60 | 100% | 79% | 25,0 | 0% | 33% | 42% |
| Arqueiro PvP solo | 99,2 | 0,0 | 0,27 | 0,66 | 78% | 82% | 26,0 | 0% | 38% | 54% |
| Arqueiro PvP 5x5 | 84,6 | 0,0 | 0,27 | 0,43 | 78% | 94% | 27,3 | 0% | 38% | 42% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 57,7 | 54,0 | 0,31 | 0,93 | 55% | 74% | 21,9 | 0% | 29% | 29% |
| Clérigo PvE grupo (Q Focada) | 22,0 | 73,4 | 0,31 | 0,75 | 44% | 71% | 24,5 | 2% | 17% | 17% |
| Clérigo PvE grupo (Q Área) | 21,9 | 78,9 | 0,30 | 0,72 | 43% | 71% | 22,8 | 5% | 38% | 38% |
| Clérigo PvP solo | 51,1 | 69,7 | 0,22 | 0,52 | 34% | 88% | 25,1 | 1% | 25% | 25% |
| Clérigo PvP 5x5 (Q Área) | 23,2 | 115,5 | 0,37 | 0,63 | 46% | 78% | 20,4 | 3% | 38% | 42% |
| Clérigo PvP 5x5 (Q Focada) | 22,3 | 118,6 | 0,39 | 0,67 | 50% | 77% | 23,3 | 1% | 25% | 33% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 83,2 | 8,4 | 0,15 | 0,99 | 33% | 72% | 31,0 | 0% | 33% | 46% |
| Mago PvE grupo | 72,2 | 0,0 | 0,05 | 1,08 | 30% | 51% | 39,9 | 0% | 33% | 38% |
| Mago PvP solo | 128,1 | 0,0 | 0,90 | 1,05 | 67% | 88% | 33,1 | 0% | 38% | 42% |
| Mago PvP 5x5 | 137,4 | 0,0 | 1,09 | 0,99 | 52% | 86% | 38,2 | 0% | 25% | 42% |

## 7. Tempo para matar alvos de referência (s, sem retaliação)

Mob = 1 esqueleto nível 30; matilha = 4 esqueletos; chefe = Soberano das Catacumbas (teto 600 s); PvP = um guerreiro de PvP 5x5 parado (sem esquiva, com redução de dano da armadura; teto 120 s).

**Guerreiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Guerreiro PvE solo | 2,5 | 5,6 | 86 | 8,7 |
| Guerreiro PvE grupo | 2,5 | 7,8 | 97 | 10,9 |
| Guerreiro PvP solo | 1,9 | 7,1 | 89 | 10,5 |
| Guerreiro PvP 5x5 | 2,5 | 6,9 | 117 | 13,5 |

**Arqueiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Arqueiro PvE solo | 2,7 | 9,8 | 67 | 7,8 |
| Arqueiro PvE grupo | 2,5 | 11,3 | 89 | 9,0 |
| Arqueiro PvP solo | 2,9 | 10,6 | 88 | 11,0 |
| Arqueiro PvP 5x5 | 4,2 | 12,4 | 100 | 13,1 |

**Clérigo**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Clérigo PvE solo | 6,9 | 20,3 | 128 | 16,8 |
| Clérigo PvE grupo (Q Focada) | 10,3 | 38,8 | 196 | 25,0 |
| Clérigo PvE grupo (Q Área) | 10,3 | 38,8 | 196 | 25,0 |
| Clérigo PvP solo | 7,8 | 22,5 | 145 | 18,2 |
| Clérigo PvP 5x5 (Q Área) | 10,3 | 38,8 | 196 | 25,0 |
| Clérigo PvP 5x5 (Q Focada) | 10,3 | 38,8 | 196 | 25,0 |

**Mago**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Mago PvE solo | 3,1 | 11,2 | 113 | 11,2 |
| Mago PvE grupo | 2,5 | 8,7 | 164 | 14,5 |
| Mago PvP solo | 2,4 | 9,7 | 149 | 11,4 |
| Mago PvP 5x5 | 2,2 | 11,0 | 179 | 16,0 |

## 8. Outliers (índice de contribuição vs. mediana da classe)

Razão = índice da build / mediana do índice das builds da MESMA classe no mesmo cenário. Limiares: **forte demais > 1,5x**, **fraca demais < 0,6x**. Duas populações: as builds recomendadas (algumas foram desenhadas para outro cenário; ficar abaixo no cenário alheio é esperado) e as armas neutras (mesmas peças D/R/F, sem mão secundária: isola a E e o kit da arma).

**Builds recomendadas**

| Classe | Build | PvE solo | Chefe | PvP 1x1 | PvP 5x5 |
|---|---:|---:|---:|---:|---:|
| Guerreiro | Guerreiro PvE solo | 1,12 | 1,16 | 1,11 | 0,95 |
| Guerreiro | Guerreiro PvE grupo | 0,94 | 0,94 | 0,90 | 0,73 |
| Guerreiro | Guerreiro PvP solo | 1,06 | 1,06 | 1,09 | 1,05 |
| Guerreiro | Guerreiro PvP 5x5 | 0,93 | 0,82 | 0,91 | 1,12 |
| Arqueiro | Arqueiro PvE solo | 1,11 | 1,32 | 1,25 | 0,83 |
| Arqueiro | Arqueiro PvE grupo | 1,01 | 0,98 | 0,99 | 0,90 |
| Arqueiro | Arqueiro PvP solo | 0,99 | 1,02 | 1,01 | 1,10 |
| Arqueiro | Arqueiro PvP 5x5 | 0,94 | 0,87 | 0,90 | 1,13 |
| Clérigo | Clérigo PvE solo | 1,39 | 1,40 | 1,28 | 0,98 |
| Clérigo | Clérigo PvE grupo (Q Focada) | 0,90 | 0,93 | 0,92 | 0,86 |
| Clérigo | Clérigo PvE grupo (Q Área) | 0,95 | 0,95 | 0,88 | 0,90 |
| Clérigo | Clérigo PvP solo | 1,24 | 1,25 | 0,98 | 1,02 |
| Clérigo | Clérigo PvP 5x5 (Q Área) | 1,02 | 1,02 | 1,02 | 1,22 |
| Clérigo | Clérigo PvP 5x5 (Q Focada) | 0,98 | 0,98 | 1,08 | 1,24 |
| Mago | Mago PvE solo | 1,05 | 1,42 | 1,19 | 0,82 |
| Mago | Mago PvE grupo | 0,97 | 0,96 | 0,89 | 0,60 ⚠ fraca |
| Mago | Mago PvP solo | 1,02 | 1,04 | 1,10 | 1,18 |
| Mago | Mago PvP 5x5 | 0,98 | 0,90 | 0,90 | 1,29 |

**Armas neutras (E + kit)**

| Classe | Build | PvE solo | Chefe | PvP 1x1 |
|---|---:|---:|---:|---:|
| Guerreiro | Montante (neutra) | 0,90 | 0,90 | 0,96 |
| Guerreiro | Espada Larga (neutra) | 1,14 | 1,10 | 1,11 |
| Guerreiro | Lâmina Rúnica (neutra) | 0,91 | 0,94 | 0,87 |
| Guerreiro | Espada de Uma Mão (neutra) | 1,09 | 1,06 | 1,04 |
| Arqueiro | Arco Longo (neutra) | 0,97 | 1,00 | 0,98 |
| Arqueiro | Arco Curto (neutra) | 1,21 | 1,31 | 1,14 |
| Arqueiro | Besta (neutra) | 1,00 | 1,00 | 1,00 |
| Clérigo | Cajado Sagrado (neutra) | 0,88 | 0,94 | 1,00 |
| Clérigo | Cetro (neutra) | 1,09 | 1,09 | 1,01 |
| Clérigo | Maça (neutra) | 1,00 | 1,00 | 0,98 |
| Mago | Orbe Instável (neutra) | 0,97 | 0,92 | 0,96 |
| Mago | Cajado Arcano (neutra) | 1,00 | 1,00 | 1,00 |
| Mago | Varinha (neutra) | 1,06 | 1,03 | 1,09 |

**Resumo dos outliers (>1,5x ou <0,6x)**

| População | Classe | Build | Cenário | Razão | Veredito |
|---|---:|---:|---:|---:|---:|
| recomendada | Mago | Mago PvE grupo | PvP 5x5 | 0,60 | fraca demais |

## 9. Armas e E (builds neutras)

**Guerreiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Montante | Queda do Colosso | 182 | 10,5 | 99 | 0,16 | 49% |
| Espada Larga | Redemoinho de Lâminas | 237 | 10,4 | 123 | 0,17 | 70% |
| Lâmina Rúnica | Sentença Rúnica | 181 | 10,9 | 102 | 0,14 | 32% |
| Espada de Uma Mão | Golpe Cruzado | 231 | 10,5 | 121 | 0,15 | 68% |

**Arqueiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Arco Longo | Salva Final | 115 | 7,1 | 108 | 0,00 | 26% |
| Arco Curto | Chuva | 149 | 6,6 | 143 | 0,00 | 67% |
| Besta | Virote Explosivo | 122 | 6,1 | 108 | 0,00 | 32% |

**Clérigo**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Cajado Sagrado | Luz Divina | 51 | 27,3 | 46 | 0,07 | 91% |
| Cetro | Julgamento | 78 | 21,0 | 64 | 0,09 | 77% |
| Maça | Martelo Sagrado | 67 | 23,5 | 56 | 0,08 | 75% |

**Mago**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Orbe Instável | Meteoro | 107 | 6,8 | 72 | 0,08 | 3% |
| Cajado Arcano | Chuva de Fogo | 114 | 7,4 | 79 | 0,05 | 11% |
| Varinha | Raio em Cadeia | 117 | 8,0 | 82 | 0,06 | 17% |

## 10. Variações (Q, W e E por arma) contra a base

Cada variação é comparada com a mesma build sem ela (peças neutras; a E usa a arma que tem a skill da variação). «Valor da skill» = dano + cura efetiva + controle (ponderado como o índice) causados SÓ por aquele slot, por segundo; é a medida certa para uma variação, porque o índice total dilui uma E de 20–40 s. Marcadas: **inerte** (|Δ| < 1% nos dois cenários) e **grande** (|Δ| > 25%, limite de projeto de `variacoes.ts`). «Inerte» em variações de área (raio) ou de duração costuma ser limitação do modelo (sem posição, o raio só muda a contagem de alvos em 5x5), não defeito da variação.

| Classe | Slot | Variação | Δ valor da skill PvE solo | Δ valor da skill PvP 1x1 | Δ índice total PvE solo | Marca |
|---|---:|---:|---:|---:|---:|---:|
| Guerreiro | Q | Investida Pesada | +6,4% | +3,6% | -0,3% |  |
| Guerreiro | Q | Investida Veloz | +3,3% | +23,1% | -0,3% |  |
| Guerreiro | Q | Investida Atordoante | +24,1% | +24,2% | +2,5% |  |
| Guerreiro | W | Correntes de Gelo | +13,5% | +26,6% | +2,6% | grande |
| Guerreiro | W | Correntes Pesadas | +2,5% | +2,3% | -0,3% |  |
| Guerreiro | W | Correntes Longas | +24,9% | +0,0% | +5,4% |  |
| Guerreiro | E (Montante) | Colosso Sísmico | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Montante) | Colosso Pesado | +15,1% | +16,1% | +1,0% |  |
| Guerreiro | E (Montante) | Colosso Ágil | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Cortante | +8,1% | +6,4% | -0,2% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Veloz | +17,5% | +13,2% | +0,1% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Pesada | +11,7% | +13,4% | -0,2% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Duradoura | +0,0% | -0,3% | +0,0% | inerte |
| Guerreiro | E (Lâmina Rúnica) | Sentença Veloz | +13,4% | +9,2% | +0,8% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Pesado | +22,3% | +15,4% | -0,1% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Veloz | +54,0% | +9,5% | -0,0% | grande |
| Arqueiro | Q | Flecha Gelada | +76,2% | +83,3% | +14,0% | grande |
| Arqueiro | Q | Flecha Pesada | +13,6% | +7,8% | +2,3% |  |
| Arqueiro | Q | Flecha Veloz | +40,1% | +14,8% | +5,1% | grande |
| Arqueiro | W | Cilada Explosiva | +5,1% | +2,1% | +0,8% |  |
| Arqueiro | W | Cilada Duradoura | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | W | Cilada Dupla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Densa | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Certeira | +8,5% | +11,5% | +0,9% |  |
| Arqueiro | E (Arco Curto) | Chuva Frenética | -5,2% | +1,5% | +0,8% |  |
| Arqueiro | E (Arco Longo) | Salva Pesada | +7,9% | +12,3% | +2,1% |  |
| Arqueiro | E (Arco Longo) | Salva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Longo) | Salva Rápida | +24,2% | +0,0% | +0,4% |  |
| Arqueiro | E (Besta) | Virote Pesado | -0,1% | +10,9% | +1,6% |  |
| Arqueiro | E (Besta) | Virote Estilhaçante | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Besta) | Virote Ágil | +5,1% | +0,0% | +0,5% |  |
| Clérigo | Q | Cura Abençoada | +6,6% | +9,7% | +0,0% |  |
| Clérigo | Q | Cura Abençoada (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Serena | -8,7% | -3,7% | -2,8% |  |
| Clérigo | Q | Cura Serena (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Firme | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Atordoante | +17,5% | +22,1% | +2,2% |  |
| Clérigo | W | Compressor Rápido | +23,5% | +24,3% | +6,3% |  |
| Clérigo | E (Cetro) | Julgamento Sagrado | +9,2% | +18,9% | +2,3% |  |
| Clérigo | E (Cetro) | Julgamento Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | E (Cetro) | Julgamento Veloz | +3,9% | +8,4% | -2,1% |  |
| Clérigo | E (Cajado Sagrado) | Luz Abundante | -0,9% | +3,5% | -0,2% |  |
| Clérigo | E (Cajado Sagrado) | Luz Protetora | +0,0% | -1,2% | -0,8% |  |
| Clérigo | E (Cajado Sagrado) | Luz Breve | +12,5% | +13,4% | -1,1% |  |
| Clérigo | E (Maça) | Martelo Pesado | +17,2% | +19,2% | +1,9% |  |
| Clérigo | E (Maça) | Martelo Piedoso | +1,0% | +2,9% | +0,4% |  |
| Clérigo | E (Maça) | Martelo Veloz | +7,3% | +25,1% | -2,6% | grande |
| Mago | Q | Chama Econômica | +9,0% | +4,5% | +2,6% |  |
| Mago | Q | Bola Pesada | +4,3% | +4,2% | +1,9% |  |
| Mago | Q | Bola Veloz | +19,2% | +25,8% | +5,8% | grande |
| Mago | W | Relâmpago Longo | +17,7% | +17,2% | +2,7% |  |
| Mago | W | Raio Concentrado | +10,5% | +6,7% | +3,4% |  |
| Mago | W | Raio Veloz | +19,0% | +1,8% | -0,2% |  |
| Mago | E (Cajado Arcano) | Fogo Econômico | +2,0% | +0,3% | +0,8% |  |
| Mago | E (Cajado Arcano) | Chuva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Cajado Arcano) | Chuva Ardente | +17,5% | +19,3% | +1,8% |  |
| Mago | E (Orbe Instável) | Meteoro Pesado | +21,3% | +10,2% | +2,5% |  |
| Mago | E (Orbe Instável) | Meteoro Gélido | +25,6% | +14,7% | +2,7% | grande |
| Mago | E (Orbe Instável) | Meteoro Veloz | +33,9% | +0,0% | +3,9% | grande |
| Mago | E (Varinha) | Cadeia Longa | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Varinha) | Cadeia Forte | +14,0% | +11,2% | +2,3% |  |
| Mago | E (Varinha) | Cadeia Veloz | +15,3% | +10,7% | -1,0% |  |

**Ruído da simulação.** Reexecutando as 26 builds neutras com outro conjunto de 24 sementes, o índice total muda |Δ| = 1,1% (mediana), 4,0% (percentil 90) e 4,8% (máximo). Diferenças de variação menores que isso são acaso; no valor de uma única skill o ruído é maior (poucas conjurações por luta).

## 11. Sensibilidade da vitória em PvP 1x1 à premissa de acerto

Vitória das builds de PvP solo quando as probabilidades de acerto em jogador são multiplicadas por 0,8 e por 1,2 (o resultado do relatório usa 1,0). Builds cuja posição relativa muda muito dependem da premissa; leia os veredictos com cautela.

| Build | acerto ×0,8 | acerto ×1,0 | acerto ×1,2 |
|---|---:|---:|---:|
| Guerreiro PvE solo | 75% | 70% | 67% |
| Guerreiro PvE grupo | 77% | 78% | 79% |
| Guerreiro PvP solo | 81% | 83% | 83% |
| Guerreiro PvP 5x5 | 18% | 21% | 26% |
| Arqueiro PvE solo | 80% | 82% | 75% |
| Arqueiro PvE grupo | 26% | 25% | 19% |
| Arqueiro PvP solo | 16% | 23% | 28% |
| Arqueiro PvP 5x5 | 25% | 22% | 29% |
| Clérigo PvE solo | 96% | 96% | 94% |
| Clérigo PvE grupo (Q Focada) | 60% | 48% | 38% |
| Clérigo PvE grupo (Q Área) | 55% | 46% | 36% |
| Clérigo PvP solo | 53% | 48% | 44% |
| Clérigo PvP 5x5 (Q Área) | 69% | 61% | 61% |
| Clérigo PvP 5x5 (Q Focada) | 76% | 68% | 58% |
| Mago PvE solo | 48% | 39% | 43% |
| Mago PvE grupo | 2% | 1% | 2% |
| Mago PvP solo | 44% | 43% | 47% |
| Mago PvP 5x5 | 7% | 3% | 4% |

## 12. Achados

> Seções 12 a 14: texto escrito sobre o relatório ANTERIOR aos ajustes (os números citados são os antigos); o resultado dos ajustes está na seção 15.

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

## 14. Recomendações de ajuste numérico (aplicadas; ver seção 15)

1. **Arqueiro em PvP 1x1** (a classe mais fraca nos duelos): subir o dano sustentado em duelo em ~25–30% (de ~26 para ~33 de DPS, paridade com o Mago de PvP solo). Opções de menor risco: **Flecha básica +8%**, **Perfurar 15 → 17 de dano** ou **Virote Explosivo 48 → 54**; evitar mexer na Cilada (já sobe o controle). Reavaliar depois com o 5x5, onde o Arqueiro de Arco Longo está em paridade.
2. **Clérigo em 1x1**: a Cura em Área recupera mais que um adversário causa. Em vez de reduzir a cura (ela é o papel do Clérigo no 5x5), **reduzir a cura sobre o próprio conjurador em duelo** (por exemplo 70% quando só há um inimigo no raio e nenhum aliado ferido) ou **subir o custo de 26 para 30**; ou aceitar o Clérigo como duelista de resistência e rebaixar a vantagem do Cetro (dano +20%).
3. **Recurso em lutas longas**: aumentar a regeneração base em ~20–30% (Fúria 5 → 6,5; Foco 6 → 7,5; Mana 6/7 → 7,5/8,5) **ou** reduzir ~10% o custo das skills de uso contínuo (W e Q). O alvo é cair de ~50–85% para ~25–40% de tempo sem recurso no chefe. Se preferir não mexer na base, a Prece de Mana (+recuperação) pode ganhar +25%.
4. **Flecha Gelada**: reduzir a lentidão para 15–20% ou a duração para 2 s, e manter a regra de maior valor sem soma; confirmar em combate real antes (ver 12.3).
5. **Variações de recarga de Q/W** (Investida Veloz, Compressor Rápido, Bola Veloz): trocar o ganho para −1,5 s / −3 s / −1 s (≈ 20–25% do valor atual) para ficarem no mesmo patamar das variações de dano.
6. **Variações de raio/duração/limite**: sem efeito medível aqui; antes de ajustar, medir em 5x5 real (contagem de alvos atingidos por conjuração).
7. **Mago PvE solo (Varinha) no chefe**: ~1,56x da mediana da classe; se confirmado em jogo, a saída mais simples é reduzir o bônus de custo da Varinha (−15% → −10%) em vez de mexer em dano.

## 15. Antes e depois dos ajustes de balanceamento

Ajustes aplicados a partir das recomendações da seção 14. As seções 12 a 14 são o texto escrito ANTES dos ajustes (com os números antigos); o "antes" abaixo vem do relatório anterior (commit 2448595). Mesmas 24 sementes e mesmo modelo; a coluna "depois" é a leitura do relatório gerado com os valores abaixo.

**O que mudou**

| Item | Mudança |
|---|---|
| Clérigo (duelo) | Debuff de cura: a cura sobre o PRÓPRIO conjurador (Cura em Área, Luz Divina, Cura Focada em si) vale **×0,40** quando ele está sozinho (nenhum aliado no raio) contra 1 ou 2 jogadores hostis; no servidor (`ZoneRoom.multCuraPropria`) e no simulador, pela mesma função (`multCuraPropria` em `efeitos.ts`). Cura em aliados, PvE e grupos não mudam. Custo da Cura em Área 26 → 30. O ×0,70 sugerido na recomendação 2 não bastou: com a regeneração maior o Clérigo de PvP solo foi a 76%; ×0,60 deu 63%; ×0,50 com custo 30 deu ~55% (antes do auto-ataque que não erra, #337); depois do #337 o ×0,50 voltou a 67% e o ×0,40 deu ~48% |
| Regeneração base | Fúria 5 → 6,5; Foco 6 → 7,5; Mana do Clérigo 6 → 7,5; Mana do Mago 7 → 9 (+29%); Prece de Mana 40 → 50 (+25%) |
| Custo de Q/W de uso contínuo (−10% aprox.) | Investida 25→22, Correntes 30→27, Perfurar 20→18, Cilada 25→22, Compressor de Ar 30→27, Cura Focada 30→27, Bola de Fogo 30→27, Relâmpago 28→25 |
| Arqueiro | Perfurar 15 → 17; Virote Explosivo 48 → 54; Flecha básica 9 → 10. Cilada intocada |
| Flecha Gelada | lentidão 25% por 3 s → 20% por 2 s |
| Variações de recarga (Q/W) | Investida Veloz −2 → −1,5 s; Compressor Rápido −4 → −3 s; Bola Veloz −1,5 → −1 s; Raio Veloz −2 → −1,5 s; Flecha Veloz −1,5 → −1 s (cada ganho cai 25–33%) |
| Varinha | bônus de custo do kit −15% → −10% |
| Variações do Q do Clérigo | os textos de Cura Abençoada, Serena e Ampla avisam "Não vale para a Cura Focada" |
| `m_chu_persistente` | id mantido (renomear exigiria migrar escolhas salvas); o texto e o comentário esclarecem que é o "Fogo Econômico" (−8 de custo) |

**Vitória em PvP 1x1**

| Build | Antes | Depois |
|---|---:|---:|
| Guerreiro PvE solo | 82% | 70% |
| Guerreiro PvE grupo | 69% | 78% |
| Guerreiro PvP solo | 78% | 83% |
| Guerreiro PvP 5x5 | 33% | 21% |
| Arqueiro PvE solo | 66% | 82% |
| Arqueiro PvE grupo | 13% | 25% |
| Arqueiro PvP solo | 17% | 23% |
| Arqueiro PvP 5x5 | 15% | 22% |
| Clérigo PvE solo | 100% | 96% |
| Clérigo PvE grupo (Q Focada) | 36% | 48% |
| Clérigo PvE grupo (Q Área) | 59% | 46% |
| Clérigo PvP solo | 64% | 48% |
| Clérigo PvP 5x5 (Q Área) | 84% | 61% |
| Clérigo PvP 5x5 (Q Focada) | 64% | 68% |
| Mago PvE solo | 65% | 39% |
| Mago PvE grupo | 6% | 1% |
| Mago PvP solo | 39% | 43% |
| Mago PvP 5x5 | 7% | 3% |

**% sem recurso no chefe**

| Build | Antes | Depois |
|---|---:|---:|
| Guerreiro PvE solo | 64% | 39% |
| Guerreiro PvE grupo | 74% | 66% |
| Guerreiro PvP solo | 76% | 65% |
| Guerreiro PvP 5x5 | 81% | 65% |
| Arqueiro PvE solo | 66% | 37% |
| Arqueiro PvE grupo | 72% | 36% |
| Arqueiro PvP solo | 49% | 3% |
| Arqueiro PvP 5x5 | 64% | 34% |
| Clérigo PvE solo | 44% | 37% |
| Clérigo PvE grupo (Q Focada) | 56% | 54% |
| Clérigo PvE grupo (Q Área) | 47% | 49% |
| Clérigo PvP solo | 42% | 39% |
| Clérigo PvP 5x5 (Q Área) | 46% | 42% |
| Clérigo PvP 5x5 (Q Focada) | 55% | 50% |
| Mago PvE solo | 56% | 43% |
| Mago PvE grupo | 83% | 76% |
| Mago PvP solo | 81% | 77% |
| Mago PvP 5x5 | 86% | 76% |

**Vitória 1x1 das armas neutras (seção 9)**

| Arma | Antes | Depois |
|---|---:|---:|
| Montante | 70% | 49% |
| Espada Larga | 82% | 70% |
| Lâmina Rúnica | 65% | 32% |
| Espada de Uma Mão | 85% | 68% |
| Arco Longo | 27% | 26% |
| Arco Curto | 54% | 67% |
| Besta | 30% | 32% |
| Cajado Sagrado | 96% | 91% |
| Cetro | 96% | 77% |
| Maça | 85% | 75% |
| Orbe Instável | 20% | 3% |
| Cajado Arcano | 26% | 11% |
| Varinha | 42% | 17% |

**Leitura.** O Clérigo de PvP solo foi de 64% para ~48% de vitórias em 1x1 (depois do #337) e o Arqueiro de PvP solo de 17% para ~23% (as armas neutras do Arqueiro, de 27–54% para 43–69%). O tempo sem recurso no chefe caiu para ~40% no Guerreiro PvE solo e no Arqueiro PvE (e ~5% no Arqueiro de PvP solo), mas **continua alto no Mago (45–79%) e no Guerreiro de grupo/PvP (~65%)**: o gasto deles é dominado por E/R de 65–100 de recurso, que a regeneração e o corte de Q/W não resolvem; o custo das E/R é o próximo passo. As armas neutras do Clérigo seguem acima de 80% porque usam a Cura de Emergência (peça R comum, canalizada, não coberta pelo debuff) e, no Cajado, o kit de cura +25%. Os valores de 1x1 têm ruído de alguns pontos (ver seção 10).

**Outliers depois:** a seção 8 regenerada mostra o estado final (nenhuma build fora de 0,6x–1,5x, inclusive o Mago PvE solo no chefe). A Flecha Gelada passou de +136% / +149% para ~+72% / ~+99% no valor da skill.

## 16. Como reproduzir

```powershell
npx.cmd tsx scripts/simular-builds-v2.ts --escrever
npm.cmd run test:simulacao-builds:unit -w @frixep/server
```

Os resultados são idênticos a cada execução (semente fixa por cenário e por índice de repetição). Alterar uma skill, variação ou slot em `packages/shared` muda as tabelas; regenere o relatório depois.
