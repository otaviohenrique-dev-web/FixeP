import type { ActionDef, ActionKind } from "./index";
import { RAIZ_MAX_PVP_S, CURA_PROPRIA_DUELO_MULT } from "./efeitos";

/** Texto do balão de cada habilidade: os números vêm da própria ActionDef; aqui ficam só o resumo e a dica de uso (chave = nome da ação). */
export const SKILL_TEXT: Record<string, { desc: string; tip: string }> = {
  // Guerreiro (V2): sem escudo obrigatório (3 das 4 armas são de duas mãos); em jogadores os controles seguidos resistem; os números ficam só no balão (ActionDef)
  "Golpe": { desc: "Corte de espada à frente, com a arma que você empunha.", tip: "Ataque básico que se paga: use entre as habilidades para se manter de pé." },
  "Investida": { desc: "Avança à frente com o corpo e a arma, causa dano e atordoa por pouco quem está no caminho. Em jogadores, atordoamentos seguidos duram cada vez menos.", tip: "Entre no meio do grupo e siga com Correntes ou Escudo de Aço." },
  "Correntes": { desc: "Correntes brotam do chão e enraízam os inimigos da área; quando a raiz acaba, eles seguem lentos. Contra jogadores a raiz é mais curta e perde força se repetida.", tip: "Prenda os alvos e deixe o grupo atacar à vontade; chefes resistem." },
  "Escudo de Aço": { desc: "Provoca os monstros próximos (eles passam a atacar você; não afeta jogadores) e reduz o dano que você recebe por alguns segundos. Não soma com outras proteções: vale a maior.", tip: "Ative antes de puxar um grupo grande: você segura o aggro e o grupo não vai para cima dos aliados." },
  "Queda do Colosso": { desc: "Um colosso de aço desaba no local marcado, depois de um aviso: dano médio em área e atordoamento. Em jogadores, atordoamentos seguidos duram cada vez menos.", tip: "Grande iniciação: use sobre inimigos já presos pelas Correntes ou sobre um alvo sem como escapar." },
  "Redemoinho de Lâminas": { desc: "Gira a lâmina ao redor: dano em área e lentidão nos inimigos atingidos, jogadores inclusive.", tip: "Pressão corpo a corpo que volta logo: use no meio do grupo cercado e repita assim que a recarga acabar." },
  "Sentença Rúnica": { desc: "Um selo rúnico marca o chão e explode depois de um breve atraso: dano e marca de vulnerabilidade (o alvo recebe mais dano de todas as fontes), inclusive em jogadores. Marcas não somam: vale a maior.", tip: "Abra a luta com ela no alvo prioritário: todo o grupo aproveita o dano extra; chefes sofrem só metade do bônus." },
  "Golpe Cruzado": { desc: "Avanço curto com dois golpes seguidos; o segundo é crítico garantido, também contra jogadores.", tip: "Para perseguir e fechar um alvo isolado, sem substituir a Investida." },
  "Grito de Guerra": { desc: "Provoca os monstros próximos: eles passam a atacar você (não afeta jogadores).", tip: "Segure o aggro do grupo sem gastar a defesa." },
  "Olhar Aterrador": { desc: "Um olhar de pavor: os inimigos ao redor, jogadores inclusive, ficam lentos e baixam a guarda (recebem mais dano).", tip: "Para escapar ou segurar um grupo perto dos aliados. Lentidão e marca não somam com as de outras fontes: vale a maior." },
  "Foco de Batalha": { desc: "Seu ataque básico fica bem mais rápido por alguns segundos.", tip: "A opção de dano contínuo só para você: use e siga com ataques básicos." },
  "Muralha Inabalável": { desc: "Você e os aliados próximos recebem menos dano por alguns segundos.", tip: "Use antes de um golpe forte do chefe." },
  "Fúria Sanguinária": { desc: "Você causa mais dano por alguns segundos, mas paga com parte da própria vida. Não inicia se, depois do custo, faltar margem de vida para reagir (nunca mata).", tip: "Só com vida de sobra; boa com cura por perto." },
  "Salto Sísmico": { desc: "Pula até o ponto mirado e o impacto causa dano em área e deixa os inimigos lentos, sem atordoar.", tip: "Entre no meio dos inimigos ou fuja para longe." },
  "Passada Veloz": { desc: "Você corre mais rápido por alguns segundos.", tip: "Para alcançar um alvo ou sair de uma área." },
  "Pisão Repulsor": { desc: "Pisa no chão e empurra para longe quem está colado em você, com dano leve. Vale em jogadores, mas empurrões seguidos perdem alcance.", tip: "Abra espaço para respirar, proteja um aliado ou jogue os inimigos para dentro das Correntes." },
  "Brado de Guerra": { desc: "Você e os aliados próximos causam mais dano por alguns segundos. Não soma com a Aura de Coragem: vale o maior bônus.", tip: "Grite quando o grupo for entrar junto na luta." },
  "Sede de Combate": { desc: "Sua Fúria volta mais rápido enquanto você mantém a pressão.", tip: "Ative antes de uma sequência longa contra um chefe ou duelista." },
  "Chamado do Vigia": { desc: "Você e os aliados próximos se movem mais rápido por um breve período.", tip: "Aproxime o grupo do alvo ou saia de uma área perigosa." },
  "Corte Voraz": { desc: "Golpeia os inimigos próximos e recupera vida ao atingir pelo menos um alvo.", tip: "Entre em combate para causar dano e sustentar a própria vida." },
  "Ponto de Reunião": { desc: "Marca uma área no chão que devolve recurso aos aliados que permanecerem nela.", tip: "Coloque onde sua equipe vai lutar; você também aproveita o efeito." },
  "Caçada Sangrenta": { desc: "Avança contra os inimigos na direção escolhida e causa dano no caminho.", tip: "Alcance um alvo que tenta escapar ou atravesse um grupo de monstros." },
  "Retirada Tática": { desc: "Solta raízes e permite correr mais rápido por um curto período.", tip: "Abra distância para voltar a escolher o momento de atacar." },
  // Comum a todas as classes (padrão do peitoral)
  "Cura de Emergência": { desc: "Canaliza: cura você em pulsos por alguns segundos. Dá para andar, mas bem devagar. Acaba se você atacar, usar outra skill, for atordoado ou puxado.", tip: "Receber dano não interrompe: use para sair de perto andando enquanto se cura." },
  // Arqueiro
  "Flecha": { desc: "Dispara uma flecha em linha reta.", tip: "Mantenha distância e atire entre as habilidades." },
  "Perfurar": { desc: "Flecha veloz que atravessa os inimigos da linha e os deixa vulneráveis, monstros ou jogadores: todo o grupo passa a causar mais dano neles. Vários Perfurar não se somam.", tip: "Abra a luta com ela: aliados e você aproveitam o dano extra. Alinhe os inimigos para acertar vários." },
  "Cilada": { desc: "Planta uma armadilha que arma depois de um instante e dispara quando um inimigo, monstro ou jogador, pisa nela: dano baixo e lentidão forte nos atingidos. Rouba parte da velocidade: quando pega alguém, você corre mais rápido por alguns segundos.", tip: "Antecipe o caminho do alvo e coloque a armadilha à frente dele, ou atrás de você ao recuar: quem pisar fica lento e você ganha velocidade para abrir distância." },
  "Chuva": { desc: "Chuva de flechas na área marcada, depois de um breve atraso. Ao acertar um monstro ou um jogador, seu ataque básico fica bem mais rápido por alguns segundos.", tip: "Recarga curta: use sempre que houver alvos juntos e siga com ataques básicos enquanto a velocidade está alta." },
  "Salva Final": { desc: "Saraivada gigante de flechas sobre a área marcada, de longo alcance e sem controle adicional.", tip: "Guarde para chefes e grupos cercados; o atraso é curto." },
  "Virote Explosivo": { desc: "Virote pesado da besta que explode ao acertar, ferindo todos em volta com dano alto. O primeiro monstro ou jogador na linha de tiro detona o virote.", tip: "Mire com cuidado: um alvo na frente do seu alvo bloqueia a trajetória. Ótimo para eliminar o alvo prioritário." },
  "Olhar de Águia": { desc: "Por alguns segundos você enxerga mais longe e acerta mais críticos com o ataque básico.", tip: "Ative antes de uma sequência de flechas." },
  "Marca do Caçador": { desc: "Flecha que marca o alvo: ele sofre mais dano de todas as fontes por alguns segundos.", tip: "Marque o chefe antes de o grupo abrir o dano; chefes sofrem só metade do bônus." },
  "Disparo de Aviso": { desc: "Flecha rápida numa área pequena marcada: atordoa por pouco quem for atingido. Em jogadores, atordoamentos seguidos perdem força.", tip: "Interrompe um inimigo que corre até você ou que conjura; chefes resistem." },
  "Tiro Certeiro": { desc: "Um único tiro muito veloz e de dano muito alto.", tip: "Guarde para o alvo mais valioso; não atravessa inimigos." },
  "Rajada Rápida": { desc: "Seu ataque básico fica muito mais rápido por alguns segundos.", tip: "Combine com Olhar de Águia para o máximo de dano contínuo." },
  "Cobertura de Folhas": { desc: "Um manto de folhas amortece os golpes: você recebe bem menos dano por poucos segundos. Só reduz dano; não esconde você nem concede furtividade.", tip: "Use ao ser focado, para ganhar tempo de se reposicionar." },
  "Rolamento Longo": { desc: "Rolamento longo com uma janela curta de invulnerabilidade durante o deslocamento.", tip: "Saia de cercos e atravesse a área de um golpe grande; a invulnerabilidade é curta, então escolha o instante." },
  "Passo Fantasma": { desc: "Solta as raízes que prendiam você e corre bem mais rápido por alguns segundos. Dá para usar mesmo enraizado.", tip: "Contra inimigos que enraízam: use para abrir distância e voltar a atirar. Não dá imunidade: um novo controle logo depois ainda pega você." },
  "Flecha de Rede": { desc: "Flecha com rede: dano leve e enraíza o primeiro alvo atingido. Em jogadores a raiz é mais curta e perde força se repetida.", tip: "Prenda quem corre até você e mire com precisão: erra se o alvo desviar. Chefes resistem." },
  "Estrepes": { desc: "Espalha estrepes por onde você passa por alguns segundos: monstros e jogadores que pisarem ficam lentos.", tip: "Corra em volta ou fuja em linha: o perseguidor atravessa o rastro." },
  "Armadilha Veloz": { desc: "Planta uma armadilha instantânea sob os seus pés: dano baixo e lentidão forte em quem pisar.", tip: "Plante ao recuar: o perseguidor pisa nela na hora." },
  "Fôlego do Caçador": { desc: "Reduz o dano recebido por um curto período.", tip: "Use quando precisar sobreviver sozinho enquanto se reposiciona." },
  "Respiração Precisa": { desc: "Seu Foco volta mais rápido por alguns segundos.", tip: "Prepare uma sequência de tiros contra chefes ou alvos isolados." },
  "Olho da Sombra": { desc: "Aumenta sua chance de acerto crítico por um breve período.", tip: "Ative antes de concentrar disparos no alvo prioritário." },
  "Avanço do Atirador": { desc: "Corre mais rápido e amplia o alcance dos ataques básicos por um período curto.", tip: "Mantenha distância enquanto pressiona o alvo." },
  // Clérigo
  "Raio": { desc: "Raio de luz sagrada em linha reta.", tip: "Ataque básico barato: ajuda a regenerar a mana entre curas." },
  "Cura em Área": { desc: "Cura todos os aliados em volta, devolve mana a você e dá um escudo leve (menos dano por alguns segundos).", tip: "Ótima para grupos. Para um aliado ferido, Cura Focada cura mais." },
  "Cura Focada": { desc: "Cura UM aliado. Cada uso nele soma um acúmulo (dura um tempo): cada acúmulo aumenta as suas curas nesse aliado.", tip: "É a alternativa ao Q de área (botão ⇄ ou tecla Z, fora de combate). Repita no mesmo aliado para acumular: ótima no tanque ou no alvo focado." },
  "Compressor de Ar": { desc: "Puxa os inimigos da área para o centro, causa dano e os atordoa. Em PvP, puxão e atordoamento contam como um só controle e enfraquecem se repetidos no mesmo alvo.", tip: "Puxe os inimigos e depois use Julgamento para acertar todos juntos." },
  "Julgamento": { desc: "Luz sagrada cai na área marcada, depois de um breve atraso: dano em área com recarga curta.", tip: "Pressão periódica: solte-o sempre que estiver pronto, entre as curas, e combine com o Compressor de Ar para acertar o grupo inteiro." },
  "Martelo Sagrado": { desc: "Um martelo de luz cai na área marcada: dano em área, e os aliados na área (você incluído) recebem como cura parte do dano que ele realmente causou a monstros ou jogadores.", tip: "Use no meio do grupo: causa dano e cura ao mesmo tempo. A cura tem teto por uso: encher a área de alvos não a multiplica sem fim." },
  "Bênção": { desc: "Aliados próximos recebem menos dano por um tempo. Não soma com outras proteções: vale a maior.", tip: "Use antes de um pulso ou de uma pancada em área." },
  "Prece de Mana": { desc: "Reza em silêncio e recupera a própria Mana do Clérigo, mesmo sem ninguém ferido.", tip: "Barata e com ganho líquido: use quando a Mana estiver baixa." },
  "Aura de Coragem": { desc: "Aliados próximos causam mais dano por um tempo. Não soma com o Brado de Guerra: vale o maior bônus.", tip: "Abra o combate com ela quando o grupo for atacar junto." },
  "Purificar": { desc: "Remove atordoamento e raízes de todos os aliados na área (você incluído) e cura um pouco.", tip: "Guarde para quando o grupo for controlado: responda logo ao atordoamento ou à raiz do inimigo." },
  "Escudo da Fé": { desc: "Uma barreira forte protege UM aliado (o selecionado ou o mais próximo da mira) por poucos segundos.", tip: "Ótimo no tanque antes de um golpe forte, ou no aliado que os inimigos estão focando." },
  "Prece Rápida": { desc: "Cura focada instantânea em UM aliado, com recarga curta.", tip: "Para emergências em um só alvo." },
  "Passo Sagrado": { desc: "Avança rapidamente até o aliado mais perto da mira. Sem aliado por perto, avança só um trecho curto na direção da mira.", tip: "Chegue a quem precisa de cura sem perder tempo." },
  "Pés Alados": { desc: "Você e os aliados próximos andam mais rápido por um tempo.", tip: "Para engajar ou retirar o grupo inteiro." },
  "Âncora Santa": { desc: "Só você: fica imune a atordoamento, raiz e puxada por um instante (lentidão ainda vale). Não protege os aliados.", tip: "Use quando o inimigo for prender você, para continuar curando o grupo." },
  "Elo de Fé": { desc: "Cria uma área no chão que devolve recurso aos aliados que permanecerem nela.", tip: "Mantenha a equipe perto da área durante uma luta prolongada." },
  "Fervor Penitente": { desc: "Você causa mais dano sagrado por um curto período.", tip: "Use na rotação de dano quando não houver uma cura urgente." },
  "Luz Serena": { desc: "Cura e protege levemente os aliados próximos.", tip: "Use para sustentar o grupo entre as curas maiores." },
  "Passo Peregrino": { desc: "Você corre um pouco mais rápido e regenera Mana por um período.", tip: "Reposicione-se enquanto prepara a próxima cura." },
  "Ímpeto Penitente": { desc: "Você corre mais rápido e causa mais dano por um breve período.", tip: "Acompanhe o alvo sem perder a pressão ofensiva." },
  "Luz Divina": { desc: "Grande cura em todos os aliados num raio amplo, com escudo curto e purificação (sai de atordoamento e raízes).", tip: "Reserve para momentos críticos, como o pulso sombrio dos chefes." },
  // Mago
  "Dardo Arcano": { desc: "Dardo arcano em linha reta.", tip: "Ataque básico: regenere mana com ele entre as magias." },
  "Bola de Fogo": { desc: "Projétil que explode ao acertar, ferindo uma área, e lentifica quem for atingido (monstros e jogadores).", tip: "Dano em área com controle básico: use para abrir caminho antes de Relâmpago ou para segurar quem foge." },
  "Relâmpago": { desc: "Raio cai numa área pequena quase na hora (aviso curto) e atordoa por pouco quem é atingido. Contra jogadores, atordoamentos seguidos duram cada vez menos.", tip: "Interrompe conjurações e canalizações: use quando o alvo estiver parado ou chegando perto." },
  "Chuva de Fogo": { desc: "Chuva de chamas em área ampla, depois de um atraso: dano no impacto e o chão fica em brasa por alguns segundos, queimando quem ficar dentro. Não enraíza.", tip: "Controla espaço por permanência: jogue onde o grupo precisa segurar ou onde os inimigos vão passar; quem sai da zona para de queimar." },
  "Meteoro": { desc: "Um meteoro desaba na área marcada depois de um atraso bem visível: é o maior dano em área do Mago e enraíza quem for atingido (contra jogadores, por menos tempo).", tip: "Telegrafado: use sobre quem não pode fugir (preso, canalizando ou sem mobilidade); chefes e jogadores resistem ao controle." },
  "Raio em Cadeia": { desc: "Raio que acerta o alvo mais perto da mira (monstro ou jogador inimigo) e salta para os vizinhos: cada salto causa menos dano que o anterior.", tip: "Ótimo contra grupos juntos; chefes sozinhos só levam um golpe." },
  "Concentração": { desc: "Sua mana volta muito mais rápido por alguns segundos.", tip: "Use antes de uma sequência de magias caras." },
  "Barreira Arcana": { desc: "Uma barreira arcana reduz o dano que você recebe por alguns segundos.", tip: "Ative ao ver o aviso vermelho de um golpe forte." },
  "Mente Clara": { desc: "As recargas das skills que você usar nos próximos segundos ficam menores. Não encurta uma recarga que já está correndo, e a E não volta antes de a janela acabar.", tip: "Abra com ela e solte as skills em sequência; ativá-la com a E em recarga não a adianta." },
  "Nova Arcana": { desc: "Explosão ao seu redor: dano e empurrão nos inimigos, inclusive jogadores (chefes não são empurrados; empurrões seguidos no mesmo jogador perdem alcance).", tip: "Saída de emergência quando cercado; depois use Piscar para fugir." },
  "Escudo de Gelo": { desc: "Absorve uma boa quantidade de dano por alguns segundos e deixa lento o inimigo que te acerta.", tip: "Quem bate fica lento: dá tempo de recuar e conjurar." },
  "Duplo Arcano": { desc: "A próxima skill de ataque que você usar (a tempo) sai de novo logo depois, só repetindo o dano: a cópia não repete atordoamento, raiz, lentidão, quebra de armadura, cura nem zona, e contra jogadores causa menos dano. O ataque básico não conta.", tip: "Combine com Meteoro, Raio em Cadeia ou Chuva de Fogo para um pico de dano preparado." },
  "Piscar": { desc: "Teleporte curto na direção da mira; para antes de paredes e obstáculos e não funciona enraizado.", tip: "Mire para onde quer ir; enraizado, o Piscar não sai e não gasta mana." },
  "Rastro Gélido": { desc: "Por alguns segundos, o chão por onde você passa lentifica quem pisar (monstros e jogadores).", tip: "Corra em volta dos inimigos para segurar a perseguição." },
  "Impulso Arcano": { desc: "Você anda mais rápido por alguns segundos.", tip: "Para reposicionar ou fugir; combina com Rastro Gélido." },
  "Chama Interior": { desc: "Aumenta o dano das suas magias por um curto período.", tip: "Ative antes de uma sequência de fogo contra monstros ou jogadores." },
  "Círculo de Mana": { desc: "Cria uma área no chão que recupera recurso para você e aliados que ficarem dentro.", tip: "Coloque onde o grupo vai permanecer; em solo, lute dentro do círculo." },
  "Vento Glacial": { desc: "Uma onda de frio fere e lentifica os inimigos próximos.", tip: "Segure perseguidores e ganhe espaço para conjurar." },
  "Passo de Brasas": { desc: "Você se move mais rápido e aumenta o dano das magias por um breve período.", tip: "Reposicione-se enquanto prepara uma abertura ofensiva." },
  "Passo de Fluxo": { desc: "Você se move mais rápido e regenera Mana por um breve período.", tip: "Recue e recupere fôlego antes da próxima sequência de magias." },
};

/** Texto de cada variação (C2.2): chave = id da variação em variacoes.ts. */
export const VARIACAO_TEXT: Record<string, string> = {
  w_inv_pesada: "Golpe mais forte no caminho (+2 de dano).",
  w_inv_veloz: "Recarga menor: a investida volta mais cedo.",
  w_inv_atord: "Quem é atingido fica atordoado por mais tempo.",
  w_cor_gelo: "As correntes também deixam os inimigos lentos por mais tempo.",
  w_cor_pesada: "Correntes que machucam mais (+2 de dano).",
  w_cor_longa: "Os inimigos ficam enraizados por mais tempo.",
  w_col_sismo: "O impacto cobre uma área maior.",
  w_col_pesado: "Um colosso mais pesado (+8 de dano).",
  w_col_agil: "Recarga menor: o colosso cai de novo mais cedo.",
  w_red_amplo: "O giro alcança uma área maior.",
  w_red_cortante: "Lâmina mais afiada (+4 de dano).",
  w_red_veloz: "Recarga menor: o Redemoinho volta mais cedo.",
  w_sen_pesada: "Selo mais forte (+4 de dano).",
  w_sen_duradoura: "A marca de vulnerabilidade dura mais tempo.",
  w_sen_veloz: "Recarga menor: a Sentença volta mais cedo.",
  w_cru_pesado: "Golpes mais fortes (+3 de dano em cada).",
  w_cru_amplo: "Os golpes alcançam uma faixa mais larga.",
  w_cru_veloz: "Recarga menor: o Golpe Cruzado volta mais cedo.",
  a_per_gelada: "A flecha deixa os inimigos atingidos mais lentos (20% por 2 s).",
  a_per_pesada: "Flecha mais forte (+3 de dano).",
  a_per_veloz: "Recarga menor: você atira Perfurar mais vezes.",
  a_cil_explosiva: "A armadilha explode com mais força numa área um pouco maior.",
  a_cil_duradoura: "A armadilha dura mais tempo no chão.",
  a_cil_dupla: "Você pode manter uma armadilha a mais ativa ao mesmo tempo.",
  a_chu_densa: "A chuva cobre uma área maior.",
  a_chu_certeira: "Flechas mais fortes (+3 de dano).",
  a_chu_frenetica: "O ataque básico fica um pouco mais rápido, e por mais tempo, depois de acertar.",
  a_sal_pesada: "Saraivada mais forte (+5 de dano).",
  a_sal_ampla: "A saraivada cobre uma área maior.",
  a_sal_rapida: "Recarga menor: a Salva Final volta mais cedo.",
  a_vir_pesado: "Virote mais forte (+5 de dano).",
  a_vir_estilhaco: "A explosão do virote cobre uma área um pouco maior.",
  a_vir_agil: "Recarga menor: o Virote Explosivo volta mais cedo.",
  c_cur_abencoada: "Cura em Área mais forte (+4). Não vale para a Cura Focada.",
  c_cur_serena: "Os curados pela Cura em Área recebem menos dano por mais tempo. Não vale para a Cura Focada.",
  c_cur_ampla: "A Cura em Área alcança uma área maior. Não vale para a Cura Focada.",
  c_com_firme: "Puxa os inimigos de uma área maior.",
  c_com_atord: "Atordoa por mais tempo.",
  c_com_rapido: "Recarga menor: o Compressor volta mais cedo.",
  c_jul_sagrado: "Julgamento mais forte (+5 de dano).",
  c_jul_amplo: "O Julgamento cai numa área um pouco maior (+0,8 tile).",
  c_jul_veloz: "Recarga menor: o Julgamento volta mais cedo.",
  c_luz_abundante: "A Luz Divina cura mais (+16).",
  c_luz_protetora: "O escudo da Luz Divina protege um pouco mais e dura mais (não soma com outras proteções).",
  c_luz_breve: "Recarga menor (-10 s): a Luz Divina volta mais cedo.",
  c_mar_pesado: "Martelo mais forte (+6 de dano); a cura dos aliados acompanha o dano causado.",
  c_mar_piedoso: "Os aliados na área recebem mais cura do dano causado (+10 pontos percentuais).",
  c_mar_veloz: "Recarga menor: o Martelo volta mais cedo.",
  m_bol_chama: "A Bola de Fogo gasta menos mana (-6).",
  m_bol_pesada: "Bola de fogo mais forte (+4 de dano).",
  m_bol_veloz: "Recarga menor: a Bola de Fogo volta mais cedo.",
  m_rel_longo: "Atordoa por mais tempo.",
  m_rel_concentrado: "Raio mais forte (+4 de dano).",
  m_rel_veloz: "Recarga menor: o Relâmpago volta mais cedo.",
  m_chu_persistente: "A Chuva de Fogo gasta menos mana (-8). (O id antigo \"persistente\" é mantido por compatibilidade com escolhas salvas.)",
  m_chu_ampla: "As chamas e a zona de fogo cobrem uma área maior.",
  m_chu_ardente: "Chamas mais fortes (+5 de dano no impacto e +4 na zona de fogo).",
  m_met_pesado: "Meteoro mais forte (+10 de dano).",
  m_met_gelido: "O meteoro enraíza por mais tempo (+1,5 s nos monstros; em jogadores, até 2 s).",
  m_met_veloz: "Recarga menor: o Meteoro volta mais cedo.",
  m_cad_longa: "Os saltos do raio alcançam alvos mais distantes (+1 tile).",
  m_cad_forte: "Raio mais forte (+4 de dano no primeiro alvo; os saltos mantêm a proporção).",
  m_cad_veloz: "Recarga menor: o Raio em Cadeia volta mais cedo (-6 s).",
};

const TYPE: Partial<Record<ActionKind, string>> = {
  melee: "Dano", ring: "Dano", dashHit: "Dano e controle", tauntBuff: "Defesa", reflectBuff: "Defesa e controle", dodge: "Movimento", selfBuff: "Reforço",
  projectile: "Dano", blast: "Dano em área", trap: "Dano e armadilha", rain: "Dano em área", pull: "Controle",
  healAoe: "Cura", healFocus: "Cura", emberBuff: "Reforço", revive: "Ressurreição", support: "Suporte", dashAlly: "Movimento",
  channel: "Cura canalizada", nova: "Dano e empurrão", trail: "Controle (rastro)", chain: "Dano em cadeia", blink: "Movimento", resourceField: "Recuperação de recurso",
};
const f = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export interface SkillTooltipData { name: string; key: string; type: string; stats: string[]; desc: string; tip: string }

/** Monta os dados do balão a partir da ActionDef (números reais) e do texto acima. */
export function skillTooltip(d: ActionDef, resourceName: string): SkillTooltipData {
  const s: string[] = [];
  const type = d.rootS || d.stunS ? (d.dmg ? "Dano e controle" : "Controle") : TYPE[d.kind] ?? "Habilidade";
  if (d.dmg) s.push(`Dano base: ${d.dmg}`);
  if (d.zoneDmg && d.zoneS) s.push(`Zona de fogo: até ${f(d.zoneDmg)} de dano em ${f(d.zoneS)} s (a cada 1 s, em quem ficar dentro)`);
  if (d.chainFalloff && d.dmg && d.chainJumps) s.push(`Dano por alvo: ${Array.from({ length: d.chainJumps }, (_, i) => Math.round(d.dmg! * d.chainFalloff! ** i)).join(" / ")}`);
  if (d.heal) s.push(d.kind === "channel" ? `Cura: ${d.heal} ao longo de ${f(d.buffS ?? 0)} s (em pulsos)` : `Cura: ${d.heal}`);
  if (d.heal && (d.kind === "healAoe" || d.kind === "healFocus")) s.push(`Em duelo (sozinho contra 1 ou 2 jogadores), a cura sobre você vale ${Math.round(CURA_PROPRIA_DUELO_MULT * 100)}%; a de aliados não muda`);
  if (d.channelSlowPct) s.push(`Canalizando: anda ${d.channelSlowPct}% mais devagar`);
  if (d.radius && d.kind !== "projectile" && d.kind !== "blast") s.push(d.kind === "support" && d.radius < 1 ? "Alvo: só você" : `Raio: ${f(d.radius)} tiles`); // reforço de raio mínimo (Prece de Mana, Âncora Santa) não é aura de grupo
  if (d.blast) s.push(`Explosão: ${f(d.blast)} tiles`);
  if (d.range) s.push(`Alcance: ${f(d.range)} tiles`);
  if (d.placeRange) s.push(`Alcance de mira: ${f(d.placeRange)} tiles`);
  if (d.dash && d.kind === "dashHit") s.push(`Avanço: ${f(d.dash)} tiles`);
  if (d.dash && d.kind === "dashAlly") s.push(`Avanço: até ${f(d.dash)} tiles rumo a um aliado` + (d.dashFree ? `; sem aliado, ${f(d.dashFree)} tiles até a mira` : ""));
  if (d.stunS) s.push(`Atordoa: ${f(d.stunS)} s`);
  if (d.rootS) s.push(d.rootS > RAIZ_MAX_PVP_S ? `Enraíza: ${f(d.rootS)} s (até ${f(RAIZ_MAX_PVP_S)} s em jogadores)` : `Enraíza: ${f(d.rootS)} s`);
  if (d.rootS && d.rootPvpS) s.push(`Contra jogadores: enraíza no máximo ${f(Math.min(d.rootS, d.rootPvpS))} s`);
  if (d.buffS && d.kind !== "channel") s.push(`Duração: ${f(d.buffS)} s`);
  if (d.reduction) s.push(`Dano recebido: -${Math.round(d.reduction * 100)}%`);
  if (d.reflect) s.push(`Reflete: ${Math.round(d.reflect * 100)}% do dano`);
  if (d.tauntRadius) s.push(`Provoca monstros em ${f(d.tauntRadius)} tiles por ${f(d.tauntS ?? 0)} s`);
  if (d.invulnS) s.push(`Invulnerável: ${f(d.invulnS)} s`);
  if (d.dash && d.kind === "dodge") s.push(`Distância: ${f(d.dash)} tiles`);
  if (d.lifeS) s.push(`Dura ${f(d.lifeS)} s (até ${d.maxActive ?? 1} ativas)`);
  if (d.armS && d.kind === "trap") s.push(`Arma em ${f(d.armS)} s`);
  if (d.pierce) s.push("Atravessa inimigos");
  if (d.knock) s.push(`Empurra: ${f(d.knock)} tiles`);
  if (d.shredPct) s.push(`Quebra armadura: +${d.shredPct}% de dano recebido por ${f(d.shredS ?? 0)} s${d.shredPvpPct !== undefined && d.shredPvpPct !== d.shredPct ? ` (em jogadores: +${d.shredPvpPct}%)` : ""}`);
  if (d.slowPct) s.push(`Lentidão: -${d.slowPct}% por ${f(d.slowS ?? 3)} s${d.rootS ? " (começa quando a raiz acaba)" : ""}`);
  if (d.stealSpeedPct) s.push(`Rouba velocidade: você corre +${d.stealSpeedPct}% por ${f(d.stealSpeedS ?? 0)} s`);
  if (d.hasteAtkPct && d.kind !== "selfBuff") s.push(`Ao acertar: ataque básico +${d.hasteAtkPct}% mais rápido por ${f(d.hasteS ?? 0)} s`);
  if (d.selfHeal) s.push(`Cura ao usar: ${d.selfHeal}`);
  if (d.hitHeal) s.push(`Cura por golpe que acerta: ${d.hitHeal}`);
  if (d.chainJumps) s.push(`Atinge até ${d.chainJumps} alvos (salta entre eles)`);
  if (d.manaRegenPct) s.push(`Regeneração de ${resourceName}: +${d.manaRegenPct}% por ${f(d.buffS ?? 0)} s`);
  if (d.cdrPct) s.push(`Recargas das suas skills: -${d.cdrPct}% por ${f(d.buffS ?? 0)} s`);
  if (d.absorb) s.push(`Absorve ${d.absorb} de dano por ${f(d.buffS ?? 0)} s`);
  if (d.doubleS) s.push(`A próxima skill de ataque sai 2 vezes (vale ${f(d.doubleS)} s)`);
  if (d.manaGain) s.push(d.kind === "resourceField" ? `Recupera ${d.manaGain} de recurso por segundo para cada aliado dentro da área` : d.kind === "support" ? `Recupera ${d.manaGain} de ${resourceName} para você, mesmo sem ninguém ferido` : `Devolve ${d.manaGain} de ${resourceName} ao curar`);
  if (d.guardPct) s.push(d.heal || d.kind === "healAoe" ? `Aliados curados: -${d.guardPct}% de dano recebido por ${f(d.guardS ?? 0)} s` : d.kind === "selfBuff" ? `Dano recebido: -${d.guardPct}% por ${f(d.guardS ?? 0)} s` : d.kind === "support" ? `Aliados na área: -${d.guardPct}% de dano recebido por ${f(d.guardS ?? 0)} s (vale a maior proteção, sem soma)` : `Aliado protegido: -${d.guardPct}% de dano recebido por ${f(d.guardS ?? 0)} s`);
  if (d.stackMax) s.push(`Acúmulos no aliado: até ${d.stackMax}, +${d.stackPct ?? 0}% nas curas do Clérigo cada, por ${f(d.stackS ?? 0)} s`);
  if (d.allyHealPct) s.push(`Cura os aliados na área por ${d.allyHealPct}% do dano realmente causado a monstros ou jogadores`);
  if (d.allyHealPct && d.allyHealTargets) s.push(`Teto por uso: conta o dano de até ${d.allyHealTargets} alvos`);
  if (d.moveHastePct) s.push(`Velocidade de movimento: +${d.moveHastePct}% por ${f(d.buffS ?? 0)} s`);
  if (d.selfDmgPct) s.push(`Seu dano: +${d.selfDmgPct}% por ${f(d.selfDmgS ?? 0)} s`);
  if (d.hpCostPct) s.push(`Custa ${d.hpCostPct}% da vida máxima${d.hpKeepPct ? `; só inicia se sobrar ${d.hpKeepPct}% da vida` : ""}`);
  if (d.twinCrit) s.push("Dois golpes iguais (o dano vale por golpe): o 2º é crítico garantido");
  if (d.dmgPct && d.kind === "support") s.push(`Aliados: +${d.dmgPct}% de dano por ${f(d.buffS ?? 0)} s (vale o maior bônus de grupo, sem soma)`);
  if (d.speedPct) s.push(`Aliados: +${d.speedPct}% de velocidade por ${f(d.speedS ?? 0)} s`);
  if (d.ccImmuneS) s.push(`Imune a atordoamento, raiz e puxada por ${f(d.ccImmuneS)} s${d.kind === "support" && (d.radius ?? 0) < 1 ? " (só você)" : ""}`);
  if (d.cleanse) s.push(d.kind === "healAoe" ? "Purifica: tira atordoamento e raízes dos aliados curados" : d.kind === "support" ? "Purifica: tira atordoamento e raízes de todos os aliados na área" : "Purifica: livra você das raízes");
  if (d.critPct) s.push(`Crítico: +${d.critPct}% por ${f(d.critS ?? 0)} s`);
  if (d.rangePct) s.push(`Alcance do ataque básico: +${d.rangePct}%`);
  if (d.hasteAtkPct && d.kind === "selfBuff") s.push(`Ataque básico +${d.hasteAtkPct}% mais rápido por ${f(d.hasteS ?? 0)} s`);
  s.push(d.cost ? `Custo: ${d.cost} de ${resourceName}` : "Sem custo");
  s.push(`Recarga: ${f(d.cd)} s`);
  const t = SKILL_TEXT[d.name] ?? { desc: "", tip: "" };
  return { name: d.name, key: d.key, type, stats: s, desc: t.desc, tip: t.tip };
}
