import type { Golpe } from "@frixep/shared";
import type { XpProfissoes, XpProficiencia } from "@frixep/shared";
import { Schema, MapSchema, type } from "@colyseus/schema";
import { SPAWN, CLASS_DEFS, SKELETON, emptyBonuses, historicoCcVazio, type HistoricoCc, type GearBonuses } from "@frixep/shared";
import { emptyInventory, type Inventory } from "../game/inventory.js";
import type { Vault } from "../game/vault.js";
import type { QuestMap } from "../game/quests.js";

export class Player extends Schema {
  atGate = false; // na cidade: já está dentro do raio do portão (o mapa-mundo abre uma vez por entrada)
  @type("number") x = SPAWN.x;
  @type("number") y = SPAWN.y;
  @type("number") face = 0; // ângulo (rad) no espaço da grade
  name = ""; // NÃO sincronizado: cada cliente recebe por Evt.Nomes só o que pode ver (nome oculto no PvP)
  @type("number") hp = CLASS_DEFS.warrior.maxHp;
  @type("number") maxHp = CLASS_DEFS.warrior.maxHp;
  @type("boolean") dead = false;
  @type("number") rise = -1; // caído: -1 = morte por jogador (contagem fixa); 0..1 = progresso para se levantar (queda no PvE)
  @type("string") cls = "warrior";
  @type("boolean") shield = false; // bolha de proteção da chegada (imune a dano): os outros jogadores veem a bolha
  @type("boolean") buff = false; // Escudo Refletor ativo (mitigação)
  @type("boolean") ember = false; // Brasa do Clérigo ativa
  @type("boolean") reflect = false; // Escudo Refletor do Guerreiro ativo
  @type("number") healStacks = 0; // acúmulos de Cura Focada NESTE jogador (0 a 3): a UI mostra o número
  @type("number") healStackS = 0; // segundos restantes dos acúmulos (0 = sem acúmulo); o cliente conta daí
  @type("number") qMode = 0; // Clérigo: 0 = Q cura em área, 1 = Q cura focada
  @type("string") variacoes = "{}"; // C2.2: escolha de variação por habilidade (JSON: slot -> id); "{}" = todas na base
  @type("string") slotEsc = "{}"; // Fase 2A: opção escolhida (0–2) da skill de cada peça (JSON { d, r, f }); "{}" = primeira de todas
  @type("string") talentos = "{}"; // C2.3: ranks gastos por talento (JSON: id -> ranks); "{}" = nenhum
  @type("number") talentosResets = 0; // C2.3: quantos resets pagos (o custo do próximo é 50 × (resets + 1))
  @type("string") loadouts = "{}"; // C2.4: até 3 builds (JSON: ativo + slots com nome, variações e talentos); o cliente lê com limparLoadouts
  @type("number") autoPotAt = 0; // auto-poção: bebe sozinho com a vida até este % (0 = desligada; passo 5, máximo 90)
  @type("number") mana = 0; // recurso da classe (inteiro, para a HUD)
  @type("number") maxMana = 0;
  @type("number") poder = 0; // poder total (shared/poder.ts): o servidor calcula; o cliente mostra e só previsualiza
  @type("number") level = 1;
  @type("number") xp = 0;
  @type("boolean") pvp = false; // modo PvP ativo (só entre quem também está nele)
  @type("number") pvpChan = 0; // canalização: 0 nenhuma, 1 entrando, 2 saindo (o cliente conta os segundos)
  @type("boolean") stunned = false; // atordoado (PvP): não age nem anda (o cliente mostra estrelas)
  @type("boolean") rooted = false; // enraizado (PvP): não anda (o cliente mostra correntes)
  @type("string") party = ""; // id do grupo ("" = sem grupo); o cliente marca a placa de quem é do seu grupo
  @type("string") weaponRarity = ""; // raridade da arma equipada ("" = sem arma): o cliente desenha o brilho público no personagem
  @type("string") look = ""; // aparência pública (shared/look.ts): corpo.cabelo + visual:raridade de cada peça; derivada no servidor, sem refino/afixos/nível
  @type("boolean") gm = false; // Modo Deus ligado (só conta admin): o cliente de admin mostra a marca [GM]
  @type("boolean") gmInvis = false; // Modo Deus: invisível (o cliente comum esconde; monstros e jogadores não o alcançam)
  @type("boolean") gmInvuln = false; // Modo Deus: invulnerável
  @type("number") gmVel = 1; // Modo Deus: multiplicador de velocidade (1 = normal)
  gmUsado = false; // só no servidor: o personagem já usou moedas, item ou XP do Modo Deus (marca permanente; isola da economia em produção)

  // --- só no servidor (não sincronizado) ---
  charId = ""; // linha em `characters`
  dirty = false; // progresso ainda não salvo
  invDirty = false; // inventário ainda não salvo
  vault: Vault | null = null; // baú pessoal (carregado do banco na primeira abertura)
  vaultDirty = false; // baú ainda não salvo
  vaultBusy = false; // operação do baú em andamento
  inv: Inventory = emptyInventory();
  potionCdUntil = 0;
  gear: GearBonuses = emptyBonuses(); // bônus e kit do equipamento (recalculado ao equipar, subir de nível etc.)
  fullNoticeAt = 0; // aviso de "mochila cheia" com intervalo
  manaF = 0; // valor exato (com fração); `mana` é o arredondado que vai para o cliente
  emberUntil = 0;
  emberPct = 0;
  saveChain: Promise<void> = Promise.resolve(); // salvamentos do mesmo jogador rodam em fila (dado velho não sobrescreve novo)
  tx = SPAWN.x;
  ty = SPAWN.y;
  cdUntil: Record<string, number> = {};
  /** comando guardado por um instante (durante esquiva/investida ou a poucos ms do fim da recarga): sai assim que puder */
  queued: { a: string; key?: string; ax: number; ay: number; until: number } | null = null;
  furiaUntil = 0; furiaPct = 0; // Fúria Sanguinária: bônus de dano próprio
  speedUntil = 0; speedPct = 0; // +% de velocidade de movimento (Pés Alados), relógio da simulação
  slowUntil = 0; slowPct = 0; // lentidão sofrida (PvP): anda -slowPct% até slowUntil (maior efeito ativo, teto LENTIDAO_TETO_PCT)
  shredUntil = 0; shredPct = 0; // quebra de armadura/vulnerabilidade sofrida (PvP): recebe +shredPct% de dano (fração) até shredUntil
  ccHist: HistoricoCc = historicoCcVazio(); // resistência progressiva a controle (shared/efeitos.ts)
  ccImmuneUntil = 0; // imune a atordoamento/raiz/puxada até este instante (Âncora Santa)
  hasteUntil = 0; // bônus temporário de velocidade de ataque (Chuva)
  hastePct = 0;
  // buffs do Mago (Fase 2B; só no servidor)
  manaRegenUntil = 0; manaRegenPct = 0; // Concentração
  cdrBuffUntil = 0; cdrBuffPct = 0; // Mente Clara
  barrierHp = 0; barrierUntil = 0; barrierReadyAt = 0; // Barreira Inicial (afixo): escudo, fim dele e quando pode recarregar
  absorbUntil = 0; absorb = 0; absorbSlowPct = 0; // Escudo de Gelo: pontos absorvidos e lentidão em quem bate
  canalUntil = 0; canalSlowPct = 0; // Cura de Emergência (canalizada): até quando canaliza e lentidão de movimento enquanto isso
  doubleUntil = 0; // Duplo Arcano: a próxima skill sai duas vezes até este instante
  moveHasteUntil = 0; moveHastePct = 0; // Impulso Arcano
  critUntil = 0; // Olhar de Águia: +crítico e +alcance do ataque básico até este instante
  critBonus = 0; // pontos de chance de crítico (0–100)
  rangeBonus = 0; // fração extra de alcance do ataque básico
  atkSpeed = 1; // velocidade de ataque (1 = normal): o intervalo do ataque básico é cd / atkSpeed (itens e buffs futuros)
  dashVx = 0;
  dashVy = 0;
  dashLeft = 0;
  invulnUntil = 0;
  dodgeUntil = 0; // i-frames da esquiva: não valem contra o ataque básico
  shieldPending = false; // bolha já ativa, mas ainda sem contar: o cliente está carregando (começa em Msg.Ready)
  shieldUntil = 0; // fim da bolha (relógio da simulação); com shieldPending vale como o prazo máximo da espera
  buffUntil = 0;
  buffRed = 0; // redução de dano do buff ativo (Escudo Refletor)
  reflectUntil = 0;
  reflectPct = 0; // fração do dano dos inimigos que volta a eles
  hurtAt = -1e9; // último dano RECEBIDO (o PvP só canaliza depois de PVP_NO_DAMAGE_S sem apanhar)
  healStackUntil = 0; // fim dos acúmulos de Cura Focada (relógio da simulação); depois zera
  healStackPct = 0; // +% por acúmulo nas curas do Clérigo neste jogador (vem do efeito "stacks")
  guardUntil = 0; // escudo leve da cura (Cura em Área / Luz Divina) até este instante: só para a UI (a mitigação usa buffUntil)
  provokeUntil = 0; // Provocação do Guerreiro (Escudo Refletor) até este instante: só para a UI de buffs
  buffSig = ""; // assinatura da lista de buffs já enviada ao dono (muda = manda já)
  buffSentAt = -1e9; // último envio da lista de buffs (com buffs ativos, manda de 1 em 1 s para o tempo ficar certo)
  deadUntil = 0;
  queda = 0; // progresso (0..1) de quem caiu para um inimigo
  quedaPve = false; // a queda atual veio de inimigo: levanta no lugar em vez de voltar à cidade
  marketBusy = false; // uma operação do mercado está gravando: a mochila não muda por outros caminhos até acabar
  trading = false; // numa troca: a mochila fica travada (nada se move) até fechar a janela
  dropAt = 0; // último item solto no chão (limite de frequência)
  traveling = false; // travessia aprovada: o jogador não age nem é alvo até sair da sala
  pvpChanUntil = 0; // fim da canalização (relógio da simulação)
  retornoChan = false; // canalizando o retorno à cidade (T); só no servidor
  retornoChanUntil = 0; // fim da canalização do retorno (relógio da simulação)
  stunUntil = 0; // atordoado até este instante (Investida, Chuva, Compressor de Ar...)
  rootUntil = 0; // enraizado até este instante (Correntes)
  pullUntil = 0; // puxado pelo Compressor de Ar até este instante
  pullX = 0; // ponto para onde é puxado
  pullY = 0;
  travelNoteAt = -1e9; // último aviso "em combate" ao tentar atravessar (para não repetir a cada tick)
  mapaAt = -1e9; // quando o mapa-mundo do portão abriu (a escolha vale por 30 s, perto do portão)
  travelOkAt = 0; // chegou por um portal: só atravessa de novo a partir deste instante (TRAVEL_COOLDOWN_S)
  combatAt = -1e9; // último instante em que causou ou recebeu dano (a regeneração de vida espera PLAYER_REGEN_DELAY_S)
  regenAcc = 0; // fração de vida regenerada ainda não aplicada (hp é inteiro)
  quests: QuestMap = new Map(); // quests do personagem (C1.1): carregadas do banco ao entrar
  questDirty = new Set<string>(); // quests alteradas ainda não gravadas
  profXp: XpProfissoes = {}; // XP das profissões de coleta: carregado do banco ao entrar
  profDirty = false;
  prof: XpProficiencia = {}; // XP de proficiência por chave de item (arma, secundária, peça): carregado do banco ao entrar
  proficienciaDirty = false;

}

export type EnemyState = "idle" | "chase" | "windup" | "recover" | "evade" | "dead";

export class Enemy extends Schema {
  @type("string") kind = "skeleton";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") face = 0;
  @type("number") hp = SKELETON.maxHp;
  @type("number") maxHp = SKELETON.maxHp;
  @type("number") trainingTotal = 0; // dano ou cura acumulados desde o último reset
  @type("string") st: EnemyState = "idle";
  @type("number") level = 1;
  @type("boolean") stunned = false; // atordoado: não age (o cliente mostra estrelas)
  @type("boolean") rooted = false; // enraizado: não anda (o cliente mostra raízes/correntes)
  @type("boolean") shredded = false; // armadura quebrada: recebe mais dano (o cliente mostra um escudo rachado)
  @type("boolean") slowed = false; // lento (o cliente mostra um floco de gelo)
  @type("boolean") burning = false; // queimadura ativa (Mago): dano ao longo do tempo (o cliente mostra chamas)
  @type("uint8") tier = 0; // sub-chefe de mundo aberto (1 a 4; 0 = inimigo comum): o cliente desenha o anel no chão

  // --- só no servidor ---
  burnUntil = 0; // queimadura: dano por segundo até burnUntil (renova; não acumula)
  burnDmg = 0;
  burnBy = ""; // quem queimou (recebe o crédito do abate)
  nextBurn = 0; // próximo tick de queimadura
  stunUntil = 0;
  rootUntil = 0;
  shredUntil = 0; // quebra de armadura: recebe +shredPct de dano até shredUntil
  shredPct = 0;
  slowUntil = 0; // lentidão: anda -slowPct até slowUntil
  slowPct = 0;
  sx = 0; // ponto de origem (spawn)
  sy = 0;
  targetId = "";
  tauntId = "";
  tauntUntil = 0;
  pullUntil = 0; // sendo puxado (Compressor de Ar) até este instante
  pullX = 0;
  pullY = 0;
  windupEnd = 0;
  strikeX = 0;
  strikeY = 0;
  recoverEnd = 0;
  respawnAt = 0;
  nextSlam = 0; // chefe: próxima pancada em área
  slam = false; // o golpe em preparo é a pancada em área
  nextBasic = 0; // próximo ataque básico (inevitável)
  nextEspecial = 0; // próximo golpe com área no chão (dá para esquivar)
  golpe: Golpe | null = null; // golpe especial em preparo
  golpeIdx = 0;
  furiaUntil = 0; // uivo da matilha: mais rápido até aqui
  fase = 0; // chefe: fase atual (0, 1, 2)
  nextMecanica = 0;
  passoMecanica = 0;
  dono = ""; // servo invocado: id do chefe (some ao morrer, sem recompensa)
  contrib = new Map<string, number>(); // sessão -> dano causado (define quem é elegível a XP e loot)
  lastHurt = -1e9; // último dano recebido: o inimigo só regenera depois de ENEMY_REGEN.delayS sem apanhar
  noTargetSince = -1; // chefe em luta: desde quando não há nenhum alvo vivo (-1 = há alvo)
  fightStart = 0; // chefe: início da luta (fúria por tempo); 0 = fora de combate
  nextPulse = 0; // chefe: próximo pulso sombrio
}

/** Item no chão: visível a todos; só o dono (e o grupo dele) pega até `lockS` esgotar, depois qualquer um. */
export class GroundItem extends Schema {
  @type("string") itemId = "";
  @type("number") qty = 1;
  @type("string") af = ""; // afixos do item no chão, separados por vírgula ("" = sem afixos)
  @type("number") x = 0;
  @type("number") y = 0;
  @type("string") owner = ""; // sessão do dono (quem abateu)
  @type("string") party = ""; // grupo do dono
  @type("number") lockS = 0; // segundos de reserva restantes NO MOMENTO em que o item apareceu (o cliente conta daí)
  // --- só no servidor ---
  rf = 0; // refino do item no chão
  du: number | undefined = undefined; // durabilidade do item no chão (ausente = 100)
  gm: string[] = []; // gemas engastadas
  bolsa = false; // caiu de uma mochila: não sai pelo limite de itens no chão
  unlockAt = 0;
  expireAt = 0;
  noAutoSid = ""; // quem soltou o item não o pega sozinho até noAutoUntil (senão voltaria na hora); o pedido explícito de pegar vale
  noAutoUntil = 0;
}

export class ZoneState extends Schema {
  @type({ map: Player }) players = new MapSchema<Player>();
  @type({ map: Enemy }) enemies = new MapSchema<Enemy>();
  @type({ map: GroundItem }) items = new MapSchema<GroundItem>();
  @type("number") zoneId = 1;
}
