/** Seções manuais do relatório (achados, bugs e recomendações). Escritas a partir das tabelas geradas; se os números mudarem, releia as tabelas antes de reaproveitar. */
export const ACHADOS = `## 12. Achados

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

Nenhum bug claro de números; nada foi alterado em \`balance\`/definições. Itens para triagem:

1. **Variações do Q do Clérigo ficam silenciosamente inertes com a Cura Focada** (Cura Abençoada, Cura Serena, Cura Ampla com \`qMode=1\`: Δ = 0,0% exatos). O comentário de \`variacoes.ts\` já avisa; falta o jogador ser avisado na interface (ou a variação valer nas duas curas). Hoje a escolha continua guardada e some do efeito ao trocar o Q.
2. **Id e nome divergentes**: a variação \`m_chu_persistente\` tem nome "Fogo Econômico" (só reduz custo em 8); o id sugere "persistente" (zona mais longa). Cosmético, mas confunde buscas e migrações.
3. **Mente Clara e Duplo Arcano** (Mago de grupo): o simulador respeita as travas descritas (cópia a \`DUPLO_COPIA_PVP\`, sem duplicar controle), mas o efeito de Mente Clara sobre a E já em recarga não é medido aqui; vale um teste de servidor dedicado se ainda não existe.
4. **Martelo Sagrado**: confirmado no código que o teto de cura usa o dano **já escalado** (\`dmg\` com o poder do jogador) e não o dano base da tabela; o texto "dano de até 3 alvos" está correto, e a cura do Martelo é, portanto, proporcional ao poder (não é bug, mas a "Cura Piedosa/Piedoso" +10 pontos só pesa em grupos com vários feridos).
5. **Fúria Sanguinária** e outras habilidades com \`hpCostPct\` são reconhecidas pelo simulador; o \`hpKeepPct\` impede o uso abaixo da margem (ok).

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
| Clérigo (duelo) | Debuff de cura: a cura sobre o PRÓPRIO conjurador (Cura em Área, Luz Divina, Cura Focada em si) vale **×0,40** quando ele está sozinho (nenhum aliado no raio) contra 1 ou 2 jogadores hostis; no servidor (\`ZoneRoom.multCuraPropria\`) e no simulador, pela mesma função (\`multCuraPropria\` em \`efeitos.ts\`). Cura em aliados, PvE e grupos não mudam. Custo da Cura em Área 26 → 30. O ×0,70 sugerido na recomendação 2 não bastou: com a regeneração maior o Clérigo de PvP solo foi a 76%; ×0,60 deu 63%; ×0,50 com custo 30 deu ~55% (antes do auto-ataque que não erra, #337); depois do #337 o ×0,50 voltou a 67% e o ×0,40 deu ~48% |
| Regeneração base | Fúria 5 → 6,5; Foco 6 → 7,5; Mana do Clérigo 6 → 7,5; Mana do Mago 7 → 9 (+29%); Prece de Mana 40 → 50 (+25%) |
| Custo de Q/W de uso contínuo (−10% aprox.) | Investida 25→22, Correntes 30→27, Perfurar 20→18, Cilada 25→22, Compressor de Ar 30→27, Cura Focada 30→27, Bola de Fogo 30→27, Relâmpago 28→25 |
| Arqueiro | Perfurar 15 → 17; Virote Explosivo 48 → 54; Flecha básica 9 → 10. Cilada intocada |
| Flecha Gelada | lentidão 25% por 3 s → 20% por 2 s |
| Variações de recarga (Q/W) | Investida Veloz −2 → −1,5 s; Compressor Rápido −4 → −3 s; Bola Veloz −1,5 → −1 s; Raio Veloz −2 → −1,5 s; Flecha Veloz −1,5 → −1 s (cada ganho cai 25–33%) |
| Varinha | bônus de custo do kit −15% → −10% |
| Variações do Q do Clérigo | os textos de Cura Abençoada, Serena e Ampla avisam "Não vale para a Cura Focada" |
| \`m_chu_persistente\` | id mantido (renomear exigiria migrar escolhas salvas); o texto e o comentário esclarecem que é o "Fogo Econômico" (−8 de custo) |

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

\`\`\`powershell
npx.cmd tsx scripts/simular-builds-v2.ts --escrever
npm.cmd run test:simulacao-builds:unit -w @frixep/server
\`\`\`

Os resultados são idênticos a cada execução (semente fixa por cenário e por índice de repetição). Alterar uma skill, variação ou slot em \`packages/shared\` muda as tabelas; regenere o relatório depois.
`;
