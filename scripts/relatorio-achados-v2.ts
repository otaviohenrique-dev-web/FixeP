/** Seções manuais do relatório (achados, bugs e recomendações). Escritas a partir das tabelas geradas; se os números mudarem, releia as tabelas antes de reaproveitar. */
export const ACHADOS = `## 12. Achados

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

## 14. Recomendações de ajuste numérico (não aplicadas)

1. **Arqueiro em PvP 1x1** (a classe mais fraca nos duelos): subir o dano sustentado em duelo em ~25–30% (de ~26 para ~33 de DPS, paridade com o Mago de PvP solo). Opções de menor risco: **Flecha básica +8%**, **Perfurar 15 → 17 de dano** ou **Virote Explosivo 48 → 54**; evitar mexer na Cilada (já sobe o controle). Reavaliar depois com o 5x5, onde o Arqueiro de Arco Longo está em paridade.
2. **Clérigo em 1x1**: a Cura em Área recupera mais que um adversário causa. Em vez de reduzir a cura (ela é o papel do Clérigo no 5x5), **reduzir a cura sobre o próprio conjurador em duelo** (por exemplo 70% quando só há um inimigo no raio e nenhum aliado ferido) ou **subir o custo de 26 para 30**; ou aceitar o Clérigo como duelista de resistência e rebaixar a vantagem do Cetro (dano +20%).
3. **Recurso em lutas longas**: aumentar a regeneração base em ~20–30% (Fúria 5 → 6,5; Foco 6 → 7,5; Mana 6/7 → 7,5/8,5) **ou** reduzir ~10% o custo das skills de uso contínuo (W e Q). O alvo é cair de ~50–85% para ~25–40% de tempo sem recurso no chefe. Se preferir não mexer na base, a Prece de Mana (+recuperação) pode ganhar +25%.
4. **Flecha Gelada**: reduzir a lentidão para 15–20% ou a duração para 2 s, e manter a regra de maior valor sem soma; confirmar em combate real antes (ver 12.3).
5. **Variações de recarga de Q/W** (Investida Veloz, Compressor Rápido, Bola Veloz): trocar o ganho para −1,5 s / −3 s / −1 s (≈ 20–25% do valor atual) para ficarem no mesmo patamar das variações de dano.
6. **Variações de raio/duração/limite**: sem efeito medível aqui; antes de ajustar, medir em 5x5 real (contagem de alvos atingidos por conjuração).
7. **Mago PvE solo (Varinha) no chefe**: ~1,56x da mediana da classe; se confirmado em jogo, a saída mais simples é reduzir o bônus de custo da Varinha (−15% → −10%) em vez de mexer em dano.

## 15. Como reproduzir

\`\`\`powershell
npx.cmd tsx scripts/simular-builds-v2.ts --escrever
npm.cmd run test:simulacao-builds:unit -w @frixep/server
\`\`\`

Os resultados são idênticos a cada execução (semente fixa por cenário e por índice de repetição). Alterar uma skill, variação ou slot em \`packages/shared\` muda as tabelas; regenere o relatório depois.
`;
