# Revisão de skills antes dos ícones — proposta de design

**Base:** `SKILLS_CATALOGO.md` da branch `feat/skills-catalogo` e definições do jogo em 11/12/2026. **Referência de PvP em grupo:** 5×5. Cada classe deve ter pelo menos um conjunto competitivo para PvE solo, PvE em grupo, PvP solo e PvP 5×5. Os números abaixo são metas de primeira implementação, sujeitos a teste em combate real; não são os números atualmente ativos quando diferem do catálogo gerado.

## Decisões de sistema antes de produzir arte

1. **Q e W** definem a identidade constante da classe; **E** depende da arma; **D/R/F** são escolhas de elmo, peitoral e botas. Uma escolha de peça deve mudar a maneira de jogar, não só acrescentar dano ou velocidade a um botão parecido.
2. Em PvP, a mesma habilidade deve aplicar o efeito descrito, inclusive lentidão, quebra de armadura e bônus por acerto. Provocar só afeta monstros; a descrição deve dizê-lo. Chefes conservam resistência a controle.
3. Controle forte em 5×5 precisa de resistência progressiva por alvo. Proposta: dentro de 12 s, atordoamento, puxão e raiz sucessivos duram 100%, 50%, 25% e então não aplicam; limpeza e imunidade continuam contrajogo. A duração máxima inicial de raiz em jogador deve ser 2 s. Lentidões e quebras usam o maior efeito ativo, sem soma, com teto de 50% e 20%, respectivamente.
4. Bônus de dano de grupo não se somam entre si: Brado de Guerra e Aura de Coragem usam o maior valor. Reduções de dano também usam a maior proteção ativa. Isso evita que um grupo ótimo seja definido só por empilhar suportes.
5. A **Cura Focada** é uma alternativa real de Q do Clérigo. A tabela gerada originalmente a omitia, apesar de já ter PNG final; esta revisão acrescenta a linha ao gerador e ao teste. As variações antigas de `skill3`/`ultimate` precisam ser refeitas para o E da arma equipada; várias hoje modificam ações que não estão no slot. O simulador atual usa ações legadas em E/R e não mede os conjuntos de equipamentos desta proposta.

## Guerreiro — tanque, iniciador ou duelista

| Slot | Skill atual | Decisão para V2 | Uso principal |
|---|---|---|---|
| Básico | Golpe | **Manter.** Descrição/ícone devem evitar escudo obrigatório: três armas são de duas mãos. | Todos |
| Q | Investida | **Ajustar.** Manter avanço e 14 de dano; atordoamento de 1,2 s, sujeito à resistência progressiva em PvP. | Entrada e interrupção |
| W | Correntes | **Ajustar.** Raiz de 3,5 s contra monstros comuns; até 2 s iniciais contra jogadores. A lentidão de 30% começa ao fim da raiz, para não gastar quase toda a duração enquanto o alvo já está preso. | Preparar área e proteger aliados |
| E Montante | Queda do Colosso | **Manter papel.** Grande iniciação telegrafada, 40 de dano, raio 4,2, 40 s; o atordoamento de 1,8 s entra na resistência progressiva. | PvE de grupos, PvP 5×5 |
| E Espada Larga | Redemoinho de Lâminas | **Ajustar.** Reduzir recarga de 36 para 24 s e custo de 70 para 50; 26 de dano e lentidão de 30% por 2 s. É pressão próxima recorrente, não outra ultimate longa. | PvE solo e grupos próximos |
| E Lâmina Rúnica | Sentença Rúnica | **Ajustar.** 30 s, 60 de Fúria, 30 de dano, marca de vulnerabilidade de até 20% por 5 s. É abertura de foco de grupo; a marca vale também em PvP. | Chefes e alvo prioritário 5×5 |
| E Espada de Uma Mão | Golpe Cruzado | **Corrigir e ajustar.** Dois golpes de 22 de dano; o segundo é crítico garantido também em PvP. Recarga de 28 s e custo de 55. O avanço curto permite perseguição sem substituir a Investida. | Duelo e caça solo |
| D | Brado de Guerra | **Manter.** +12% de dano de aliados por 5 s; não acumula com Aura de Coragem. | Grupo ofensivo |
| D | Olhar Aterrador | **Manter papel; corrigir PvP.** Lentidão e vulnerabilidade devem atingir jogadores. | Foco e retirada inimiga |
| D | Foco de Batalha | **Manter.** Haste de básico é a opção individual de dano contínuo. | Solo e chefe |
| R | Cura de Emergência | **Manter.** Recuperação solo com canalização interrompível. | Exploração solo |
| R | Escudo de Aço | **Corrigir texto.** Redução de 50% por 5 s; provocação afeta apenas monstros. É defesa individual de tanque. | Tanque PvE e sobrevivência PvP |
| R | Fúria Sanguinária | **Manter com risco claro.** +35% de dano, custo de 15% da vida máxima. Não deve poder iniciar se isso deixar o guerreiro sem margem de reação. | Duelo e dano de chefe |
| F | Salto Sísmico | **Manter.** Entrada em área sem novo atordoamento. | Iniciação 5×5 |
| F | Passada Veloz | **Manter.** Perseguição ou fuga sustentada. | Solo e roaming |
| F | Pisão Repulsor | **Ajustar PvP.** Empurrão de 3 tiles deve valer em jogadores com resistência a deslocamento; preserva o papel defensivo da bota. | Proteger curandeiro |

## Arqueiro — dano sustentado, armadilha e execução

| Slot | Skill atual | Decisão para V2 | Uso principal |
|---|---|---|---|
| Básico | Flecha | **Manter.** Fonte de dano entre recargas. | Todos |
| Q | Perfurar | **Corrigir PvP.** A vulnerabilidade de 20% por 6 s deve funcionar contra jogadores; múltiplos Perfurar não acumulam. Reavaliar para 15% em PvP após testes 5×5. | Foco de grupo, linha de inimigos |
| W | Cilada | **Manter papel; corrigir PvP.** Armadilha de antecipação: 0,6 s de armação, até três, lentidão de 50%, ganho de velocidade ao ativar em qualquer alvo. | Kiting e defesa de espaço |
| E Arco Longo | Salva Final | **Manter.** Área ampla e alcance longo em 40 s; sem controle adicional. | PvE em grupo e 5×5 |
| E Arco Curto | Chuva | **Ajustar.** 24 s, 35 de Foco, 26 de dano; haste de básico por 4 s ao acertar monstro ou jogador. Difere da Salva pelo ciclo curto. | Solo e escaramuça |
| E Besta | Virote Explosivo | **Manter.** Projétil de 48 de dano e explosão menor; acerto e bloqueio de trajetória importam. | Eliminar alvo prioritário |
| D | Olhar de Águia | **Manter.** Crítico/alcance para pressão sustentada. | Solo e chefe |
| D | Flecha de Rede | **Manter; limitar raiz no PvP.** Enraizamento de precisão de até 2 s. | Pegar alvo móvel |
| D | Disparo de Aviso | **Manter.** Atordoamento curto em pequena área; tem função diferente da Rede. | Interromper conjuração |
| R | Cura de Emergência | **Manter.** Recuperação com exposição e perda de ataques. | PvE solo |
| R | Rajada Rápida | **Manter.** Pico de dano de básico, sem proteção. | Chefe e execução |
| R | Camuflagem | **Renomear para Cobertura de Folhas.** Hoje só reduz dano; não concede furtividade. Manter mitigação de 40% por 3 s. | Sobrevivência PvP |
| F | Rolamento Longo | **Manter.** Janela curta de invulnerabilidade e deslocamento. | Esquiva reativa |
| F | Passo Fantasma | **Manter.** Limpa raiz e dá corrida; precisa funcionar sob raiz sem cancelar a ação. | Retirada PvP |
| F | Estrepes | **Corrigir PvP.** O rastro deve lentificar jogadores que o pisam. | Controle de rota |

## Clérigo — curandeiro de grupo com rota solo real

| Slot | Skill atual | Decisão para V2 | Uso principal |
|---|---|---|---|
| Básico | Raio | **Manter.** Dano básico de custo baixo; nome/ícone distinguem do Relâmpago do Mago. | Solo e intervalo entre curas |
| Q | Cura em Área | **Manter.** Cura + guarda em área, com retorno de mana. | PvE/PvP de grupo |
| Q alternativo | Cura Focada | **Incluir no catálogo.** Cura maior em um aliado, com acúmulos; permitir escolha fora de combate. O PNG final já existe. | Chefe e proteção de alvo 5×5 |
| W | Compressor de Ar | **Ajustar.** Acrescentar 12 de dano ao puxão para dar rotação PvE solo; manter 12 s e 1,2 s de atordoamento. Em PvP a puxada e o atordoamento compartilham resistência progressiva, sem cadeia garantida de controle. | Defesa e agrupamento |
| E Cajado Sagrado | Luz Divina | **Manter.** Cura de emergência de grupo, limpeza e guarda; distingue o cajado de armas ofensivas. | Curandeiro de grupo |
| E Cetro | Julgamento | **Reformular como pressão periódica.** 18 s, 35 de Mana, 28 de dano, raio 2,6. Mantém ataque de área sem deixar o Clérigo solo dependente de um botão de 36 s. | PvE/PvP solo |
| E Maça | Martelo Sagrado | **Corrigir e ajustar.** 26 s, 50 de Mana, 32 de dano, cura de aliados na área por 50% do dano efetivamente causado a monstros **ou jogadores**. Deve haver teto por uso para muitos alvos. | Híbrido em grupo pequeno |
| D | Bênção | **Manter.** Guarda de grupo, sem soma com outras guardas. | Defesa de grupo |
| D | Foco Divino | **Renomear para Prece de Mana.** Recuperação própria de recurso, independente de alguém estar ferido; descrição atual sugere condição de cura que não existe. | Sustentação solo/chefe |
| D | Aura de Coragem | **Manter.** Bônus de dano de equipe, sem soma com Brado. | Grupo ofensivo |
| R | Cura de Emergência | **Manter.** Autocura canalizada tem contrajogo no PvP. | Solo |
| R | Purificar | **Manter; corrigir texto.** Limpa atordoamento/raiz dos aliados na área, não só a raiz do próprio Clérigo. | Contrajogo de controle 5×5 |
| R | Escudo da Fé | **Manter.** Proteção forte de um alvo por 5 s. | Alvo focado em PvP/chefe |
| F | Passo Sagrado | **Manter.** Avanço para aliado; sem aliado, avanço curto para a mira. | Reposicionar cura |
| F | Pés Alados | **Manter.** Movimento coletivo para engajar ou retirar. | Grupo |
| F | Âncora Santa | **Manter como escolha solo.** Imunidade curta a controle, raio próprio; descrição não deve sugerir aura de grupo. | Defender curandeiro |

## Mago — dano em área, interrupção e mobilidade

| Slot | Skill atual | Decisão para V2 | Uso principal |
|---|---|---|---|
| Básico | Dardo Arcano | **Manter.** Fonte de dano entre conjurações. | Todos |
| Q | Bola de Fogo | **Corrigir PvP.** Lentidão de explosão afeta jogadores; evita que a própria skill vire só dano no duelo. | Solo e pressão em grupo |
| W | Relâmpago | **Manter.** Interrupção de 0,8 s com área pequena e aviso de 0,35 s. | Duelo e anticanalização |
| E Cajado Arcano | Chuva de Fogo | **Diferenciar do Meteoro.** 30 s, 65 de Mana, dano inicial de 28 + zona de fogo de 4 s com dano periódico total de até 24. Sem raiz; controla área por permanência. | PvE em grupo e zona 5×5 |
| E Varinha | Raio em Cadeia | **Manter papel.** 36 s, até 3 alvos; rever distribuição dos 58 de dano para não entregar 58 por alvo sem perda no 5×5. Meta: 38/27/19 nos saltos. | Escaramuça |
| E Orbe Instável | Meteoro | **Manter como explosão telegrafada.** 45 s, 56 de dano, raiz inicial de até 1,5 s em PvP. É o maior pico, com contrajogo no atraso de 1,5 s. | Burst de grupo |
| D | Concentração | **Manter.** Sustentação de Mana. | PvE solo/chefe |
| D | Barreira Arcana | **Manter.** Mitigação própria. | PvP solo |
| D | Mente Clara | **Manter com trava.** Redução de recarga não deve afetar uma E já em recarga nem duplicar E durante a janela. | PvE sustentado |
| R | Cura de Emergência | **Manter.** Recuperação canalizada. | PvE solo |
| R | Nova Arcana | **Corrigir PvP.** Empurrão também em jogadores, sujeito à resistência a deslocamento. | Autodefesa |
| R | Duplo Arcano | **Ajustar.** A cópia de uma skill ofensiva só repete dano; não duplica atordoamento, raiz, quebra, cura ou ativação de armadilha. Deve haver limite de dano PvP por alvo. | Burst preparado |
| F | Piscar | **Manter.** Teleporte curto, bloqueado por raiz, sem atravessar colisão. | Duelo |
| F | Rastro Gélido | **Corrigir PvP.** Rastro deve lentificar jogadores. | Controle de rota |
| F | Impulso Arcano | **Manter.** Corrida sustentada para quem prefere mobilidade à esquiva instantânea. | Solo e roaming |

## Conjuntos recomendados para testar

As escolhas abaixo pressupõem E da arma indicada e D/R/F na ordem. Q/W são fixos, exceto o Q do Clérigo. Cada linha é uma hipótese de jogo, não um resultado de simulação validado.

| Classe | PvE solo | PvE em grupo | PvP solo | PvP 5×5 |
|---|---|---|---|---|
| Guerreiro | Espada Larga; Foco de Batalha / Cura de Emergência / Passada Veloz | Espada 1M + escudo; Brado de Guerra / Escudo de Aço / Pisão Repulsor | Espada 1M + adaga; Olhar Aterrador / Escudo de Aço / Passada Veloz | Montante; Olhar Aterrador / Escudo de Aço / Salto Sísmico |
| Arqueiro | Arco Curto + aljava; Olhar de Águia / Cura de Emergência / Rolamento Longo | Arco Longo; Olhar de Águia / Rajada Rápida / Estrepes | Besta + aljava; Flecha de Rede / Cobertura de Folhas / Passo Fantasma | Arco Longo; Disparo de Aviso / Cobertura de Folhas / Rolamento Longo |
| Clérigo | Cetro + relicário; Q Área; Prece de Mana / Cura de Emergência / Passo Sagrado | Cajado Sagrado; Q Focada no tanque ou Área em dano distribuído; Bênção / Escudo da Fé / Passo Sagrado | Cetro + escudo; Q Área; Prece de Mana / Purificar / Âncora Santa | Cajado Sagrado; Q Área ou Focada conforme foco inimigo; Bênção / Purificar / Pés Alados |
| Mago | Varinha + tomo; Concentração / Cura de Emergência / Piscar | Cajado Arcano; Mente Clara / Duplo Arcano / Rastro Gélido | Varinha + orbe; Barreira Arcana / Nova Arcana / Piscar | Orbe Instável; Barreira Arcana / Nova Arcana / Piscar |

### Sequências de equipe

- **PvE com chefe:** Guerreiro puxa ameaça com Escudo de Aço; Arqueiro aplica Perfurar; Clérigo mantém Cura Focada e guarda; Mago usa dano após o controle. Sentença Rúnica substitui a segunda fonte de vulnerabilidade, sem somar porcentagens.
- **PvE com muitos monstros:** Compressor de Ar agrupa; Correntes segura a área; Chuva de Fogo mantém a zona perigosa; Salva Final encerra. Distribuir os controles no tempo é melhor que usá-los todos no mesmo instante.
- **PvP 5×5:** abrir com Rede ou Compressor, forçar limpeza/rolamento, então Queda do Colosso ou Meteoro sobre o alvo sem mobilidade. Purificar e Pisão Repulsor são respostas defensivas. Resistência progressiva impede uma sequência de controle sem resposta.
- **PvP solo:** cada classe possui uma ferramenta de fuga, uma defesa e uma maneira de criar janela de dano. Os conjuntos de solo não dependem de Brado/Aura nem de cura de outro jogador.

## Correções técnicas necessárias antes de congelar ícones

1. Atualizar o combate do servidor para aplicar debuffs e gatilhos de acerto em jogadores, respeitando imunidade, resistência progressiva e limites de acúmulo.
2. Revisar as variações `skill3` e `ultimate`: elas ainda se referem às ações antigas e não acompanham consistentemente a E da arma. Migrar escolhas salvas sem perder o personagem.
3. Fazer a simulação usar `slotAction`, arma, escolhas de peça e Q alternativo; cobrir PvE solo, chefe, PvP solo e 5×5. O simulador atual de alvo único não atesta equilíbrio dessas builds.
4. Atualizar definições, descrições, prompts e o gerador. O catálogo é gerado automaticamente; a versão de arte deve vir dos dados atualizados, com Cura Focada incluída. Renomes exigem verificar caminhos de ícones existentes; Cobertura de Folhas e Prece de Mana ainda não têm arte final.
5. Validar em bonecos, monstros comuns, chefe e duelos; medir dano por segundo, cura efetiva, tempo sob controle, taxa de acerto, custo de recurso e tempo até abate. Ajustar números somente depois desses quatro cenários.

**Estado desta revisão:** proposta para orientar o rebalanceamento. `SKILLS_CATALOGO.md` descreve o jogo atualmente implementado, agora incluindo Cura Focada; os demais ajustes acima ainda precisam ser feitos em código, testes e gerador antes de congelar os ícones alterados.

## Direção dos ícones

- **Já têm arte final no repositório:** manter os 20 PNGs existentes como referência, inclusive o de Cura Focada. O gerador precisa apenas passar a listar essa alternativa de Q.
- **Nomes novos sem PNG:** `skill_cobertura_de_folhas.png` deve mostrar um manto de folhas amortecendo um golpe, sem sugerir invisibilidade; `skill_prece_de_mana.png` deve mostrar mãos em oração com um pequeno reservatório azul de mana, sem sugerir cura de aliados.
- **Pares que precisam de silhuetas distintas:** Chuva de Fogo é uma **zona de chão em chamas**; Meteoro é **uma única rocha em queda**. Redemoinho é **movimento circular de espada**; Golpe Cruzado são **dois cortes em X**; Sentença Rúnica é **um selo no chão**; Queda do Colosso é **impacto vertical pesado**.
- **Golpe básico do Guerreiro:** usar corte de espada com metal, sem escudo obrigatório. O Guerreiro pode usar arma de duas mãos; o escudo é uma opção de mão secundária da espada de uma mão.
