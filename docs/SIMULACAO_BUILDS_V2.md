# Simulação de balanceamento das builds V2

> Gerado por `npx tsx scripts/simular-builds-v2.ts --escrever` (determinístico: 24 sementes fixas por cenário; mesmo código = mesmos números). Motor: [packages/shared/src/simulador_builds.ts](../packages/shared/src/simulador_builds.ts); builds: [simulador_builds_dados.ts](../packages/shared/src/simulador_builds_dados.ts); teste: `packages/server/test/simulacao-builds.unit.ts`. Os números são exploratórios: usam as builds e conjuntos da revisão atual; confirme decisões de balanceamento no combate real.

## 1. Método

- **Modelo real de slots.** Cada build é resolvida por `slotAction` (Q/W fixos, **E da arma equipada** via `ARMA_E`, **D/R/F** pelas opções da peça e do conjunto, **Q alternativo** do Clérigo por `qMode`, **variações** por `modificadoresDaEscolha`), com equipamento real: arma epic do tipo, peças do conjunto declarado na build (as neutras usam `s1`), mão secundária da build e `gearBonuses` + `effectiveAction` (kit da arma, recarga, custo). Nível 30. Se algum slot ficasse vazio, o simulador lançaria erro (nenhum ficou).
- **Regras de controle reais** de `efeitos.ts`: resistência progressiva por alvo em jogadores (100/50/25/0% em 12 s, contador de controle separado do de deslocamento), raiz máxima de 2 s em jogador (`rootPvpS` quando menor), tetos de lentidão (50%) e de quebra (20%), "maior valor sem soma" para guarda e bônus de grupo (`combinarMaior`), `BOSS_CC_RESIST` nos chefes e cópia do Duplo Arcano a `DUPLO_COPIA_PVP`. Cura Focada acumula como no servidor; Martelo Sagrado cura por % do dano efetivo com teto de alvos.
- **Abstração (limitações).** Sem posição: o acerto é uma probabilidade por tipo de habilidade (PvE: corpo a corpo 95%, projétil 85%, chuva 80%, armadilha 75%...; PvP: corpo a corpo 70%, projétil 60%, chuva 45%, armadilha 40%, cadeia 85%...), melhor contra alvo atordoado e levemente melhor contra raiz/lentidão. Mobilidade pura (Piscar, corridas, Rastro, Passo Sagrado, Pés Alados) e o Rolamento/Passo (fora a janela de invulnerabilidade) **não são medidos**. IA gananciosa por prioridade de slot (R, D, F, E, W, Q, básico), intervalo de 0,6 s entre habilidades, passo de 0,1 s, foco de dano no inimigo de menor vida, auras e curas atingem os 3 aliados mais feridos.
- **Cenários.** *PvE solo*: herói contra 2 esqueletos nível 30 sempre repostos, 120 s; se morre, volta com tudo (conta como morte) para o DPS sustentado não ser truncado. *Chefe*: Soberano das Catacumbas (vida 120-base do jogo, dano de grupo ×1, fúria por tempo e pancada de área) com um tanque de referência e, se o herói não é Clérigo, um curandeiro de referência de 45 vida/s; 300 s. *PvP 1x1*: o herói enfrenta a build de PvP solo das 4 classes (inclui o espelho), 120 s. *PvP 5x5*: Guerreiro + Clérigo + 2 Arqueiros + Mago contra a mesma composição; o herói substitui o membro da sua classe (os outros usam as builds de PvP 5x5 recomendadas), 150 s.
- **Métricas.** DPS sustentado = dano causado / tempo vivo. Cura efetiva = vida realmente recuperada (descontando excesso) / tempo vivo (inclui cura em aliados). Tempo sob controle = segundos de atordoamento/raiz/puxão **realmente aplicados** (já com a resistência progressiva e a redução de chefe) por segundo vivo; lentidão é medida à parte. Acerto = habilidades de dano que acertaram ao menos um alvo / usadas (exclui o básico). Custo = recurso gasto por segundo; "sem recurso" = % do tempo em que uma habilidade pronta não saiu por falta de recurso. **Índice de contribuição** = DPS + cura efetiva/s + (controle + 0,5·lentidão) × (vida de um alvo de referência / 10): usado só para comparar builds da MESMA classe.

## 2. Builds simuladas (revisão por equipamento)

| Build | Foco | Arma (E) | Mão sec. | Q | W | E | D | R | F |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | PvE solo | Espada Larga | — | Investida | Correntes | Redemoinho de Lâminas | Sede de Combate | Corte Voraz | Caçada Sangrenta |
| Guerreiro PvE grupo | PvE grupo / chefe | Espada de Uma Mão | escudo_guerra | Investida | Correntes | Golpe Cruzado | Chamado do Vigia | Ponto de Reunião | Salto Sísmico |
| Guerreiro PvP solo | PvP 1x1 | Espada de Uma Mão | adaga_sombria | Investida | Correntes | Golpe Cruzado | Foco de Batalha | Fúria Sanguinária | Caçada Sangrenta |
| Guerreiro PvP 5x5 | PvP 5x5 | Montante | — | Investida | Correntes | Queda do Colosso | Brado de Guerra | Ponto de Reunião | Retirada Tática |
| Arqueiro PvE solo | PvE solo | Arco Curto | aljava | Perfurar | Cilada | Chuva | Respiração Precisa | Cura de Emergência | Avanço do Atirador |
| Arqueiro PvE grupo | PvE grupo / chefe | Arco Longo | — | Perfurar | Cilada | Salva Final | Respiração Precisa | Tiro Certeiro | Avanço do Atirador |
| Arqueiro PvP solo | PvP 1x1 | Besta | aljava | Perfurar | Cilada | Virote Explosivo | Olho da Sombra | Cobertura de Folhas | Armadilha Veloz |
| Arqueiro PvP 5x5 | PvP 5x5 | Arco Longo | — | Perfurar | Cilada | Salva Final | Disparo de Aviso | Rajada Rápida | Rolamento Longo |
| Clérigo PvE solo | PvE solo | Cetro | relicario | Cura em Área | Compressor de Ar | Julgamento | Prece de Mana | Prece Rápida | Ímpeto Penitente |
| Clérigo PvE grupo (Q Focada) | PvE grupo / chefe | Cajado Sagrado | — | Cura Focada | Compressor de Ar | Luz Divina | Elo de Fé | Escudo da Fé | Passo Peregrino |
| Clérigo PvE grupo (Q Área) | alternativa de Q | Cajado Sagrado | — | Cura em Área | Compressor de Ar | Luz Divina | Elo de Fé | Escudo da Fé | Passo Peregrino |
| Clérigo PvP solo | PvP 1x1 | Cetro | escudo_sagrado | Cura em Área | Compressor de Ar | Julgamento | Prece de Mana | Purificar | Âncora Santa |
| Clérigo PvP 5x5 (Q Área) | PvP 5x5 | Cajado Sagrado | — | Cura em Área | Compressor de Ar | Luz Divina | Aura de Coragem | Luz Serena | Pés Alados |
| Clérigo PvP 5x5 (Q Focada) | alternativa de Q | Cajado Sagrado | — | Cura Focada | Compressor de Ar | Luz Divina | Aura de Coragem | Luz Serena | Pés Alados |
| Mago PvE solo | PvE solo | Varinha | tomo_arcano | Bola de Fogo | Relâmpago | Raio em Cadeia | Concentração | Duplo Arcano | Passo de Brasas |
| Mago PvE grupo | PvE grupo / chefe | Cajado Arcano | — | Bola de Fogo | Relâmpago | Chuva de Fogo | Círculo de Mana | Mente Clara | Passo de Fluxo |
| Mago PvP solo | PvP 1x1 | Varinha | orbe_flutuante | Bola de Fogo | Relâmpago | Raio em Cadeia | Vento Glacial | Escudo de Gelo | Piscar |
| Mago PvP 5x5 | PvP 5x5 | Orbe Instável | — | Bola de Fogo | Relâmpago | Meteoro | Vento Glacial | Nova Arcana | Rastro Gélido |

## 3. PvE solo

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 250 | 2,7 | 1,07 | 0,85 | 99% | 15,8 | 1% | 25,3 | 2,8 | 76 |
| Guerreiro PvE grupo | 234 | 0,0 | 1,14 | 1,04 | 98% | 14,6 | 0% | 23,7 | 2,7 | 80 |
| Guerreiro PvP solo | 345 | 0,0 | 1,09 | 0,62 | 98% | 16,4 | 0% | 35,1 | 3,5 | 53 |
| Guerreiro PvP 5x5 | 183 | 0,0 | 1,15 | 0,58 | 99% | 13,2 | 0% | 18,4 | 3,0 | 104 |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 166 | 9,5 | 0,00 | 1,16 | 97% | 12,7 | 13% | 16,9 | 0,8 | 66 |
| Arqueiro PvE grupo | 143 | 0,0 | 0,00 | 0,94 | 96% | 13,7 | 0% | 14,5 | 1,9 | 79 |
| Arqueiro PvP solo | 153 | 0,0 | 0,00 | 1,45 | 98% | 12,8 | 0% | 15,4 | 1,7 | 71 |
| Arqueiro PvP 5x5 | 151 | 0,0 | 0,13 | 0,85 | 98% | 14,1 | 9% | 15,3 | 1,8 | 71 |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 88 | 23,9 | 0,22 | 0,00 | 97% | 16,6 | 27% | 8,8 | 1,0 | 232 |
| Clérigo PvE grupo (Q Focada) | 47 | 21,3 | 0,21 | 0,00 | 98% | 13,4 | 28% | 4,6 | 1,0 | 407 |
| Clérigo PvE grupo (Q Área) | 52 | 20,0 | 0,24 | 0,00 | 99% | 14,2 | 24% | 5,0 | 0,9 | 359 |
| Clérigo PvP solo | 79 | 18,4 | 0,24 | 0,00 | 97% | 16,8 | 22% | 7,8 | 1,0 | 233 |
| Clérigo PvP 5x5 (Q Área) | 51 | 22,0 | 0,25 | 0,00 | 99% | 12,9 | 23% | 5,0 | 0,9 | 387 |
| Clérigo PvP 5x5 (Q Focada) | 46 | 25,1 | 0,21 | 0,00 | 99% | 12,1 | 23% | 4,4 | 1,0 | 470 |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 155 | 0,0 | 0,23 | 1,18 | 99% | 22,7 | 6% | 15,7 | 1,8 | 70 |
| Mago PvE grupo | 131 | 0,0 | 0,22 | 0,96 | 98% | 22,3 | 7% | 13,1 | 1,9 | 88 |
| Mago PvP solo | 116 | 0,0 | 0,16 | 1,28 | 99% | 16,6 | 35% | 11,7 | 1,2 | 68 |
| Mago PvP 5x5 | 133 | 0,0 | 0,39 | 1,06 | 99% | 19,9 | 20% | 13,4 | 1,9 | 87 |

## 4. Chefe

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 118 | 1,9 | 0,13 | 0,10 | 90% | 10,4 | 53% | 100% |
| Guerreiro PvE grupo | 110 | 0,0 | 0,14 | 0,11 | 87% | 9,4 | 57% | 100% |
| Guerreiro PvP solo | 149 | 0,0 | 0,08 | 0,04 | 89% | 9,2 | 57% | 100% |
| Guerreiro PvP 5x5 | 88 | 0,0 | 0,16 | 0,08 | 86% | 8,7 | 9% | 100% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 167 | 0,0 | 0,00 | 0,25 | 86% | 12,4 | 1% | 100% |
| Arqueiro PvE grupo | 123 | 0,0 | 0,00 | 0,17 | 87% | 11,3 | 14% | 100% |
| Arqueiro PvP solo | 117 | 0,0 | 0,00 | 0,23 | 86% | 9,6 | 24% | 100% |
| Arqueiro PvP 5x5 | 113 | 0,0 | 0,02 | 0,12 | 84% | 9,5 | 43% | 100% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 70 | 23,5 | 0,03 | 0,00 | 83% | 14,4 | 48% | 0% |
| Clérigo PvE grupo (Q Focada) | 49 | 15,9 | 0,04 | 0,00 | 89% | 12,9 | 51% | 0% |
| Clérigo PvE grupo (Q Área) | 48 | 19,1 | 0,04 | 0,00 | 83% | 12,7 | 42% | 0% |
| Clérigo PvP solo | 66 | 19,5 | 0,05 | 0,00 | 81% | 14,6 | 39% | 0% |
| Clérigo PvP 5x5 (Q Área) | 42 | 22,8 | 0,04 | 0,00 | 91% | 10,7 | 46% | 0% |
| Clérigo PvP 5x5 (Q Focada) | 51 | 17,7 | 0,05 | 0,00 | 87% | 12,2 | 51% | 0% |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 85 | 0,0 | 0,03 | 0,08 | 86% | 14,2 | 62% | 100% |
| Mago PvE grupo | 70 | 0,0 | 0,02 | 0,09 | 81% | 13,6 | 52% | 100% |
| Mago PvP solo | 76 | 0,0 | 0,02 | 0,10 | 88% | 11,1 | 69% | 100% |
| Mago PvP 5x5 | 63 | 0,0 | 0,04 | 0,09 | 90% | 10,7 | 78% | 100% |

## 5. PvP 1x1

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 47,7 | 1,7 | 0,18 | 0,13 | 61% | 68% | 21,4 | 0% | 30% |
| Guerreiro PvE grupo | 46,0 | 0,0 | 0,20 | 0,11 | 59% | 66% | 18,6 | 0% | 42% |
| Guerreiro PvP solo | 91,3 | 0,0 | 0,23 | 0,12 | 67% | 63% | 30,1 | 0% | 74% |
| Guerreiro PvP 5x5 | 35,2 | 0,0 | 0,24 | 0,12 | 63% | 64% | 18,7 | 0% | 11% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 40,8 | 20,7 | 0,00 | 0,11 | 100% | 59% | 17,7 | 0% | 71% |
| Arqueiro PvE grupo | 46,5 | 0,0 | 0,00 | 0,13 | 100% | 58% | 24,4 | 0% | 18% |
| Arqueiro PvP solo | 42,8 | 0,0 | 0,00 | 0,12 | 100% | 56% | 20,8 | 0% | 23% |
| Arqueiro PvP 5x5 | 49,5 | 0,0 | 0,04 | 0,11 | 100% | 57% | 24,6 | 0% | 18% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 28,3 | 22,9 | 0,08 | 0,08 | 83% | 49% | 22,5 | 13% | 82% |
| Clérigo PvE grupo (Q Focada) | 18,5 | 19,1 | 0,05 | 0,06 | 88% | 46% | 16,7 | 33% | 39% |
| Clérigo PvE grupo (Q Área) | 19,2 | 15,5 | 0,07 | 0,06 | 88% | 48% | 18,0 | 21% | 27% |
| Clérigo PvP solo | 26,1 | 10,3 | 0,09 | 0,04 | 86% | 52% | 21,2 | 4% | 44% |
| Clérigo PvP 5x5 (Q Área) | 19,7 | 21,0 | 0,09 | 0,06 | 85% | 62% | 17,0 | 20% | 42% |
| Clérigo PvP 5x5 (Q Focada) | 19,1 | 23,3 | 0,08 | 0,06 | 87% | 61% | 15,9 | 33% | 44% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 49,4 | 0,0 | 0,07 | 0,15 | 80% | 64% | 31,6 | 0% | 14% |
| Mago PvE grupo | 32,5 | 0,0 | 0,06 | 0,17 | 92% | 47% | 30,8 | 0% | 2% |
| Mago PvP solo | 42,7 | 0,0 | 0,06 | 0,10 | 77% | 65% | 25,3 | 1% | 67% |
| Mago PvP 5x5 | 40,9 | 0,0 | 0,19 | 0,14 | 87% | 65% | 34,7 | 0% | 1% |

## 6. PvP 5x5

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 146,8 | 4,0 | 0,20 | 0,52 | 23% | 94% | 24,3 | 0% | 29% | 58% |
| Guerreiro PvE grupo | 124,1 | 0,0 | 0,32 | 0,47 | 33% | 94% | 24,3 | 0% | 29% | 42% |
| Guerreiro PvP solo | 145,0 | 0,0 | 0,03 | 1,03 | 12% | 48% | 25,6 | 0% | 46% | 50% |
| Guerreiro PvP 5x5 | 137,4 | 0,0 | 0,77 | 0,44 | 32% | 91% | 31,1 | 0% | 50% | 54% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 98,6 | 7,5 | 0,00 | 0,48 | 100% | 92% | 22,2 | 0% | 63% | 63% |
| Arqueiro PvE grupo | 117,9 | 0,0 | 0,00 | 0,58 | 100% | 83% | 38,7 | 0% | 38% | 58% |
| Arqueiro PvP solo | 99,3 | 0,0 | 0,00 | 0,84 | 100% | 78% | 30,5 | 0% | 17% | 33% |
| Arqueiro PvP 5x5 | 124,5 | 0,0 | 0,32 | 0,61 | 60% | 88% | 35,5 | 0% | 46% | 54% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 73,6 | 92,4 | 0,10 | 0,84 | 22% | 67% | 34,3 | 0% | 38% | 38% |
| Clérigo PvE grupo (Q Focada) | 34,1 | 105,0 | 0,95 | 0,37 | 88% | 92% | 37,1 | 0% | 50% | 54% |
| Clérigo PvE grupo (Q Área) | 34,4 | 112,6 | 0,96 | 0,38 | 86% | 92% | 37,4 | 0% | 54% | 58% |
| Clérigo PvP solo | 79,3 | 99,6 | 0,68 | 0,46 | 47% | 95% | 35,8 | 1% | 63% | 63% |
| Clérigo PvP 5x5 (Q Área) | 31,2 | 166,7 | 0,49 | 0,54 | 41% | 75% | 35,4 | 0% | 46% | 54% |
| Clérigo PvP 5x5 (Q Focada) | 31,5 | 168,0 | 0,50 | 0,56 | 41% | 75% | 37,3 | 0% | 46% | 54% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 76,5 | 0,0 | 0,07 | 0,93 | 21% | 64% | 35,1 | 0% | 25% | 38% |
| Mago PvE grupo | 97,5 | 0,0 | 0,10 | 0,93 | 23% | 71% | 38,3 | 0% | 25% | 38% |
| Mago PvP solo | 106,1 | 0,0 | 0,11 | 0,64 | 25% | 96% | 32,1 | 0% | 46% | 50% |
| Mago PvP 5x5 | 206,0 | 0,0 | 0,96 | 0,84 | 43% | 95% | 49,3 | 0% | 42% | 54% |

## 7. Tempo para matar alvos de referência (s, sem retaliação)

Mob = 1 esqueleto nível 30; matilha = 4 esqueletos; chefe = Soberano das Catacumbas (teto 600 s); PvP = um guerreiro de PvP 5x5 parado (sem esquiva, com redução de dano da armadura; teto 120 s).

**Guerreiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Guerreiro PvE solo | 2,4 | 5,6 | 89 | 10,7 |
| Guerreiro PvE grupo | 2,5 | 8,1 | 95 | 10,6 |
| Guerreiro PvP solo | 1,9 | 3,8 | 69 | 4,0 |
| Guerreiro PvP 5x5 | 4,3 | 9,0 | 122 | 14,4 |

**Arqueiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Arqueiro PvE solo | 3,5 | 10,6 | 63 | 9,7 |
| Arqueiro PvE grupo | 3,4 | 12,4 | 86 | 12,3 |
| Arqueiro PvP solo | 2,5 | 7,7 | 86 | 10,6 |
| Arqueiro PvP 5x5 | 2,3 | 9,8 | 92 | 8,9 |

**Clérigo**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Clérigo PvE solo | 5,1 | 18,9 | 138 | 15,8 |
| Clérigo PvE grupo (Q Focada) | 10,3 | 38,8 | 196 | 25,0 |
| Clérigo PvE grupo (Q Área) | 10,3 | 38,8 | 196 | 25,0 |
| Clérigo PvP solo | 7,8 | 22,5 | 145 | 18,2 |
| Clérigo PvP 5x5 (Q Área) | 10,2 | 37,9 | 200 | 24,8 |
| Clérigo PvP 5x5 (Q Focada) | 10,2 | 37,9 | 200 | 24,8 |

**Mago**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Mago PvE solo | 2,1 | 9,6 | 126 | 11,1 |
| Mago PvE grupo | 4,8 | 11,6 | 146 | 14,9 |
| Mago PvP solo | 2,5 | 10,3 | 138 | 10,6 |
| Mago PvP 5x5 | 2,0 | 4,2 | 167 | 13,6 |

## 8. Outliers (índice de contribuição vs. mediana da classe)

Razão = índice da build / mediana do índice das builds da MESMA classe no mesmo cenário. Limiares: **forte demais > 1,5x**, **fraca demais < 0,6x**. Duas populações: as builds recomendadas (algumas foram desenhadas para outro cenário; ficar abaixo no cenário alheio é esperado) e as armas neutras (mesmas peças D/R/F, sem mão secundária: isola a E e o kit da arma).

**Builds recomendadas**

| Classe | Build | PvE solo | Chefe | PvP 1x1 | PvP 5x5 |
|---|---:|---:|---:|---:|---:|
| Guerreiro | Guerreiro PvE solo | 1,01 | 1,03 | 1,02 | 1,08 |
| Guerreiro | Guerreiro PvE grupo | 0,99 | 0,97 | 0,98 | 0,95 |
| Guerreiro | Guerreiro PvP solo | 1,27 | 1,24 | 1,60 ⚠ forte | 0,75 |
| Guerreiro | Guerreiro PvP 5x5 | 0,80 | 0,79 | 0,80 | 1,05 |
| Arqueiro | Arqueiro PvE solo | 1,11 | 1,39 | 1,26 | 1,15 |
| Arqueiro | Arqueiro PvE grupo | 0,90 | 1,01 | 0,96 | 0,96 |
| Arqueiro | Arqueiro PvP solo | 1,03 | 0,99 | 0,97 | 1,03 |
| Arqueiro | Arqueiro PvP 5x5 | 0,97 | 0,94 | 1,03 | 0,97 |
| Clérigo | Clérigo PvE solo | 1,44 | 1,35 | 1,27 | 0,81 |
| Clérigo | Clérigo PvE grupo (Q Focada) | 0,94 | 0,95 | 0,93 | 0,92 |
| Clérigo | Clérigo PvE grupo (Q Área) | 0,99 | 0,99 | 0,88 | 0,96 |
| Clérigo | Clérigo PvP solo | 1,29 | 1,25 | 0,95 | 1,04 |
| Clérigo | Clérigo PvP 5x5 (Q Área) | 1,01 | 0,95 | 1,05 | 1,07 |
| Clérigo | Clérigo PvP 5x5 (Q Focada) | 0,96 | 1,01 | 1,07 | 1,09 |
| Mago | Mago PvE solo | 1,13 | 1,16 | 0,97 | 0,64 |
| Mago | Mago PvE grupo | 0,96 | 0,96 | 0,67 | 0,77 |
| Mago | Mago PvP solo | 0,91 | 1,04 | 1,03 | 1,23 |
| Mago | Mago PvP 5x5 | 1,04 | 0,88 | 1,03 | 1,98 ⚠ forte |

**Armas neutras (E + kit)**

| Classe | Build | PvE solo | Chefe | PvP 1x1 |
|---|---:|---:|---:|---:|
| Guerreiro | Montante (neutra) | 0,90 | 0,90 | 0,96 |
| Guerreiro | Espada Larga (neutra) | 1,14 | 1,10 | 1,10 |
| Guerreiro | Lâmina Rúnica (neutra) | 0,91 | 0,94 | 0,88 |
| Guerreiro | Espada de Uma Mão (neutra) | 1,09 | 1,06 | 1,04 |
| Arqueiro | Arco Longo (neutra) | 0,97 | 1,00 | 0,98 |
| Arqueiro | Arco Curto (neutra) | 1,21 | 1,31 | 1,11 |
| Arqueiro | Besta (neutra) | 1,00 | 1,00 | 1,00 |
| Clérigo | Cajado Sagrado (neutra) | 0,88 | 0,94 | 1,02 |
| Clérigo | Cetro (neutra) | 1,09 | 1,09 | 1,00 |
| Clérigo | Maça (neutra) | 1,00 | 1,00 | 0,98 |
| Mago | Orbe Instável (neutra) | 0,97 | 0,92 | 0,97 |
| Mago | Cajado Arcano (neutra) | 1,00 | 1,00 | 1,00 |
| Mago | Varinha (neutra) | 1,06 | 1,03 | 1,12 |

**Resumo dos outliers (>1,5x ou <0,6x)**

| População | Classe | Build | Cenário | Razão | Veredito |
|---|---:|---:|---:|---:|---:|
| recomendada | Guerreiro | Guerreiro PvP solo | PvP 1x1 | 1,60 | forte demais |
| recomendada | Mago | Mago PvP 5x5 | PvP 5x5 | 1,98 | forte demais |

## 9. Armas e E (builds neutras)

**Guerreiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Montante | Queda do Colosso | 182 | 10,5 | 99 | 0,17 | 46% |
| Espada Larga | Redemoinho de Lâminas | 237 | 10,4 | 123 | 0,18 | 61% |
| Lâmina Rúnica | Sentença Rúnica | 181 | 10,9 | 102 | 0,15 | 29% |
| Espada de Uma Mão | Golpe Cruzado | 231 | 10,5 | 121 | 0,16 | 57% |

**Arqueiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Arco Longo | Salva Final | 115 | 7,1 | 108 | 0,00 | 20% |
| Arco Curto | Chuva | 149 | 6,6 | 143 | 0,00 | 53% |
| Besta | Virote Explosivo | 122 | 6,1 | 108 | 0,00 | 17% |

**Clérigo**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Cajado Sagrado | Luz Divina | 51 | 27,3 | 46 | 0,07 | 80% |
| Cetro | Julgamento | 78 | 21,0 | 64 | 0,08 | 72% |
| Maça | Martelo Sagrado | 67 | 23,5 | 56 | 0,08 | 70% |

**Mago**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Orbe Instável | Meteoro | 107 | 6,8 | 72 | 0,09 | 2% |
| Cajado Arcano | Chuva de Fogo | 114 | 7,4 | 79 | 0,05 | 5% |
| Varinha | Raio em Cadeia | 117 | 8,0 | 82 | 0,06 | 9% |

## 10. Variações (Q, W e E por arma) contra a base

Cada variação é comparada com a mesma build sem ela (peças neutras; a E usa a arma que tem a skill da variação). «Valor da skill» = dano + cura efetiva + controle (ponderado como o índice) causados SÓ por aquele slot, por segundo; é a medida certa para uma variação, porque o índice total dilui uma E de 20–40 s. Marcadas: **inerte** (|Δ| < 1% nos dois cenários) e **grande** (|Δ| > 25%, limite de projeto de `variacoes.ts`). «Inerte» em variações de área (raio) ou de duração costuma ser limitação do modelo (sem posição, o raio só muda a contagem de alvos em 5x5), não defeito da variação.

| Classe | Slot | Variação | Δ valor da skill PvE solo | Δ valor da skill PvP 1x1 | Δ índice total PvE solo | Marca |
|---|---:|---:|---:|---:|---:|---:|
| Guerreiro | Q | Investida Pesada | +6,4% | +3,9% | -0,3% |  |
| Guerreiro | Q | Investida Veloz | +3,3% | +21,9% | -0,3% |  |
| Guerreiro | Q | Investida Atordoante | +24,1% | +14,1% | +2,5% |  |
| Guerreiro | W | Correntes de Gelo | +13,5% | +28,6% | +2,6% | grande |
| Guerreiro | W | Correntes Pesadas | +2,5% | +2,0% | -0,3% |  |
| Guerreiro | W | Correntes Longas | +24,9% | +0,0% | +5,4% |  |
| Guerreiro | E (Montante) | Colosso Sísmico | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Montante) | Colosso Pesado | +15,1% | +14,6% | +1,0% |  |
| Guerreiro | E (Montante) | Colosso Ágil | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Cortante | +8,1% | +6,5% | -0,2% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Veloz | +17,5% | +11,4% | +0,1% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Pesada | +11,7% | +12,8% | -0,2% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Duradoura | +0,0% | -0,4% | +0,0% | inerte |
| Guerreiro | E (Lâmina Rúnica) | Sentença Veloz | +13,4% | +6,8% | +0,8% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Pesado | +22,3% | +15,3% | -0,1% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Veloz | +54,0% | +6,8% | -0,0% | grande |
| Arqueiro | Q | Flecha Gelada | +76,2% | +78,3% | +14,0% | grande |
| Arqueiro | Q | Flecha Pesada | +13,6% | +7,4% | +2,3% |  |
| Arqueiro | Q | Flecha Veloz | +40,1% | +13,1% | +5,1% | grande |
| Arqueiro | W | Cilada Explosiva | +5,1% | +1,9% | +0,8% |  |
| Arqueiro | W | Cilada Duradoura | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | W | Cilada Dupla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Densa | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Certeira | +8,5% | +11,3% | +0,9% |  |
| Arqueiro | E (Arco Curto) | Chuva Frenética | -5,2% | +1,3% | +0,8% |  |
| Arqueiro | E (Arco Longo) | Salva Pesada | +7,9% | +11,1% | +2,1% |  |
| Arqueiro | E (Arco Longo) | Salva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Longo) | Salva Rápida | +24,2% | +0,0% | +0,4% |  |
| Arqueiro | E (Besta) | Virote Pesado | -0,1% | +9,6% | +1,6% |  |
| Arqueiro | E (Besta) | Virote Estilhaçante | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Besta) | Virote Ágil | +5,1% | +0,0% | +0,5% |  |
| Clérigo | Q | Cura Abençoada | +6,6% | +14,5% | +0,0% |  |
| Clérigo | Q | Cura Abençoada (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Serena | -8,7% | +3,1% | -2,8% |  |
| Clérigo | Q | Cura Serena (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Firme | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Atordoante | +17,5% | +20,7% | +2,2% |  |
| Clérigo | W | Compressor Rápido | +23,5% | +20,6% | +6,3% |  |
| Clérigo | E (Cetro) | Julgamento Sagrado | +9,2% | +11,9% | +2,3% |  |
| Clérigo | E (Cetro) | Julgamento Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | E (Cetro) | Julgamento Veloz | +3,9% | +16,0% | -2,1% |  |
| Clérigo | E (Cajado Sagrado) | Luz Abundante | -0,9% | +6,9% | -0,2% |  |
| Clérigo | E (Cajado Sagrado) | Luz Protetora | +0,0% | -2,9% | -0,8% |  |
| Clérigo | E (Cajado Sagrado) | Luz Breve | +12,5% | +15,2% | -1,1% |  |
| Clérigo | E (Maça) | Martelo Pesado | +17,2% | +15,9% | +1,9% |  |
| Clérigo | E (Maça) | Martelo Piedoso | +1,0% | +1,4% | +0,4% |  |
| Clérigo | E (Maça) | Martelo Veloz | +7,3% | +10,5% | -2,6% |  |
| Mago | Q | Chama Econômica | +9,0% | +0,7% | +2,6% |  |
| Mago | Q | Bola Pesada | +4,3% | +4,1% | +1,9% |  |
| Mago | Q | Bola Veloz | +19,2% | +30,6% | +5,8% | grande |
| Mago | W | Relâmpago Longo | +17,7% | +21,1% | +2,7% |  |
| Mago | W | Raio Concentrado | +10,5% | +6,9% | +3,4% |  |
| Mago | W | Raio Veloz | +19,0% | +34,5% | -0,2% | grande |
| Mago | E (Cajado Arcano) | Fogo Econômico | +2,0% | -0,0% | +0,8% |  |
| Mago | E (Cajado Arcano) | Chuva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Cajado Arcano) | Chuva Ardente | +17,5% | +17,7% | +1,8% |  |
| Mago | E (Orbe Instável) | Meteoro Pesado | +21,3% | +9,9% | +2,5% |  |
| Mago | E (Orbe Instável) | Meteoro Gélido | +25,6% | +15,4% | +2,7% | grande |
| Mago | E (Orbe Instável) | Meteoro Veloz | +33,9% | +0,0% | +3,9% | grande |
| Mago | E (Varinha) | Cadeia Longa | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Varinha) | Cadeia Forte | +14,0% | +10,3% | +2,3% |  |
| Mago | E (Varinha) | Cadeia Veloz | +15,3% | +8,5% | -1,0% |  |

**Ruído da simulação.** Reexecutando as 26 builds neutras com outro conjunto de 24 sementes, o índice total muda |Δ| = 1,0% (mediana), 3,7% (percentil 90) e 5,0% (máximo). Diferenças de variação menores que isso são acaso; no valor de uma única skill o ruído é maior (poucas conjurações por luta).

## 11. Sensibilidade da vitória em PvP 1x1 à premissa de acerto

Vitória das builds de PvP solo quando as probabilidades de acerto em jogador são multiplicadas por 0,8 e por 1,2 (o resultado do relatório usa 1,0). Builds cuja posição relativa muda muito dependem da premissa; leia os veredictos com cautela.

| Build | acerto ×0,8 | acerto ×1,0 | acerto ×1,2 |
|---|---:|---:|---:|
| Guerreiro PvE solo | 38% | 30% | 34% |
| Guerreiro PvE grupo | 46% | 42% | 38% |
| Guerreiro PvP solo | 74% | 74% | 79% |
| Guerreiro PvP 5x5 | 8% | 11% | 5% |
| Arqueiro PvE solo | 69% | 71% | 71% |
| Arqueiro PvE grupo | 13% | 18% | 14% |
| Arqueiro PvP solo | 23% | 23% | 19% |
| Arqueiro PvP 5x5 | 23% | 18% | 18% |
| Clérigo PvE solo | 83% | 82% | 78% |
| Clérigo PvE grupo (Q Focada) | 56% | 39% | 32% |
| Clérigo PvE grupo (Q Área) | 40% | 27% | 26% |
| Clérigo PvP solo | 44% | 44% | 36% |
| Clérigo PvP 5x5 (Q Área) | 51% | 42% | 42% |
| Clérigo PvP 5x5 (Q Focada) | 51% | 44% | 41% |
| Mago PvE solo | 13% | 14% | 4% |
| Mago PvE grupo | 2% | 2% | 0% |
| Mago PvP solo | 70% | 67% | 68% |
| Mago PvP 5x5 | 0% | 1% | 1% |

## 12. Leitura da revisão atual

As primeiras duas escolhas de cada peça são familiares à classe; a terceira depende do conjunto equipado. As builds da seção 2 são pontos de partida para solo, chefes e grupos. A recuperação de recurso em área presume aliados dentro do círculo durante toda a duração, pois este simulador não possui posição; valide esse ganho em combate real antes de ajustar o efeito.

O Guerreiro mantém opções de dano, avanço e apoio de recurso, com a defesa concentrada no Bastião. O Clérigo ainda pode ficar limitado por Mana em lutas longas; compare o tempo sem recurso das tabelas com a telemetria de combate antes de mudar a regeneração base. As simulações de PvP servem para detectar tendências, não para afirmar equilíbrio final entre classes.
