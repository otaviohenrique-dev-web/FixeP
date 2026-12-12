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
| Guerreiro PvE solo | 229 | 10,4 | 1,08 | 0,87 | 99% | 13,6 | 7% | 23,1 | 2,1 | 87 |
| Guerreiro PvE grupo | 213 | 0,0 | 0,91 | 0,43 | 99% | 14,7 | 26% | 21,5 | 2,3 | 74 |
| Guerreiro PvP solo | 231 | 0,0 | 0,91 | 0,99 | 99% | 14,8 | 20% | 23,4 | 2,5 | 65 |
| Guerreiro PvP 5x5 | 185 | 0,0 | 1,03 | 1,07 | 99% | 15,1 | 4% | 18,7 | 2,5 | 86 |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 153 | 6,8 | 0,00 | 0,95 | 97% | 12,2 | 31% | 15,6 | 1,1 | 74 |
| Arqueiro PvE grupo | 143 | 0,0 | 0,00 | 0,95 | 97% | 13,6 | 0% | 14,4 | 1,9 | 78 |
| Arqueiro PvP solo | 136 | 0,0 | 0,12 | 0,82 | 95% | 11,5 | 0% | 13,7 | 1,7 | 81 |
| Arqueiro PvP 5x5 | 127 | 0,0 | 0,12 | 0,90 | 97% | 13,6 | 5% | 12,8 | 1,6 | 81 |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 78 | 22,7 | 0,27 | 0,00 | 97% | 15,2 | 21% | 7,7 | 0,8 | 250 |
| Clérigo PvE grupo (Q Focada) | 42 | 20,6 | 0,22 | 0,00 | 98% | 12,1 | 22% | 4,0 | 1,0 | 455 |
| Clérigo PvE grupo (Q Área) | 45 | 19,6 | 0,25 | 0,00 | 99% | 13,0 | 20% | 4,4 | 1,0 | 409 |
| Clérigo PvP solo | 72 | 18,4 | 0,24 | 0,00 | 98% | 16,8 | 21% | 7,1 | 1,0 | 263 |
| Clérigo PvP 5x5 (Q Área) | 48 | 23,7 | 0,25 | 0,00 | 99% | 12,7 | 16% | 4,6 | 0,9 | 423 |
| Clérigo PvP 5x5 (Q Focada) | 43 | 25,4 | 0,22 | 0,00 | 99% | 11,2 | 20% | 4,2 | 0,9 | 488 |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Abates/min | Mortes/min | Dano rec./abate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 125 | 8,6 | 0,24 | 1,12 | 98% | 18,6 | 14% | 12,5 | 1,0 | 93 |
| Mago PvE grupo | 124 | 0,0 | 0,18 | 1,01 | 97% | 19,7 | 14% | 12,4 | 2,0 | 97 |
| Mago PvP solo | 131 | 0,0 | 0,27 | 0,92 | 99% | 19,0 | 28% | 13,2 | 1,7 | 82 |
| Mago PvP 5x5 | 119 | 0,0 | 0,38 | 0,79 | 99% | 19,4 | 15% | 11,9 | 1,9 | 93 |

## 4. Chefe

**Guerreiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 119 | 0,0 | 0,15 | 0,12 | 91% | 8,6 | 40% | 100% |
| Guerreiro PvE grupo | 100 | 0,0 | 0,08 | 0,02 | 93% | 8,2 | 66% | 100% |
| Guerreiro PvP solo | 111 | 0,0 | 0,10 | 0,12 | 88% | 8,4 | 65% | 100% |
| Guerreiro PvP 5x5 | 84 | 0,0 | 0,10 | 0,13 | 88% | 8,0 | 65% | 100% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 139 | 0,0 | 0,00 | 0,19 | 86% | 10,0 | 40% | 100% |
| Arqueiro PvE grupo | 101 | 0,0 | 0,00 | 0,13 | 87% | 9,0 | 41% | 100% |
| Arqueiro PvP solo | 104 | 0,0 | 0,04 | 0,15 | 87% | 9,2 | 5% | 100% |
| Arqueiro PvP 5x5 | 90 | 0,0 | 0,02 | 0,12 | 86% | 9,1 | 38% | 100% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 63 | 24,5 | 0,05 | 0,00 | 87% | 13,6 | 37% | 0% |
| Clérigo PvE grupo (Q Focada) | 41 | 15,4 | 0,03 | 0,00 | 88% | 12,0 | 55% | 0% |
| Clérigo PvE grupo (Q Área) | 39 | 19,9 | 0,03 | 0,00 | 86% | 11,3 | 49% | 0% |
| Clérigo PvP solo | 59 | 18,5 | 0,05 | 0,00 | 86% | 14,5 | 38% | 0% |
| Clérigo PvP 5x5 (Q Área) | 40 | 22,2 | 0,04 | 0,00 | 85% | 11,1 | 39% | 0% |
| Clérigo PvP 5x5 (Q Focada) | 42 | 18,0 | 0,04 | 0,00 | 86% | 11,7 | 50% | 0% |

**Mago**

| Build | DPS | Cura ef./s | Controle s/s | Lentidão s/s | Acerto hab. | Custo/s | Sem recurso | Herói sobrevive e mata (300 s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 83 | 0,0 | 0,03 | 0,13 | 84% | 14,2 | 45% | 100% |
| Mago PvE grupo | 58 | 0,0 | 0,02 | 0,06 | 85% | 10,6 | 77% | 100% |
| Mago PvP solo | 62 | 0,0 | 0,03 | 0,03 | 87% | 10,7 | 79% | 100% |
| Mago PvP 5x5 | 51 | 0,0 | 0,04 | 0,05 | 84% | 10,4 | 78% | 100% |

## 5. PvP 1x1

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 31,0 | 12,2 | 0,16 | 0,10 | 56% | 65% | 13,4 | 3% | 80% |
| Guerreiro PvE grupo | 32,4 | 0,0 | 0,17 | 0,10 | 65% | 64% | 16,3 | 22% | 89% |
| Guerreiro PvP solo | 36,5 | 0,0 | 0,15 | 0,11 | 56% | 64% | 16,4 | 10% | 81% |
| Guerreiro PvP 5x5 | 28,5 | 0,0 | 0,16 | 0,10 | 57% | 66% | 15,6 | 12% | 38% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 31,6 | 12,4 | 0,00 | 0,10 | 100% | 55% | 16,1 | 3% | 72% |
| Arqueiro PvE grupo | 31,2 | 0,0 | 0,00 | 0,13 | 100% | 59% | 16,7 | 0% | 19% |
| Arqueiro PvP solo | 29,6 | 0,0 | 0,10 | 0,12 | 100% | 62% | 14,2 | 0% | 28% |
| Arqueiro PvP 5x5 | 28,5 | 0,0 | 0,04 | 0,11 | 96% | 57% | 17,3 | 1% | 27% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 18,4 | 20,7 | 0,08 | 0,08 | 78% | 56% | 17,6 | 6% | 100% |
| Clérigo PvE grupo (Q Focada) | 11,6 | 13,8 | 0,05 | 0,07 | 86% | 49% | 12,5 | 38% | 51% |
| Clérigo PvE grupo (Q Área) | 12,2 | 11,6 | 0,05 | 0,07 | 86% | 50% | 13,7 | 33% | 39% |
| Clérigo PvP solo | 16,4 | 11,4 | 0,07 | 0,07 | 82% | 52% | 18,2 | 18% | 56% |
| Clérigo PvP 5x5 (Q Área) | 12,8 | 16,8 | 0,07 | 0,07 | 81% | 56% | 13,7 | 16% | 69% |
| Clérigo PvP 5x5 (Q Focada) | 12,6 | 19,5 | 0,06 | 0,07 | 82% | 56% | 12,6 | 20% | 71% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Vitória |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 26,1 | 12,5 | 0,06 | 0,10 | 72% | 55% | 20,6 | 1% | 63% |
| Mago PvE grupo | 25,1 | 0,0 | 0,05 | 0,13 | 82% | 50% | 23,5 | 2% | 3% |
| Mago PvP solo | 31,1 | 0,0 | 0,10 | 0,11 | 86% | 61% | 23,4 | 6% | 36% |
| Mago PvP 5x5 | 24,3 | 0,0 | 0,10 | 0,12 | 86% | 55% | 22,4 | 4% | 10% |

## 6. PvP 5x5

**Guerreiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro PvE solo | 87,8 | 9,4 | 0,39 | 0,44 | 29% | 92% | 20,7 | 2% | 33% | 42% |
| Guerreiro PvE grupo | 81,0 | 0,0 | 0,36 | 0,24 | 31% | 92% | 17,4 | 11% | 54% | 58% |
| Guerreiro PvP solo | 81,8 | 0,0 | 0,25 | 0,52 | 24% | 79% | 19,1 | 5% | 46% | 54% |
| Guerreiro PvP 5x5 | 84,1 | 0,0 | 0,36 | 0,54 | 26% | 81% | 22,4 | 6% | 33% | 42% |

**Arqueiro**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Arqueiro PvE solo | 54,7 | 8,3 | 0,00 | 0,79 | 100% | 72% | 21,7 | 0% | 33% | 42% |
| Arqueiro PvE grupo | 57,9 | 0,0 | 0,00 | 0,77 | 100% | 73% | 25,1 | 0% | 38% | 46% |
| Arqueiro PvP solo | 77,0 | 0,0 | 0,24 | 0,72 | 69% | 78% | 22,0 | 0% | 38% | 42% |
| Arqueiro PvP 5x5 | 63,0 | 0,0 | 0,23 | 0,63 | 76% | 83% | 24,1 | 0% | 33% | 42% |

**Clérigo**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Clérigo PvE solo | 51,3 | 51,2 | 0,23 | 0,95 | 64% | 72% | 18,3 | 1% | 21% | 21% |
| Clérigo PvE grupo (Q Focada) | 16,3 | 63,5 | 0,24 | 0,80 | 51% | 67% | 21,2 | 5% | 21% | 21% |
| Clérigo PvE grupo (Q Área) | 15,6 | 75,0 | 0,23 | 0,78 | 47% | 67% | 20,0 | 6% | 33% | 33% |
| Clérigo PvP solo | 50,2 | 63,8 | 0,21 | 0,67 | 30% | 88% | 27,4 | 0% | 13% | 17% |
| Clérigo PvP 5x5 (Q Área) | 17,9 | 133,4 | 0,29 | 0,70 | 45% | 75% | 22,0 | 0% | 33% | 42% |
| Clérigo PvP 5x5 (Q Focada) | 18,3 | 122,5 | 0,29 | 0,70 | 44% | 73% | 22,8 | 0% | 33% | 33% |

**Mago**

| Build | DPS | Cura ef./s | Controle aplicado s/s | Controle sofrido s/s | Eficiência do CC | Acerto hab. | Custo/s | Sem recurso | Herói vivo no fim | Vitória do time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mago PvE solo | 70,5 | 5,2 | 0,08 | 0,94 | 31% | 72% | 27,6 | 0% | 33% | 42% |
| Mago PvE grupo | 65,9 | 0,0 | 0,07 | 1,14 | 31% | 52% | 37,3 | 1% | 17% | 33% |
| Mago PvP solo | 94,4 | 0,0 | 0,57 | 0,82 | 54% | 82% | 25,4 | 2% | 38% | 46% |
| Mago PvP 5x5 | 105,7 | 0,0 | 0,85 | 0,90 | 56% | 83% | 34,1 | 1% | 21% | 42% |

## 7. Tempo para matar alvos de referência (s, sem retaliação)

Mob = 1 esqueleto nível 30; matilha = 4 esqueletos; chefe = Soberano das Catacumbas (teto 600 s); PvP = um guerreiro de PvP 5x5 parado (sem esquiva, com redução de dano da armadura; teto 120 s).

**Guerreiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Guerreiro PvE solo | 2,6 | 5,8 | 89 | 11,7 |
| Guerreiro PvE grupo | 2,6 | 7,9 | 101 | 15,3 |
| Guerreiro PvP solo | 1,9 | 7,2 | 92 | 11,8 |
| Guerreiro PvP 5x5 | 2,5 | 7,0 | 121 | 18,6 |

**Arqueiro**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Arqueiro PvE solo | 2,7 | 9,8 | 76 | 13,0 |
| Arqueiro PvE grupo | 3,3 | 12,2 | 103 | 16,9 |
| Arqueiro PvP solo | 2,9 | 10,6 | 97 | 16,3 |
| Arqueiro PvP 5x5 | 5,0 | 13,6 | 113 | 14,9 |

**Clérigo**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Clérigo PvE solo | 8,0 | 22,3 | 146 | 24,0 |
| Clérigo PvE grupo (Q Focada) | 11,7 | 41,2 | 224 | 38,3 |
| Clérigo PvE grupo (Q Área) | 11,7 | 41,2 | 224 | 38,3 |
| Clérigo PvP solo | 9,0 | 25,0 | 168 | 27,3 |
| Clérigo PvP 5x5 (Q Área) | 11,7 | 41,2 | 224 | 38,3 |
| Clérigo PvP 5x5 (Q Focada) | 11,7 | 41,2 | 224 | 38,3 |

**Mago**

| Build | Mob | Matilha (4) | Chefe | Alvo PvP |
|---|---:|---:|---:|---:|
| Mago PvE solo | 3,3 | 11,8 | 128 | 15,1 |
| Mago PvE grupo | 3,3 | 8,3 | 185 | 24,9 |
| Mago PvP solo | 2,7 | 10,1 | 174 | 12,7 |
| Mago PvP 5x5 | 2,3 | 12,6 | 210 | 22,5 |

## 8. Outliers (índice de contribuição vs. mediana da classe)

Razão = índice da build / mediana do índice das builds da MESMA classe no mesmo cenário. Limiares: **forte demais > 1,5x**, **fraca demais < 0,6x**. Duas populações: as builds recomendadas (algumas foram desenhadas para outro cenário; ficar abaixo no cenário alheio é esperado) e as armas neutras (mesmas peças D/R/F, sem mão secundária: isola a E e o kit da arma).

**Builds recomendadas**

| Classe | Build | PvE solo | Chefe | PvP 1x1 | PvP 5x5 |
|---|---:|---:|---:|---:|---:|
| Guerreiro | Guerreiro PvE solo | 1,11 | 1,17 | 1,13 | 1,01 |
| Guerreiro | Guerreiro PvE grupo | 0,94 | 0,93 | 0,87 | 0,68 |
| Guerreiro | Guerreiro PvP solo | 1,06 | 1,07 | 1,06 | 0,99 |
| Guerreiro | Guerreiro PvP 5x5 | 0,93 | 0,83 | 0,94 | 1,09 |
| Arqueiro | Arqueiro PvE solo | 1,11 | 1,34 | 1,26 | 0,93 |
| Arqueiro | Arqueiro PvE grupo | 1,01 | 0,97 | 0,95 | 0,81 |
| Arqueiro | Arqueiro PvP solo | 0,99 | 1,03 | 1,05 | 1,12 |
| Arqueiro | Arqueiro PvP 5x5 | 0,95 | 0,88 | 0,91 | 1,07 |
| Clérigo | Clérigo PvE solo | 1,38 | 1,42 | 1,35 | 0,96 |
| Clérigo | Clérigo PvE grupo (Q Focada) | 0,89 | 0,92 | 0,86 | 0,77 |
| Clérigo | Clérigo PvE grupo (Q Área) | 0,94 | 0,96 | 0,83 | 0,86 |
| Clérigo | Clérigo PvP solo | 1,24 | 1,26 | 0,98 | 1,04 |
| Clérigo | Clérigo PvP 5x5 (Q Área) | 1,03 | 1,02 | 1,02 | 1,39 |
| Clérigo | Clérigo PvP 5x5 (Q Focada) | 0,97 | 0,98 | 1,10 | 1,30 |
| Mago | Mago PvE solo | 1,06 | 1,41 | 1,26 | 0,84 |
| Mago | Mago PvE grupo | 0,97 | 0,97 | 0,90 | 0,64 |
| Mago | Mago PvP solo | 1,03 | 1,03 | 1,10 | 1,16 |
| Mago | Mago PvP 5x5 | 0,97 | 0,87 | 0,89 | 1,28 |

**Armas neutras (E + kit)**

| Classe | Build | PvE solo | Chefe | PvP 1x1 |
|---|---:|---:|---:|---:|
| Guerreiro | Montante (neutra) | 0,90 | 0,89 | 0,94 |
| Guerreiro | Espada Larga (neutra) | 1,13 | 1,10 | 1,12 |
| Guerreiro | Lâmina Rúnica (neutra) | 0,91 | 0,94 | 0,90 |
| Guerreiro | Espada de Uma Mão (neutra) | 1,09 | 1,06 | 1,06 |
| Arqueiro | Arco Longo (neutra) | 0,99 | 0,96 | 1,00 |
| Arqueiro | Arco Curto (neutra) | 1,20 | 1,26 | 1,20 |
| Arqueiro | Besta (neutra) | 1,00 | 1,00 | 0,98 |
| Clérigo | Cajado Sagrado (neutra) | 0,89 | 0,94 | 1,00 |
| Clérigo | Cetro (neutra) | 1,12 | 1,07 | 1,01 |
| Clérigo | Maça (neutra) | 1,00 | 1,00 | 0,99 |
| Mago | Orbe Instável (neutra) | 0,99 | 0,92 | 0,97 |
| Mago | Cajado Arcano (neutra) | 1,00 | 1,00 | 1,00 |
| Mago | Varinha (neutra) | 1,07 | 1,02 | 1,12 |

**Resumo dos outliers (>1,5x ou <0,6x)**

Nenhuma build ficou fora da faixa 0,6x–1,5x.

## 9. Armas e E (builds neutras)

**Guerreiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Montante | Queda do Colosso | 176 | 10,6 | 95 | 0,14 | 60% |
| Espada Larga | Redemoinho de Lâminas | 229 | 10,4 | 119 | 0,16 | 80% |
| Lâmina Rúnica | Sentença Rúnica | 176 | 10,7 | 99 | 0,13 | 58% |
| Espada de Uma Mão | Golpe Cruzado | 224 | 10,4 | 117 | 0,14 | 86% |

**Arqueiro**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Arco Longo | Salva Final | 109 | 7,2 | 95 | 0,00 | 41% |
| Arco Curto | Chuva | 139 | 6,4 | 125 | 0,00 | 64% |
| Besta | Virote Explosivo | 113 | 6,6 | 99 | 0,00 | 36% |

**Clérigo**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Cajado Sagrado | Luz Divina | 45 | 28,1 | 40 | 0,06 | 100% |
| Cetro | Julgamento | 72 | 21,6 | 57 | 0,08 | 89% |
| Maça | Martelo Sagrado | 60 | 24,1 | 50 | 0,07 | 85% |

**Mago**

| Arma | E | DPS solo | Cura/s solo | DPS chefe | Controle s/s PvP | Vitória 1x1 |
|---|---:|---:|---:|---:|---:|---:|
| Orbe Instável | Meteoro | 105 | 7,2 | 65 | 0,07 | 22% |
| Cajado Arcano | Chuva de Fogo | 111 | 6,9 | 72 | 0,04 | 26% |
| Varinha | Raio em Cadeia | 115 | 7,2 | 73 | 0,05 | 48% |

## 10. Variações (Q, W e E por arma) contra a base

Cada variação é comparada com a mesma build sem ela (peças neutras; a E usa a arma que tem a skill da variação). «Valor da skill» = dano + cura efetiva + controle (ponderado como o índice) causados SÓ por aquele slot, por segundo; é a medida certa para uma variação, porque o índice total dilui uma E de 20–40 s. Marcadas: **inerte** (|Δ| < 1% nos dois cenários) e **grande** (|Δ| > 25%, limite de projeto de `variacoes.ts`). «Inerte» em variações de área (raio) ou de duração costuma ser limitação do modelo (sem posição, o raio só muda a contagem de alvos em 5x5), não defeito da variação.

| Classe | Slot | Variação | Δ valor da skill PvE solo | Δ valor da skill PvP 1x1 | Δ índice total PvE solo | Marca |
|---|---:|---:|---:|---:|---:|---:|
| Guerreiro | Q | Investida Pesada | +5,1% | +3,5% | +1,2% |  |
| Guerreiro | Q | Investida Veloz | +5,9% | +20,9% | +0,3% |  |
| Guerreiro | Q | Investida Atordoante | +23,9% | +24,3% | +2,9% |  |
| Guerreiro | W | Correntes de Gelo | +12,1% | +33,7% | +2,4% | grande |
| Guerreiro | W | Correntes Pesadas | +0,5% | +2,0% | -0,3% |  |
| Guerreiro | W | Correntes Longas | +25,0% | +0,0% | +5,4% |  |
| Guerreiro | E (Montante) | Colosso Sísmico | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Montante) | Colosso Pesado | +15,2% | +16,7% | +0,7% |  |
| Guerreiro | E (Montante) | Colosso Ágil | +0,0% | +4,1% | +0,0% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada Larga) | Redemoinho Cortante | +7,2% | +9,8% | +0,4% |  |
| Guerreiro | E (Espada Larga) | Redemoinho Veloz | +22,6% | +19,7% | +0,5% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Pesada | +7,5% | +12,5% | -0,5% |  |
| Guerreiro | E (Lâmina Rúnica) | Sentença Duradoura | +0,0% | -0,1% | +0,0% | inerte |
| Guerreiro | E (Lâmina Rúnica) | Sentença Veloz | +12,5% | -1,6% | +0,1% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Pesado | +13,4% | +15,6% | +0,7% |  |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Guerreiro | E (Espada de Uma Mão) | Cruzado Veloz | +49,7% | -7,1% | +0,8% | grande |
| Arqueiro | Q | Flecha Gelada | +71,8% | +98,7% | +16,1% | grande |
| Arqueiro | Q | Flecha Pesada | +13,9% | +8,1% | +3,5% |  |
| Arqueiro | Q | Flecha Veloz | +36,1% | +12,8% | +2,9% | grande |
| Arqueiro | W | Cilada Explosiva | +5,9% | +0,7% | +1,8% |  |
| Arqueiro | W | Cilada Duradoura | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | W | Cilada Dupla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Densa | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Curto) | Chuva Certeira | +10,2% | +8,9% | -0,0% |  |
| Arqueiro | E (Arco Curto) | Chuva Frenética | +2,2% | +1,2% | +2,5% |  |
| Arqueiro | E (Arco Longo) | Salva Pesada | +7,2% | +11,9% | +0,1% |  |
| Arqueiro | E (Arco Longo) | Salva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Arco Longo) | Salva Rápida | +41,7% | +7,6% | +0,0% | grande |
| Arqueiro | E (Besta) | Virote Pesado | +18,5% | +10,2% | +2,6% |  |
| Arqueiro | E (Besta) | Virote Estilhaçante | +0,0% | +0,0% | +0,0% | inerte |
| Arqueiro | E (Besta) | Virote Ágil | +24,5% | -0,1% | +1,5% |  |
| Clérigo | Q | Cura Abençoada | +5,2% | +8,3% | -1,4% |  |
| Clérigo | Q | Cura Abençoada (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Serena | -11,7% | -4,8% | -5,5% |  |
| Clérigo | Q | Cura Serena (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | Q | Cura Ampla (com Q Focada) | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Firme | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | W | Compressor Atordoante | +16,5% | +20,4% | +2,0% |  |
| Clérigo | W | Compressor Rápido | +15,5% | +10,2% | +3,1% |  |
| Clérigo | E (Cetro) | Julgamento Sagrado | +12,5% | +17,8% | +0,7% |  |
| Clérigo | E (Cetro) | Julgamento Amplo | +0,0% | +0,0% | +0,0% | inerte |
| Clérigo | E (Cetro) | Julgamento Veloz | +4,9% | +23,1% | -3,7% |  |
| Clérigo | E (Cajado Sagrado) | Luz Abundante | +0,0% | +2,8% | +0,0% |  |
| Clérigo | E (Cajado Sagrado) | Luz Protetora | +1,7% | -5,0% | -1,6% |  |
| Clérigo | E (Cajado Sagrado) | Luz Breve | +10,3% | +17,0% | -0,7% |  |
| Clérigo | E (Maça) | Martelo Pesado | +17,5% | +16,8% | +2,6% |  |
| Clérigo | E (Maça) | Martelo Piedoso | +3,4% | +6,3% | +0,7% |  |
| Clérigo | E (Maça) | Martelo Veloz | +13,0% | -11,6% | -2,0% |  |
| Mago | Q | Chama Econômica | +8,3% | +4,7% | +1,7% |  |
| Mago | Q | Bola Pesada | +4,8% | +6,8% | +0,9% |  |
| Mago | Q | Bola Veloz | +16,4% | +15,4% | +3,9% |  |
| Mago | W | Relâmpago Longo | +17,6% | +19,5% | +3,8% |  |
| Mago | W | Raio Concentrado | +10,8% | +7,0% | +0,8% |  |
| Mago | W | Raio Veloz | +15,2% | +5,1% | -1,4% |  |
| Mago | E (Cajado Arcano) | Fogo Econômico | -3,9% | -0,5% | +0,9% |  |
| Mago | E (Cajado Arcano) | Chuva Ampla | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Cajado Arcano) | Chuva Ardente | +7,1% | +17,9% | +1,1% |  |
| Mago | E (Orbe Instável) | Meteoro Pesado | +6,3% | +10,0% | +0,4% |  |
| Mago | E (Orbe Instável) | Meteoro Gélido | +27,3% | +16,0% | +3,3% | grande |
| Mago | E (Orbe Instável) | Meteoro Veloz | +21,7% | +10,2% | +1,5% |  |
| Mago | E (Varinha) | Cadeia Longa | +0,0% | +0,0% | +0,0% | inerte |
| Mago | E (Varinha) | Cadeia Forte | +4,4% | +12,6% | -1,5% |  |
| Mago | E (Varinha) | Cadeia Veloz | +9,5% | +9,3% | -0,5% |  |

**Ruído da simulação.** Reexecutando as 26 builds neutras com outro conjunto de 24 sementes, o índice total muda |Δ| = 0,9% (mediana), 3,5% (percentil 90) e 4,1% (máximo). Diferenças de variação menores que isso são acaso; no valor de uma única skill o ruído é maior (poucas conjurações por luta).

## 11. Sensibilidade da vitória em PvP 1x1 à premissa de acerto

Vitória das builds de PvP solo quando as probabilidades de acerto em jogador são multiplicadas por 0,8 e por 1,2 (o resultado do relatório usa 1,0). Builds cuja posição relativa muda muito dependem da premissa; leia os veredictos com cautela.

| Build | acerto ×0,8 | acerto ×1,0 | acerto ×1,2 |
|---|---:|---:|---:|
| Guerreiro PvE solo | 96% | 80% | 75% |
| Guerreiro PvE grupo | 85% | 89% | 81% |
| Guerreiro PvP solo | 80% | 81% | 84% |
| Guerreiro PvP 5x5 | 51% | 38% | 31% |
| Arqueiro PvE solo | 79% | 72% | 71% |
| Arqueiro PvE grupo | 28% | 19% | 17% |
| Arqueiro PvP solo | 32% | 28% | 21% |
| Arqueiro PvP 5x5 | 23% | 27% | 21% |
| Clérigo PvE solo | 97% | 100% | 99% |
| Clérigo PvE grupo (Q Focada) | 42% | 51% | 55% |
| Clérigo PvE grupo (Q Área) | 38% | 39% | 40% |
| Clérigo PvP solo | 60% | 56% | 57% |
| Clérigo PvP 5x5 (Q Área) | 66% | 69% | 66% |
| Clérigo PvP 5x5 (Q Focada) | 68% | 71% | 70% |
| Mago PvE solo | 78% | 63% | 56% |
| Mago PvE grupo | 6% | 3% | 2% |
| Mago PvP solo | 40% | 36% | 40% |
| Mago PvP 5x5 | 13% | 10% | 3% |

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
| Clérigo (duelo) | Debuff de cura: a cura sobre o PRÓPRIO conjurador (Cura em Área, Luz Divina, Cura Focada em si) vale **×0,50** quando ele está sozinho (nenhum aliado no raio) contra 1 ou 2 jogadores hostis; no servidor (`ZoneRoom.multCuraPropria`) e no simulador, pela mesma função (`multCuraPropria` em `efeitos.ts`). Cura em aliados, PvE e grupos não mudam. Custo da Cura em Área 26 → 30. O ×0,70 sugerido na recomendação 2 não bastou: com a regeneração maior o Clérigo de PvP solo foi a 76%; ×0,60 deu 63%; ×0,50 com custo 30 deu ~55% |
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
| Guerreiro PvE solo | 82% | 80% |
| Guerreiro PvE grupo | 69% | 89% |
| Guerreiro PvP solo | 78% | 81% |
| Guerreiro PvP 5x5 | 33% | 38% |
| Arqueiro PvE solo | 66% | 72% |
| Arqueiro PvE grupo | 13% | 19% |
| Arqueiro PvP solo | 17% | 28% |
| Arqueiro PvP 5x5 | 15% | 27% |
| Clérigo PvE solo | 100% | 100% |
| Clérigo PvE grupo (Q Focada) | 36% | 51% |
| Clérigo PvE grupo (Q Área) | 59% | 39% |
| Clérigo PvP solo | 64% | 56% |
| Clérigo PvP 5x5 (Q Área) | 84% | 69% |
| Clérigo PvP 5x5 (Q Focada) | 64% | 71% |
| Mago PvE solo | 65% | 63% |
| Mago PvE grupo | 6% | 3% |
| Mago PvP solo | 39% | 36% |
| Mago PvP 5x5 | 7% | 10% |

**% sem recurso no chefe**

| Build | Antes | Depois |
|---|---:|---:|
| Guerreiro PvE solo | 64% | 40% |
| Guerreiro PvE grupo | 74% | 66% |
| Guerreiro PvP solo | 76% | 65% |
| Guerreiro PvP 5x5 | 81% | 65% |
| Arqueiro PvE solo | 66% | 40% |
| Arqueiro PvE grupo | 72% | 41% |
| Arqueiro PvP solo | 49% | 5% |
| Arqueiro PvP 5x5 | 64% | 38% |
| Clérigo PvE solo | 44% | 37% |
| Clérigo PvE grupo (Q Focada) | 56% | 55% |
| Clérigo PvE grupo (Q Área) | 47% | 49% |
| Clérigo PvP solo | 42% | 38% |
| Clérigo PvP 5x5 (Q Área) | 46% | 39% |
| Clérigo PvP 5x5 (Q Focada) | 55% | 50% |
| Mago PvE solo | 56% | 45% |
| Mago PvE grupo | 83% | 77% |
| Mago PvP solo | 81% | 79% |
| Mago PvP 5x5 | 86% | 78% |

**Vitória 1x1 das armas neutras (seção 9)**

| Arma | Antes | Depois |
|---|---:|---:|
| Montante | 70% | 60% |
| Espada Larga | 82% | 80% |
| Lâmina Rúnica | 65% | 58% |
| Espada de Uma Mão | 85% | 86% |
| Arco Longo | 27% | 41% |
| Arco Curto | 54% | 64% |
| Besta | 30% | 36% |
| Cajado Sagrado | 96% | 100% |
| Cetro | 96% | 89% |
| Maça | 85% | 85% |
| Orbe Instável | 20% | 22% |
| Cajado Arcano | 26% | 26% |
| Varinha | 42% | 48% |

**Leitura.** O Clérigo de PvP solo foi de 64% para ~55% de vitórias em 1x1 e o Arqueiro de PvP solo de 17% para ~28% (as armas neutras do Arqueiro, de 27–54% para 43–69%). O tempo sem recurso no chefe caiu para ~40% no Guerreiro PvE solo e no Arqueiro PvE (e ~5% no Arqueiro de PvP solo), mas **continua alto no Mago (45–79%) e no Guerreiro de grupo/PvP (~65%)**: o gasto deles é dominado por E/R de 65–100 de recurso, que a regeneração e o corte de Q/W não resolvem; o custo das E/R é o próximo passo. As armas neutras do Clérigo seguem acima de 80% porque usam a Cura de Emergência (peça R comum, canalizada, não coberta pelo debuff) e, no Cajado, o kit de cura +25%. Os valores de 1x1 têm ruído de alguns pontos (ver seção 10).

**Outliers depois:** a seção 8 regenerada mostra o estado final (nenhuma build fora de 0,6x–1,5x, inclusive o Mago PvE solo no chefe). A Flecha Gelada passou de +136% / +149% para ~+72% / ~+99% no valor da skill.

## 16. Como reproduzir

```powershell
npx.cmd tsx scripts/simular-builds-v2.ts --escrever
npm.cmd run test:simulacao-builds:unit -w @frixep/server
```

Os resultados são idênticos a cada execução (semente fixa por cenário e por índice de repetição). Alterar uma skill, variação ou slot em `packages/shared` muda as tabelas; regenere o relatório depois.
