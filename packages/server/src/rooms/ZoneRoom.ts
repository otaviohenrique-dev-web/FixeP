import { CANAL_TICK_S, RETORNO_CANAL_S, RETORNO_RECARGA_S, custoRetorno, poderDoEquipamento, type RetornoEvent, type InspectEvent, BRASALUME_DUMMIES, TRAINING_RESET_S, TRAINING_HP_FLOOR, desvioDoChafariz, COMBAT_LOGOUT_S, NOME_OCULTO, nomeOculto, type NomesEvent } from "@frixep/shared";
import { Room, Client, ServerError } from "colyseus";
import {
  Msg, Evt, MoveToPayload, ActPayload, ALVO_ALCANCE, ATAQUE_ALVO_FOLGA, ActionId, SkillKey, ACTION_IDS, ActionDef, SLOT_IDS, SLOTS_PECA, SLOT_PECA, SLOT_TROCA_FORA_COMBATE_S, SKILL_TROCA_CD_S, mantemMovimento, SLOT_PECA_NOME, skillDoSlot, limparEscolhasPeca, opcoesDaPeca, pecaValidaParaSlot, type SlotId, type SlotPeca,
  TICK_RATE, MAX_CLIENTS_PER_ZONE, CHAT_MAX_LEN, TRADE_CHAT_MAX_LEN, canalValido, noAlcanceLocal, nomeChave, type CanalChat, ZONES, ZONE_IDS, zoneRoomName, enemyKind, type ZoneDef, type PortalDef,
  CLASS_DEFS, type ClassDef, type CharClass, MOVE_SPEED, RESPAWN_S, SHARE_RADIUS,
  PLAYER_RADIUS, aplicarResistenciaCc, multCuraPropria, raizEmJogador, lentidaoEfetiva, quebraEfetiva, combinarMaior, LENTIDAO_TETO_PCT, QUEBRA_TETO_PCT, PVP_CHANNEL_S, PVP_NO_DAMAGE_S, QMODE_SWAP_S, BOSS_CC_RESIST, classAction, CRIT, DAMAGE_VARIANCE, clamp, partyXpMult,
  LEVEL_CAP, poderTotal, statsDoPersonagem, xpToNext, enemyHp, enemyDmg, enemyXp, maxHpFor, maxManaFor, dmgMult, defenseMult, HEAL_BLOCK_AFTER_HIT_S, ITEMS, POTION_COOLDOWN_S, effectiveAction, rarityIndex, clampAutoPot, autoPotDispara,
  LOOT_LOCK_S, CHEST_LOCK_S, GROUND_TTL_S, PICKUP_AUTO, PICKUP_REACH, GROUND_MAX, type Rarity,
  COIN_OBOL, isCoinItem, mobIron, bossIron, zoneNpcs, NPC_REACH,
  ELIGIBLE_DMG_PCT, PLAYER_REGEN_DELAY_S, PLAYER_REGEN_PCT_S, ENEMY_REGEN, BOSS_RESET_GRACE_S, BOSS_GROUP_MIN, BOSS_COUNT_RADIUS, bossDmgMult, bossEnrageMult,
  MOB_BASICO, bonusPorNivel, tierDe, sortearLocal, sortearTier, TIER_LOCAL, TIER_SORTEIO, escolherGolpe, golpeAcerta, UIVO, CHEFES, type Golpe, mobsEspalhados,
  START_ZONE, HUB_ZONE, TRAVEL_COMBAT_LOCK_S, TRAVEL_COOLDOWN_S, ARRIVAL_SHIELD_CD_S, PORTAL_TRIGGER_RADIUS, ARRIVAL_SHIELD_S, ARRIVAL_SHIELD_WAIT_S, expandSpawns, mulGrupo, mulXp, mulTostoes, VAULT_REACH, TRADE_INVITE_S, TRADE_RANGE, MARKET_MAX_OPEN, type MarketMineEvent, type MarketDoneEvent, type NpcKind, type TradeEvent, type TradeOfferSide,
  VARIACAO_SLOTS, VARIACAO_NIVEL, type VariacaoSlot, variacaoDesbloqueada, limparEscolhas, modificadoresDaEscolha, variacaoPorId, type EscolhasVariacao,
  limparTalentos, podeSubirTalento, subirTalento, aplicarTalentos, resetCusto, talentoPorId, aplicarSets,
  limparLoadouts, validarLoadout, sanitizarNomeLoadout, loadoutNomePadrao, LOADOUT_SLOTS, LOADOUT_COMBAT_LOCK_S, type Loadouts,
  EQUIP_SLOTS, type EquipBuild, RECURSOS_COLETA, TOOL_IDS, ferramentaId, type Grau, GRAUS, PROFISSOES, PROFISSOES_LISTA, tituloProfissao, ganharXpProfissao, xpValido, type XpProfissoes, type ProfissaoId, type ProfissoesEvent, COLETA_ALCANCE, type ColetaEvent, duracaoControle, fracaoPerfurada, multVelocidadeAfixo, barreiraAoEntrarEmCombate, BARREIRA_DURACAO_S, BARREIRA_RECARGA_S, isTileBloqueado, passoLivre, pontoAndavel, type MapaParseadoFrixeP, entradaPerigosa, type RiscoEvent, type InvStack,
} from "@frixep/shared";
import { aplicarEquipBuild } from "../game/loadoutEquip.js";
import { marcarRecargaRetorno, recargaRetornoRestanteS } from "../game/retorno.js";
import { tileLivrePerto } from "../game/spawnLivre.js";
import { cargasDe, esgotados, faltaNivel, gastarCarga, posicoesDosNos, tempoDeColeta } from "../game/coleta.js";
import { carregarMapaServidor } from "../mapas/carregador-tmj.js";
import { verifySession, type AuthUser } from "../auth.js";

/** Salas de zona vivas (para contar os jogadores online do jogo inteiro). */
const liveRooms = new Set<ZoneRoom>();
/** Jogadores online em todas as zonas (o cliente mostra no painel de FPS/ping). */
export const onlineCount = () => { let n = 0; for (const r of liveRooms) n += r.state.players.size; return n; };

/** jogadores online agora, por zona (painel de administração: visão geral) */
export function jogadoresPorZona(): { zona: number; nome: string; jogadores: number }[] {
  const porZona = new Map<number, { zona: number; nome: string; jogadores: number }>();
  for (const r of liveRooms) {
    const z = r.infoZona();
    const acc = porZona.get(z.zona) ?? { ...z, jogadores: 0 };
    acc.jogadores += z.jogadores;
    porZona.set(z.zona, acc);
  }
  return [...porZona.values()].sort((a, b) => a.zona - b.zona);
}

/** Vislumbres do futuro de FrixeP Online; cada anúncio aparece separadamente durante a jogatina. */
export const ANUNCIOS_ONLINE: readonly string[] = [
  "🌿 Futuro de FrixeP Online: o Druida, curandeiro ligado à natureza, está entre as novas classes planejadas.",
  "🔮 Bruxo e Necromante também estão nos planos de novas classes. Que caminhos sombrios você escolheria?",
  "🐾 Companheiros de aventura! Pets estão entre as novidades previstas para acompanhar os heróis de FrixeP Online.",
  "🐎 Montarias estão nos planos para as próximas jornadas. O mundo de FrixeP Online ainda vai crescer muito.",
  "🗺️ Novas zonas de combate, maiores e cheias de caminhos, estão planejadas para expandir o mundo além dos mapas atuais.",
  "⚒️ Minério, ervas e madeira: a coleta de recursos está prevista para alimentar novas aventuras e o Craft.",
  "🗝️ Dungeons estão no horizonte! Prepare seu grupo para explorar desafios além das caçadas em campo aberto.",
  "✨ A arte dos personagens, NPCs e monstros segue em evolução para dar uma identidade ainda mais forte ao mundo.",
];
const ANUNCIO_INTERVALO_MS = 5 * 60 * 1000; // a cada 5 minutos

/** a conta está online agora (em alguma zona)? */
export const contaOnline = (contaId: string): boolean => active.has(contaId);

/** derruba a sessão da conta, se estiver online. Código de saída: 4003 banido, 4005 expulso pelo painel. */
export function derrubarConta(contaId: string, codigo: number): boolean {
  const s = active.get(contaId);
  if (!s) return false;
  s.room.clients.getById(s.sid)?.leave(codigo);
  return true;
}

/** aviso para a conta, se ela estiver online em alguma zona (usado pelo painel) */
export function avisarContaOnline(contaId: string, text: string): void {
  const s = active.get(contaId);
  if (s) s.room.notificarSessao(s.sid, text);
}
import { Player, Enemy, GroundItem, ZoneState } from "./entities.js";
import type { Repo, CharacterRow } from "../db/repo.js";
import { registrarEvento } from "../telemetria.js";
import { isAdmin, parseComandoAdmin, type ComandoAdmin, sancaoEmCache, guardarSancao, silenciadoAte, horaLegivel, MOTIVO_MAX } from "../moderacao.js";
import { travasAtivas, velocidadeValida, validarItemGm, bloqueioGm } from "../gm/modoDeus.js";
import { montarLook } from "@frixep/shared";
import { GM_VEL_MIN, GM_VEL_MAX, MAX_COINS } from "@frixep/shared";
import { aplicarProficiencia, chaveProficiencia, profXpDoAbate, profNivel, profLinha, PROF_MARCOS, type XpProficiencia, type ProficienciaEvent, type ProfSubida } from "@frixep/shared";
import { Market } from "../game/market.js";
import { snapshot, addItem, equipFromSlot, unequip, dropSlot, discardGmItem, consumeOne, bonuses, equipAtivo, validSlot, sortInventory, type Inventory } from "../game/inventory.js";
import { rollMobLoot, rollChestLoot, econTest, type Drop } from "../game/loot.js";
import { craftItem } from "../game/craft.js";
import { refinarItem } from "../game/refino.js";
import { repararItens, perderDurabilidadeQueda } from "../game/durabilidade.js";
import { desmontarItem } from "../game/desmontar.js";
import { engastarGema, removerGema } from "../game/engaste.js";
import { addCoins, buyItem, sellSlot, breakSlot, mergeItems, parseOffer, executeTrade, emptyOffer, sameOffer, describeCoins, type TradeOffer } from "../game/economy.js";
import { parties, type Result } from "../game/party.js";
import { carregarQuests, questsDoServidor, aceitar, progredirAbate, progredirFala, progredirChegada, progredirUso, atualizarColetas, aplicarRecompensa, xpAposGanho, estadoParaCliente, type QuestMap, type QuestRt } from "../game/quests.js";
import type { QuestEvent, QuestDefsEvent, QuestDef, AcaoUsar, DicasVistasEvent } from "@frixep/shared";
import { dicaValida, dicasValidas } from "@frixep/shared";
import { valoresEfetivos, type BalanceEvent } from "@frixep/shared";
import type { Balanceamento } from "../balanceamento.js";
import type { ActiveBuff, BuffsEvent } from "@frixep/shared";

/** Quests carregadas dos JSON em packages/server/data/quests. Se algum estiver errado, o servidor nem sobe (mensagem diz o arquivo). */
const DEFS = carregarQuests(questsDoServidor());
import { deposit, withdraw, moveInVault, moveCoins, vaultSnapshot, type Vault } from "../game/vault.js";

import { DUPLO_COPIA_PVP, recargaMenteClara } from "@frixep/shared";
/** auto-ataque: velocidade mínima do projétil teleguiado (tiles/s) e distância máxima que ele persegue antes de sumir */
const PROJ_TELEGUIADO_VEL_MIN = 16, PROJ_TELEGUIADO_ALCANCE = 40;
/** folga (tiles) do golpe corpo a corpo do auto-ataque, pela rede e pelo movimento do alvo */
const MELEE_FOLGA = 1.5;
interface Proj { id: string; owner: string; x: number; y: number; dx: number; dy: number; speed: number; left: number; radius: number; dmg: number; pierce: boolean; blast: number; hit: Set<string>; homing?: string /* ataque básico: chave do alvo ("e:id"/"p:id"); o projétil persegue só ele e nunca erra */; shredPct?: number; shredS?: number; burnDmg?: number; burnS?: number; slowPct?: number; slowS?: number; shredPvpPct?: number; rootS?: number; pvpMult?: number /* fração do dano contra jogadores (cópia do Duplo Arcano) */ }
/** Skills que a 'Duplo Arcano' repete (as que lançam algo; buffs e deslocamentos não; armadilha fica de fora: a cópia nunca ativa nem planta armadilha). */
const DUPLICAVEIS = new Set<string>(["projectile", "blast", "rain", "chain", "nova"]);
/** Intervalo (s) entre os tiques da zona de fogo (Chuva de Fogo). */
const ZONA_TIQUE_S = 1;
interface Trilha { owner: string; x: number; y: number; r: number; until: number; slowPct: number; slowS: number }
interface Trap { id: string; owner: string; x: number; y: number; r: number; dmg: number; armAt: number; expireAt: number; slowPct?: number; slowS?: number; stealPct?: number; stealS?: number }
interface Trade { a: string; b: string; offer: Record<string, TradeOffer>; ready: Record<string, boolean>; rev: number; seq: Record<string, number> }
interface JoinAuth { user: AuthUser; character: CharacterRow; inventory: Inventory; quests: QuestMap; profissoes: XpProfissoes; proficiencia: XpProficiencia; assumir?: boolean }

// uma sessão por conta em TODAS as zonas: conta -> (sala, sessão) atual; a chegada de uma travessia guarda de onde veio
const active = new Map<string, { room: ZoneRoom; sid: string }>();
/** Modo Deus: destino de uma teleporte entre zonas, consumido na próxima entrada do personagem */
const gmDestino = new Map<string, { x: number; y: number }>();
/** jogador online (em qualquer zona) pelo nome do personagem, sem distinguir maiúsculas; undefined = offline ou inexistente */
export function achaJogadorOnline(nome: unknown): { room: ZoneRoom; sid: string; nome: string } | undefined {
  const k = nomeChave(nome);
  if (!k) return undefined;
  for (const s of active.values()) {
    const p = s.room.state.players.get(s.sid);
    if (p && nomeChave(p.name) === k) return { room: s.room, sid: s.sid, nome: p.name };
  }
  return undefined;
}
/** sala e sessão onde a conta joga agora (painel do Modo Deus); undefined = fora do jogo */
export const salaDaConta = (contaId: string) => active.get(contaId);
/** resultado de uma ação do Modo Deus (a rota grava a auditoria com antes e depois) */
export type GmResultado =
  | { ok: true; resumo: string; antes?: unknown; depois?: unknown; detalhes?: Record<string, unknown> }
  | { ok: false; status: 400 | 403 | 404 | 409; erro: string };
const arrivals = new Map<string, number>(); // personagem -> zona de origem da travessia (consumido ao entrar)
const gravando = new Map<string, Promise<void>>(); // personagem -> gravação em curso (saída ou queda da mochila): quem entra de novo espera ela terminar
/** Anota a gravação em curso do personagem; sai da lista quando termina. */
function anotarGravacao(charId: string, pr: Promise<void>) {
  gravando.set(charId, pr);
  void pr.finally(() => { if (gravando.get(charId) === pr) gravando.delete(charId); });
}
const ultimaBolha = new Map<string, number>(); // personagem -> quando (ms) ganhou a última bolha de chegada por portal (ARRIVAL_SHIELD_CD_S)

/** segundos sem dano (causado ou recebido) para o personagem de quem saiu poder deixar o mapa */
const saidaCombateS = () => { const o = Number(process.env.SAIDA_COMBATE_TEST_S); return process.env.NODE_ENV !== "production" && o > 0 ? o : COMBAT_LOGOUT_S; };
const QUEDA_SOLO_S = 8; // sozinho: tempo para se levantar
const QUEDA_GRUPO_LUTANDO_S = 30; // em grupo, com o grupo ainda lutando: barra lenta
const QUEDA_GRUPO_LIVRE_S = 3; // luta acabou (inimigo morto ou reiniciado): levanta rápido
const QUEDA_VIDA_PCT = 0.4;
/** SLOTS_LEGADO_TEST=1 (só fora de produção): suítes antigas mandam a skill (skill3, ultimate...) direto, sem exigir arma nem peça equipada. */
/** ATAQUE_SEM_ALVO_TEST=1 (só fora de produção): suítes antigas ainda mandam o ataque básico sem alvo; a suíte ataque-alvo.mjs roda com 0 e testa a regra real. */
const ATAQUE_SEM_ALVO = process.env.ATAQUE_SEM_ALVO_TEST === "1" && process.env.NODE_ENV !== "production";
const SLOTS_LEGADO = process.env.SLOTS_LEGADO_TEST === "1" && process.env.NODE_ENV !== "production";
const QUEDA_RAPIDA = !!process.env.QUEDA_RAPIDA_TEST && process.env.NODE_ENV !== "production"; // suítes antigas: levanta em 1 s com a vida cheia
const CORPO_MORTO_S = 3; // o corpo abatido de quem saiu fica este tempo caído antes de sumir
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
/** DANO_FIXO_TEST=1 (só fora de produção): sem crítico e sem variação de dano, para os testes de números exatos não sortearem. */
const danoFixo = () => process.env.DANO_FIXO_TEST === "1" && process.env.NODE_ENV !== "production";
const QUEST_CHEGADA_CHECK_S = 0.5; // intervalo (s) em que os objetivos "chegar" são conferidos

/** distância do ponto (px,py) ao segmento (x1,y1)-(x2,y2) */
function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

/** Texto de chat seguro: sem caracteres de controle, sem tags HTML, espaços normalizados, no máximo CHAT_MAX_LEN. "" = descartar. */
export function cleanChat(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, " ") // controle, invisíveis e inversão de texto
    .replace(/<[^>]*>?/g, "") // tags HTML (inclusive incompletas)
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, CHAT_MAX_LEN)
    .trim();
}

// última denúncia de cada conta (ms): limite de 1 por minuto, válido entre as zonas
const ultimaDenuncia = new Map<string, number>();

/** distância (tiles) do ponto de nascimento dentro da qual um monstro comum não renasce */
const RESPAWN_FOLGA = 7;

export class ZoneRoom extends Room<ZoneState> {
  maxClients = MAX_CLIENTS_PER_ZONE;
  private userIds = new Map<string, string>(); // sessionId -> accountId
  private t = 0; // relógio da simulação (s)
  private repo!: Repo;
  private balance!: Balanceamento;
  private soltarBalance?: () => void;
  private market!: Market;
  private saver?: ReturnType<typeof setInterval>;
  private anuncioTimer?: ReturnType<typeof setInterval>;
  private static anuncioIndex = 0;
  private zone!: ZoneDef;
  private duels = new Map<string, {a:string;b:string;stake:number;until:number;active:boolean;cx:number;cy:number;gearA:string;gearB:string}>();
  private duelSeq=0;
  private mapaCidade: MapaParseadoFrixeP | null = null;
  private coletaEnviado = new Map<string, string>(); // último estado de coleta enviado a cada sessão (só reenvia quando muda)
  private nosAt = 0;
  private quedas = 0; // mochilas sendo gravadas antes de caírem no chão (a sala não pode fechar no meio)
  private corpos = new Set<string>(); // sessões que saíram no meio da luta: o personagem segue no mapa, vulnerável
  private encerrando = false; // servidor desligando: ninguém fica para trás (onDispose grava todos)
  private nomesEnviados = new Map<string, Map<string, string>>(); // sessão -> (alvo -> nome já enviado)
  private coletando = new Map<string, { no: number; x: number; y: number; inicio: number; fim: number }>(); // canalizações de coleta por sessão

  /** o nome de `alvo` está oculto para a sessão `olha`? (conta admin em Modo Deus vê tudo) */
  private oculto(olha: string, alvo: string): boolean {
    if (olha === alvo) return false;
    const v = this.state.players.get(olha), a = this.state.players.get(alvo);
    return !!v && !!a && !v.gm && nomeOculto(this.zone.risco, v, a);
  }

  private nomeVisto(olha: string, alvo: string): string {
    return this.oculto(olha, alvo) ? NOME_OCULTO : this.state.players.get(alvo)?.name ?? "";
  }

  private syncNomes() {
    for (const c of this.clients) {
      if (!this.state.players.has(c.sessionId)) continue;
      let ja = this.nomesEnviados.get(c.sessionId);
      if (!ja) this.nomesEnviados.set(c.sessionId, (ja = new Map()));
      const novos: NomesEvent["nomes"] = [];
      this.state.players.forEach((_p, id) => {
        const oculto = this.oculto(c.sessionId, id), nome = this.nomeVisto(c.sessionId, id), chave = `${oculto ? 1 : 0}${nome}`;
        if (ja.get(id) === chave) return;
        ja.set(id, chave);
        novos.push({ id, nome, oculto });
      });
      for (const id of ja.keys()) if (!this.state.players.has(id)) ja.delete(id);
      if (novos.length) c.send(Evt.Nomes, { nomes: novos } satisfies NomesEvent);
    }
  }

  private dispararAnuncio(customText?: string) {
    const text = customText || ANUNCIOS_ONLINE[ZoneRoom.anuncioIndex % ANUNCIOS_ONLINE.length];
    if (!customText) ZoneRoom.anuncioIndex++;
    this.broadcast(Evt.Chat, { id: "system", name: "[FrixeP Online]", text });
  }

  async onCreate(options: { repo: Repo; balance: Balanceamento }) {
    this.repo = options.repo;
    this.balance = options.balance;
    this.soltarBalance = this.balance.ouvir((mudou) => this.aplicarBalanceamento(mudou)); // ajuste do admin: vale já, nesta sala também
    liveRooms.add(this);
    const ttl = Number(process.env.MARKET_TTL_S); // só para testes (fora de produção): listagens que vencem em segundos
    this.market = new Market(options.repo.db, options.repo, Date.now, process.env.NODE_ENV !== "production" && ttl > 0 ? ttl * 1000 : undefined);
    // a zona vem do NOME da sala (definido no servidor), nunca de opções que o cliente mande
    const zid = ZONE_IDS.find((id) => zoneRoomName(id) === this.roomName) ?? 1;
    this.zone = ZONES[zid];
    const arquivo = zid === HUB_ZONE ? "brasalume.tmj" : this.zone.map;
    if (arquivo) {
      this.mapaCidade = await carregarMapaServidor(arquivo);
      if (this.mapaCidade.largura !== this.zone.w || this.mapaCidade.altura !== this.zone.h) throw new Error(`Dimensões de ${this.zone.name} divergem do TMJ`);
    }
    this.setState(new ZoneState());
    if(zid===HUB_ZONE) for(const d of BRASALUME_DUMMIES) {
      const e=new Enemy();e.kind="skeleton";e.x=e.sx=d.x;e.y=e.sy=d.y;e.level=1;
      e.maxHp=10000;e.hp=d.heal?Math.ceil(e.maxHp*TRAINING_HP_FLOOR):e.maxHp;this.state.enemies.set(d.id,e);
    }
    this.state.zoneId = zid;
    // salva o progresso pendente a cada 30 s (além de ao sair e ao subir de nível)
    this.saver = setInterval(() => void this.saveAll(), 30_000);
    // transmite uma novidade futura de FrixeP Online a cada 5 minutos
    this.anuncioTimer = setInterval(() => {
      if (this.state.players.size > 0) this.dispararAnuncio();
    }, ANUNCIO_INTERVALO_MS);
    this.setPatchRate(1000 / TICK_RATE);

    const semInimigos = process.env.SEM_INIMIGOS_TEST === "1" && process.env.NODE_ENV !== "production"; // só nos testes: zona sem inimigos nem chefe (suítes de coleta, portais e PvP)
    // ESQUELETOS_PERTO_TEST=1 (só fora de produção): os cinco esqueletos fixos (ids e1..e5), numa geometria conhecida em relação ao ponto de
    // nascimento da zona (offset (+108,+204) das coordenadas de teste), para as suítes de combate não dependerem do mapa. Os testes somam OFFSET_TESTE às coordenadas antigas. Sem a variável, vale a lista da zona.
    const esqPerto = process.env.ESQUELETOS_PERTO_TEST === "1" && process.env.NODE_ENV !== "production";
    const pontosTeste = esqPerto ? [[18, -15, 1], [19, -7, 1], [14, -1, 1], [25, -26, 2], [-1, -19, 3]] : undefined;
    const listaInimigos = pontosTeste
      ? pontosTeste.map(([dx, dy, lv]) => ({ kind: "skeleton" as const, x: this.zone.spawn.x + dx, y: this.zone.spawn.y + dy, level: lv }))
      : expandSpawns(this.zone, mulGrupo);
    // mobs soltos pelo mapa (depois dos grupos: os ids antigos não mudam)
    const semEspalhados = process.env.SEM_ESPALHADOS_TEST === "1" && process.env.NODE_ENV !== "production";
    const mapa = this.mapaCidade;
    if (!pontosTeste && !semEspalhados && mapa) listaInimigos.push(...mobsEspalhados(this.zone, (x, y) => !isTileBloqueado(mapa, Math.floor(x + 0.5), Math.floor(y + 0.5))));
    if (!semInimigos) listaInimigos.forEach((s, i) => {
      const e = new Enemy();
      e.kind = s.kind;
      const [px, py] = tileLivrePerto(this.mapaCidade, s.x, s.y); // mapas .tmj: nunca nasce dentro de árvore, água ou parede
      e.x = e.sx = px;
      e.y = e.sy = py;
      e.level = s.level;
      e.maxHp = e.hp = enemyHp(s.level, s.kind);
      this.state.enemies.set(`e${i + 1}`, e);
    });

    const b = semInimigos ? undefined : this.zone.boss; // o chefe da zona (um só): volta sozinho depois de respawnS; a cidade segura não tem
    if (b) {
      const boss = new Enemy();
      const [bx, by] = tileLivrePerto(this.mapaCidade, b.x, b.y);
      boss.kind = b.kind; boss.x = boss.sx = bx; boss.y = boss.sy = by; boss.level = b.level;
      boss.maxHp = boss.hp = enemyHp(b.level, b.kind);
      boss.nextSlam = 6;
      if (process.env.BOSS_TEST === "1" && process.env.NODE_ENV !== "production") { // só nos testes: chefe de 1 de vida, perto do nascimento
        const [tx, ty] = tileLivrePerto(this.mapaCidade, this.zone.spawn.x - 22, this.zone.spawn.y - 12); boss.x = boss.sx = tx; boss.y = boss.sy = ty; // perto do nascimento (o canto da zona antiga ficava a centenas de tiles)
        boss.maxHp = boss.hp = 1;
      } else if (process.env.CHEFE_PERTO_TEST === "1" && process.env.NODE_ENV !== "production") { // só nos testes: chefe com vida cheia, perto do nascimento (evita caminhar centenas de tiles)
        const [tx, ty] = tileLivrePerto(this.mapaCidade, this.zone.spawn.x - 22, this.zone.spawn.y - 12); boss.x = boss.sx = tx; boss.y = boss.sy = ty;
      }
      boss.tier = 3;
      // sub-chefes de mundo aberto: há vagas na zona, e cada uma sorteia se tem chefe, de que tier e onde. As suítes (variáveis de teste) mantêm só o fixo.
      const fixo = ["SEM_ESPALHADOS_TEST", "BOSS_TEST", "CHEFE_PERTO_TEST"].some((v) => process.env[v] === "1") && process.env.NODE_ENV !== "production";
      if (fixo) this.state.enemies.set("boss", boss);
      else for (let i = 0; i < TIER_SORTEIO.vagas; i++) this.sortearVaga(`boss${i + 1}`);
    }

    this.onMessage("duel_invite",(c,q)=>this.duelInvite(c,q));
    this.onMessage("duel_reply",(c,q)=>this.duelReply(c,q));
    this.onMessage(Msg.Coletar, (client, p: { id?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || pl.traveling || pl.stunned || typeof p?.id !== "number") return;
      this.comecarColeta(client.sessionId, pl, p.id);
    });
    this.onMessage(Msg.ProficienciaSync, (client) => { // só leitura: o cliente nunca envia XP
      const pl = this.state.players.get(client.sessionId);
      if (pl && this.allow(client)) this.sendProficiencia(client.sessionId, pl);
    });
    this.onMessage(Msg.ProfSync, (client) => {
      const pl = this.state.players.get(client.sessionId);
      if (pl && this.allow(client)) this.sendProfissoes(client.sessionId, pl);
    });
    this.onMessage(Msg.ColetaSync, (client) => {
      const pl = this.state.players.get(client.sessionId);
      if (pl && this.allow(client)) this.sendEstadoColeta(client.sessionId);
    });
    // Cliente envia INTENÇÃO (alvo / ação), nunca posição nem dano. Servidor valida e simula.
    this.onMessage(Msg.MoveTo, (client, p: MoveToPayload) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || pl.traveling) return;
      if (p?.stop === true) { pl.tx = pl.x; pl.ty = pl.y; return; } // soltar o joystick: para onde ele está de fato, não onde o cliente achava que estava
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return;
      pl.tx = clamp(p.x, 0, this.zone.w - 1);
      pl.ty = clamp(p.y, 0, this.zone.h - 1);
      // clicou na passagem de um portão: vai até o centro dela (o gatilho é de PORTAL_TRIGGER_RADIUS, encostado)
      const pt = this.zone.portals.find((q) => dist(pl.tx, pl.ty, q.x, q.y) <= q.r);
      if (pt) { pl.tx = pt.x; pl.ty = pt.y; }
    });

    // O cliente terminou de carregar e o jogador já controla o personagem: a bolha de chegada começa a contar agora (não durante o load).
    // Também solta qualquer destino/deslocamento preso, para o personagem nascer sempre móvel.
    this.onMessage(Msg.Ready, (client) => {
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.traveling) return;
      pl.tx = pl.x; pl.ty = pl.y; pl.dashLeft = 0;
      if (pl.shieldPending) this.startShield(client.sessionId, pl);
    });

    // Travessia: basta pisar no portal (checado a cada tick); este pedido explícito passa pela MESMA validação de distância
    this.onMessage(Msg.Travel, (client, p: { to?: unknown; risco?: unknown }) => {
      if (!this.allow(client)) return void client.send(Evt.TravelDenied, {});
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || typeof p?.to !== "number") return void client.send(Evt.TravelDenied, {});
      if (pl.traveling) return; // já atravessando: a resposta Travel está a caminho
      const portal = this.zone.portals.find((q) => q.to === p.to);
      if (!portal || dist(pl.x, pl.y, portal.x, portal.y) > portal.r + 0.5) { client.send(Evt.TravelDenied, {}); return this.notify(client.sessionId, "Você está longe demais do portal."); }
      if (p.risco !== true && entradaPerigosa(this.zone.id, portal.to)) return this.avisarRisco(client.sessionId, pl, portal.to);
      void this.travel(client.sessionId, pl, portal);
    });

    // T: sem confirmar, mostra o custo; confirmando, inicia a canalização de retorno à cidade (o servidor decide tudo)
    this.onMessage(Msg.Retorno, (client, p: { confirmar?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.pedirRetorno(client.sessionId, pl, p?.confirmar === true);
    });

    this.onMessage(Msg.Act, (client, p: ActPayload) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || pl.traveling) return;
      // o cliente manda o SLOT (Q W E D R F, ataque); só as suítes antigas (SLOTS_LEGADO_TEST, nunca em produção) ainda mandam a skill direto
      const legado = SLOTS_LEGADO && (ACTION_IDS.includes(p?.a as unknown as ActionId) || (typeof p?.a === "string" && !!CLASS_DEFS[pl.cls as CharClass]?.actions[p.a as ActionId] && p.a.startsWith("x_")));
      if ((!legado && !SLOT_IDS.includes(p?.a)) || !Number.isFinite(p?.ax) || !Number.isFinite(p?.ay)) return;
      // a mira é só uma direção: limita a valores sensatos (evita overflow em contas)
      let ax = clamp(p.ax, -100, this.zone.w + 100), ay = clamp(p.ay, -100, this.zone.h + 100);
      if (p.a === "attack" && !ATAQUE_SEM_ALVO) { // ataque básico: SÓ com alvo válido (sem alvo não há animação, projétil nem golpe); a mira é a posição do alvo, não a do cliente
        const al = this.alvoDoBasico(client.sessionId, pl, p.t);
        if (!al) return;
        ax = al.x; ay = al.y;
        return this.doAction(client.sessionId, pl, p.a, ax, ay, legado ? (p.a as unknown as ActionId) : undefined, false, p.t as string);
      }
      this.doAction(client.sessionId, pl, p.a, ax, ay, legado ? (p.a as unknown as ActionId) : undefined);
    });

    // Inventário: o cliente pede, o servidor valida e devolve a fotografia completa.
    this.onMessage(Msg.InvEquip, (client, p: { slot?: unknown }) => { this.trocaEquipRetorno(client.sessionId); this.invOp(client, (pl) => equipFromSlot(pl.inv, p?.slot, pl.level, pl.cls as CharClass)); });
    this.onMessage(Msg.InvUnequip, (client, p: { slot?: unknown }) => { this.trocaEquipRetorno(client.sessionId); this.invOp(client, (pl) => unequip(pl.inv, p?.slot)); });
    this.onMessage(Msg.InvSort, (client) => this.invOp(client, (pl) => { sortInventory(pl.inv); return { ok: true }; }));
    this.onMessage(Msg.Pickup, (client, p: { id?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || pl.traveling || typeof p?.id !== "string") return;
      const g = this.state.items.get(p.id);
      if (!g) return;
      if (dist(pl.x, pl.y, g.x, g.y) > PICKUP_REACH) return this.notify(client.sessionId, "Chegue mais perto do item.");
      if (!this.canPickup(client.sessionId, pl, g)) return this.notify(client.sessionId, `Reservado para outro jogador (${Math.ceil(g.unlockAt - this.t)}s).`);
      this.tryPickup(client.sessionId, pl, p.id, g);
    });
    this.onMessage(Msg.InvDrop, (client, p: { slot?: unknown }) => this.invOp(client, (pl) => this.dropToGround(client.sessionId, pl, p?.slot)));
    this.onMessage(Msg.InvDiscardGm, (client, p: { slot?: unknown; confirm?: unknown }) => this.invOp(client, (pl) => discardGmItem(pl.inv, p?.slot, p?.confirm)));
    this.onMessage(Msg.InvBreak, (client, p: { slot?: unknown; confirm?: unknown }) => this.econOp(client, null, null, (pl) => {
      const r = breakSlot(pl.inv, p?.slot, p?.confirm);
      return r.ok ? { ok: true, msg: `${r.name} desmanchado: +${r.gain} Tostões.` } : r;
    }));
    // comerciante e ferreira: o servidor confere a distância até o NPC, o saldo e o espaço; o cliente só pede
    this.onMessage(Msg.ShopBuy, (client, p: { npc?: unknown; id?: unknown; qty?: unknown }) => this.econOp(client, p?.npc, "merchant", (pl) => {
      const r = buyItem(pl.inv, pl.cls as CharClass, p?.id, p?.qty);
      return r.ok ? { ok: true, msg: `Comprou ${ITEMS[p.id as string].name}${(p.qty as number) > 1 ? ` x${p.qty}` : ""} por ${r.cost} Tostões.` } : r;
    }));
    this.onMessage(Msg.ShopSell, (client, p: { npc?: unknown; slot?: unknown; qty?: unknown }) => this.econOp(client, p?.npc, "merchant", (pl) => {
      const r = sellSlot(pl.inv, p?.slot, p?.qty);
      return r.ok ? { ok: true, msg: `Vendeu ${r.name} por ${r.gain} Tostões.` } : r;
    }));
    this.onMessage(Msg.SmithMerge, (client, p: { npc?: unknown; slots?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => {
      const r = mergeItems(pl.inv, p?.slots, this.zone.id);
      if (!r.ok) return r;
      if (r.success) { client.send(Evt.Loot, { id: r.id, qty: 1 }); return { ok: true, msg: `A fusão deu certo: ${ITEMS[r.id].name}! (−${r.fee} Tostões)` }; }
      return { ok: true, msg: `A fusão falhou (${Math.round(r.chance * 100)}% de chance): ${ITEMS[r.lost!].name} se perdeu. (−${r.fee} Tostões)` };
    }));
    // craft na Ferreira (aba Craftar): o servidor confere NPC, nível, ingredientes, moedas e espaço; tudo ou nada
    this.onMessage(Msg.Craft, (client, p: { npc?: unknown; tipo?: unknown; familia?: unknown; peca?: unknown; raridade?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => craftItem(pl.inv, pl.cls as CharClass, pl.level, p)));
    // refino na Ferreira (aba Refinar): +1 por vez, custa Tostões e material; nunca quebra o item (ver game/refino.ts)
    // conserto na Ferreira (durabilidade.ts): só Tostões, custo cresce com o dano e com a raridade
    this.onMessage(Msg.Repair, (client, p: { npc?: unknown; origem?: unknown; slot?: unknown; todos?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => repararItens(pl.inv, p)));
    this.onMessage(Msg.Refine, (client, p: { npc?: unknown; origem?: unknown; slot?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => refinarItem(pl.inv, p)));
    // desmontar na Ferreira (aba Desmontar, C3.5): equipamento da mochila vira materiais de craft; troca atômica (ver game/desmontar.ts)
    this.onMessage(Msg.Dismantle, (client, p: { npc?: unknown; slot?: unknown; confirm?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => desmontarItem(pl.inv, p)));
    // engaste na Ferreira (aba Engastar, C3.3): gema num espaço livre, paga em Óbolos; remover libera o espaço (gema perdida)
    this.onMessage(Msg.Socket, (client, p: { npc?: unknown; origem?: unknown; slot?: unknown; gema?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => engastarGema(pl.inv, p)));
    this.onMessage(Msg.Unsocket, (client, p: { npc?: unknown; origem?: unknown; slot?: unknown; idx?: unknown }) => this.econOp(client, p?.npc, "smith", (pl) => removerGema(pl.inv, p)));
    // troca entre jogadores (janela com confirmação dos dois lados)
    this.onMessage(Msg.TradeInvite, (client, p: { name?: unknown }) => this.tradeInvite(client, p?.name));
    this.onMessage(Msg.TradeAccept, (client) => this.tradeAccept(client));
    this.onMessage(Msg.TradeDecline, (client) => this.tradeDecline(client));
    this.onMessage(Msg.TradeOffer, (client, p: unknown) => this.tradeOffer(client, p));
    this.onMessage(Msg.TradeReady, (client, p: { ready?: unknown; rev?: unknown }) => this.tradeReady(client, p?.ready === true, p?.rev));
    this.onMessage(Msg.TradeCancel, (client) => { const tr = this.trades.get(client.sessionId); if (tr && this.allow(client)) this.closeTrade(tr, "Troca cancelada."); });
    // chat privado da troca: só entre os dois da troca ativa; nada é guardado
    this.onMessage(Msg.TradeChat, (client, p: { text?: unknown }) => {
      if (!this.allow(client)) return;
      const tr = this.trades.get(client.sessionId), pl = this.state.players.get(client.sessionId);
      if (!tr || !pl) return this.notify(client.sessionId, "Você não está numa troca.");
      const text = this.chatText(client, p?.text, TRADE_CHAT_MAX_LEN);
      if (!text) return;
      for (const id of [tr.a, tr.b]) this.clients.getById(id)?.send(Evt.TradeChat, { name: this.nomeVisto(id, client.sessionId), text });
    });
    // mercado dos jogadores (leiloeiro)
    this.onMessage(Msg.MarketBrowse, (client, p: { npc?: unknown; filter?: unknown }) => this.marketRead(client, p?.npc, async (pl) => client.send(Evt.MarketPage, await this.market.browse(p?.filter, pl.charId))));
    this.onMessage(Msg.MarketMy, (client, p: { npc?: unknown }) => this.marketRead(client, p?.npc, (pl) => this.sendMarketMine(client.sessionId, pl)));
    this.onMessage(Msg.MarketPrices, (client, p: { npc?: unknown; itemId?: unknown; currency?: unknown }) => this.marketRead(client, p?.npc, async (pl) => { const r = await this.market.prices(p?.itemId, p?.currency, pl.charId); if (r) client.send(Evt.MarketPrices, r); }));
    // o preço da listagem é POR UNIDADE (campo unitPrice). Um cliente antigo (página aberta antes da mudança) ainda manda `price` = total do lote:
    // recusa em vez de ler como unitário (listaria o lote por quantidade x o preço pretendido).
    this.onMessage(Msg.MarketList, (client, p: { npc?: unknown; slot?: unknown; qty?: unknown; unitPrice?: unknown; price?: unknown; currency?: unknown }) => {
      if (p?.unitPrice === undefined && p?.price !== undefined) return this.notify(client.sessionId, "O mercado agora pede o preço por unidade. Atualize a página (Ctrl+F5) e tente de novo.");
      this.marketOp(client, p?.npc, "list", (pl) => this.market.list(pl, p?.slot, p?.qty, p?.unitPrice, p?.currency));
    });
    this.onMessage(Msg.MarketBuy, (client, p: { npc?: unknown; id?: unknown }) => this.marketOp(client, p?.npc, "buy", (pl) => this.market.buy(pl, p?.id)));
    this.onMessage(Msg.MarketCancel, (client, p: { npc?: unknown; id?: unknown }) => this.marketOp(client, p?.npc, "cancel", (pl) => this.market.cancel(pl, p?.id)));
    this.onMessage(Msg.MarketClaim, (client, p: { npc?: unknown; id?: unknown }) => this.marketOp(client, p?.npc, "claim", (pl) => (p?.id === "all" ? this.market.claimAll(pl) : this.market.claim(pl, p?.id))));
    // ping: devolve o mesmo carimbo de tempo para o cliente medir a ida e volta. Só ecoa números (nada é interpretado).
    this.onMessage(Msg.Ping, (client, p: { t?: unknown }) => {
      if (!this.allow(client)) return;
      if (typeof p?.t === "number" && Number.isFinite(p.t)) client.send(Evt.Pong, { t: p.t, online: onlineCount() });
    });
    // chat da zona: o servidor limpa o texto, limita a taxa e usa o NOME DO PERSONAGEM (o cliente não manda nome)
    this.onMessage(Msg.Inspect, (client, p: { name?: unknown; id?: unknown }) => {
      if (!this.allow(client)) return;
      let target = typeof p?.id === "string" ? this.state.players.get(p.id) : undefined;
      const targetName = typeof p?.name === "string" ? p.name.trim() : "";
      if (!target) {
        if (!targetName) return;
        // por nome só acha quem o pedinte já pode ver: não serve para descobrir quem é o suspeito
        for (const [sid, pl] of this.state.players.entries()) {
          if (pl.name === targetName && !this.oculto(client.sessionId, sid)) { target = pl; break; }
        }
      }
      if (!target) return this.notify(client.sessionId, targetName ? `Jogador "${targetName}" não está nesta zona.` : "Jogador não está nesta zona.");
      client.send(Evt.Inspect, this.inspectSnapshot(target));
    });

    // chat por canais: global (todas as zonas) | local (esta zona, por proximidade) | grupo | sussurro (um jogador, por nome).
    // O cliente manda só texto, canal e destino; nome do remetente, alcance e membros são decididos aqui.
    this.onMessage(Msg.Chat, (client, p: { text?: unknown; canal?: unknown; para?: unknown }) => {
      if (!this.allow(client)) return;
      // comandos de moderação (/silenciar, /banir, /desbanir, /denuncias) nunca vão ao chat
      if (typeof p?.text === "string" && parseComandoAdmin(p.text)) { void this.comandoAdmin(client, p.text); return; }
      const pl = this.state.players.get(client.sessionId);
      if (!pl) return;
      const canal: CanalChat = p?.canal === undefined ? "global" : canalValido(p.canal) ? p.canal : "global";
      if (p?.canal !== undefined && !canalValido(p.canal)) return this.notify(client.sessionId, "Canal de chat inválido.");
      if (canal === "grupo") return this.chatGrupo(client, pl, p?.text);
      if (canal === "sussurro") {
        const alvo = achaJogadorOnline(p?.para);
        if (!alvo) return this.notify(client.sessionId, "Jogador não encontrado ou offline.");
        if (alvo.sid === client.sessionId) return this.notify(client.sessionId, "Você não pode sussurrar para si mesmo.");
        const text = this.chatText(client, p?.text);
        if (!text) return;
        const ev = { name: pl.name, text, canal: "sussurro" as const };
        alvo.room.clients.getById(alvo.sid)?.send(Evt.Chat, { ...ev, id: client.sessionId });
        client.send(Evt.Chat, { ...ev, id: client.sessionId, para: alvo.nome }); // eco ao remetente
        return;
      }
      const text = this.chatText(client, p?.text);
      if (!text) return;
      if (canal === "local") {
        for (const c of this.clients) {
          const o = this.state.players.get(c.sessionId);
          if (o && (c.sessionId === client.sessionId || noAlcanceLocal(pl.x, pl.y, o.x, o.y))) c.send(Evt.Chat, { id: client.sessionId, name: this.nomeVisto(c.sessionId, client.sessionId), text, canal: "local" });
        }
        return;
      }
      for (const s of active.values()) s.room.clients.getById(s.sid)?.send(Evt.Chat, { id: client.sessionId, name: s.room.nomeVisto(s.sid, client.sessionId), text, canal: "global" });
    });
    this.onMessage(Msg.NomesSync, (client) => { if (this.allow(client)) this.nomesEnviados.delete(client.sessionId); });
    // denúncia de jogador (menu do jogador): grava na tabela `denuncias`
    this.onMessage(Msg.Report, (client, p: { name?: unknown; id?: unknown; motivo?: unknown }) => void this.denunciar(client, p));
    // chat do grupo (/g): mesmas regras de limite, taxa e sanitização; vai só aos membros, em qualquer zona
    this.onMessage(Msg.PartyChat, (client, p: { text?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.chatGrupo(client, pl, p?.text);
    });
    // grupo: o cliente só PEDE (por nome de personagem); o servidor valida tudo em game/party.ts
    const partyOp = (type: string, op: (charId: string, name: unknown) => Result) =>
      this.onMessage(type, (client, p: { name?: unknown }) => {
        if (!this.allow(client)) return;
        const pl = this.state.players.get(client.sessionId);
        if (!pl || pl.traveling) return;
        const r = op(pl.charId, p?.name);
        if (!r.ok) this.notify(client.sessionId, r.error);
      });
    partyOp(Msg.PartyInvite, (id, name) => parties.invite(id, name));
    partyOp(Msg.PartyJoin, (id, name) => parties.requestJoin(id, name));
    partyOp(Msg.PartyKick, (id, name) => parties.kick(id, name));
    partyOp(Msg.PartyLead, (id, name) => parties.lead(id, name));
    partyOp(Msg.PartyAccept, (id) => parties.accept(id));
    partyOp(Msg.PartyDecline, (id) => parties.decline(id));
    partyOp(Msg.PartyLeave, (id) => parties.leave(id));
    this.onMessage(Msg.PartySync, (client) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) parties.resync(pl.charId);
    });
    // PvP: { on: boolean }. Entrar/sair exige canalizar PVP_CHANNEL_S sem receber dano (o servidor conta e cancela)
    this.onMessage(Msg.Pvp, (client, p: { on?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || typeof p?.on !== "boolean") return;
      this.requestPvp(client.sessionId, pl, p.on);
    });
    // Clérigo: escolhe o Q (0 = cura em área, 1 = cura focada). Só fora de combate; o servidor decide.
    // auto-poção: o limiar (0..90, passo 5) é limitado aqui e gravado; 0 desliga. O cliente só pede.
    this.onMessage(Msg.AutoPot, (client, p: { at?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || typeof p?.at !== "number") return;
      const at = clampAutoPot(p.at);
      if (pl.autoPotAt === at) return;
      pl.autoPotAt = at;
      if (pl.charId) this.repo.setAutoPot(pl.charId, at).catch((e) => console.error("[db] falha ao gravar a auto-poção:", (e as Error).message));
    });
    // variações de habilidade (C2.2): só na cidade; o servidor confere nível, classe e slot, grava e sincroniza
    this.onMessage(Msg.Variacao, (client, p: { slot?: unknown; id?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.escolherVariacao(client.sessionId, pl, p);
    });
    // talentos (C2.3): gastar é livre; o servidor confere pontos, máximo e porta do ramo. Reset só na cidade (ver resetarTalentos).
    this.onMessage(Msg.Talento, (client, p: { id?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.escolherTalento(client.sessionId, pl, p);
    });
    this.onMessage(Msg.TalentoResetar, (client) => {
      if (!this.allow(client)) return;
      this.resetarTalentos(client);
    });
    // builds (C2.4): salvar e aplicar só na cidade e fora de combate (o servidor recusa com o motivo); renomear vale em qualquer lugar
    this.onMessage(Msg.LoadoutSalvar, (client, p: { slot?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.salvarLoadout(client.sessionId, pl, p);
    });
    this.onMessage(Msg.LoadoutAplicar, (client, p: { slot?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.aplicarLoadout(client.sessionId, pl, p);
    });
    this.onMessage(Msg.LoadoutNome, (client, p: { slot?: unknown; nome?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.renomearLoadout(pl, p);
    });
    // equipamento do build (C3.6): mesma regra de cidade e sem combate recente; o conjunto vestido vai para o slot e volta com um clique
    this.onMessage(Msg.LoadoutEquipSalvar, (client, p: { slot?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.salvarEquipLoadout(client.sessionId, pl, p);
    });
    this.onMessage(Msg.LoadoutEquipAplicar, (client, p: { slot?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.aplicarEquipLoadout(client.sessionId, pl, p);
    });
    this.onMessage(Msg.SlotEscolha, (client, p: { slot?: unknown; i?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (pl) this.escolherSkillPeca(client.sessionId, pl, p);
    });
    this.onMessage(Msg.QMode, (client, p: { mode?: unknown }) => {
      if (!this.allow(client)) return;
      const pl = this.state.players.get(client.sessionId);
      if (!pl || pl.dead || pl.traveling || (p?.mode !== 0 && p?.mode !== 1)) return;
      if (pl.cls !== "cleric") return this.notify(client.sessionId, "Só o Clérigo escolhe o tipo de Q.");
      if (pl.qMode === p.mode) return;
      const wait = QMODE_SWAP_S - (this.t - pl.combatAt);
      if (wait > 0) return this.notify(client.sessionId, `Troque o Q fora de combate (${Math.ceil(wait)}s).`);
      pl.qMode = p.mode;
      this.notifyOk(client.sessionId, p.mode === 1 ? "Q: Cura Focada (um aliado, mais forte)" : "Q: Cura em Área (todos em volta, mais fraca)");
    });
    // quests (C1.1): o servidor decide tudo; o cliente só pede
    this.onMessage(Msg.QuestAccept, (client, p: { id?: unknown }) => { if (this.allow(client)) this.questAceitar(client.sessionId, p?.id); });
    this.onMessage(Msg.QuestDeliver, (client, p: { id?: unknown }) => { if (this.allow(client)) this.questEntregar(client.sessionId, p?.id); });
    this.onMessage(Msg.QuestTalk, (client, p: { npc?: unknown }) => { if (this.allow(client)) this.questFalar(client.sessionId, p?.npc); });
    // dicas contextuais (C1.6): o servidor só grava ids da lista fixa do shared; cada dica fica uma vez por personagem
    this.onMessage(Msg.DicaVista, (client, p: { id?: unknown }) => { if (this.allow(client)) this.dicaVista(client.sessionId, p?.id); });
    this.onMessage(Msg.DicasSync, (client) => { void this.sendDicas(client.sessionId); });
    this.onMessage(Msg.QuestSync, (client) => {
      const pl = this.state.players.get(client.sessionId);
      if (!pl) return;
      this.sendQuests(client.sessionId, pl);
      client.send(Evt.QuestDefs, { defs: [...DEFS.values()] } satisfies QuestDefsEvent);
    });
    if (process.env.QUEST_TEST === "1" && process.env.NODE_ENV !== "production") {
      // só nos testes automatizados (QUEST_TEST=1, nunca em produção): simula abates de um tipo numa zona, para testar a progressão sem combate longo
      this.onMessage("quest_teste_abate", (client, p: { kind?: unknown; zona?: unknown }) => {
        const pl = this.state.players.get(client.sessionId);
        if (pl && typeof p?.kind === "string" && typeof p?.zona === "number") this.questAbate(client.sessionId, pl, p.kind, p.zona);
      });
      // teleporte: as bandeiras do tutorial ficam longe e o CI corta cada suíte em 5 minutos
      this.onMessage("quest_teste_ir", (client, p: { x?: unknown; y?: unknown }) => {
        const pl = this.state.players.get(client.sessionId);
        if (pl && typeof p?.x === "number" && typeof p?.y === "number") { pl.x = pl.tx = p.x; pl.y = pl.ty = p.y; }
      });
      // entrega sem conferir a distância: quem recebe pode estar escondido em outra zona (a travessia a pé é longa demais para o CI)
      this.onMessage("quest_teste_entregar", (client, p: { id?: unknown }) => this.questEntregar(client.sessionId, p?.id, true));
    }
    this.onMessage(Msg.InvSync, (client) => {
      if (!this.allow(client)) return;
      const p = this.state.players.get(client.sessionId);
      if (p) this.sendInv(client.sessionId, p);
    });
    this.onMessage(Msg.InvUse, (client, p: { slot?: unknown }) => this.invOp(client, (pl) => this.usePotion(client.sessionId, pl, p?.slot)));

    // Baú da cidade: o servidor confere a distância a CADA pedido, valida os espaços e grava bolsa+baú numa transação só
    this.onMessage(Msg.VaultOpen, (client) => void this.vaultOp(client, () => ({ ok: true })));
    this.onMessage(Msg.VaultDeposit, (client, p: { slot?: unknown; qty?: unknown; to?: unknown }) => void this.vaultOp(client, (pl, v) => deposit(pl.inv, v, p?.slot, p?.qty, p?.to ?? undefined)));
    this.onMessage(Msg.VaultWithdraw, (client, p: { slot?: unknown; qty?: unknown; to?: unknown }) => void this.vaultOp(client, (pl, v) => withdraw(pl.inv, v, p?.slot, p?.qty, p?.to ?? undefined)));
    this.onMessage(Msg.VaultMove, (client, p: { from?: unknown; to?: unknown }) => void this.vaultOp(client, (_pl, v) => moveInVault(v, p?.from, p?.to)));
    this.onMessage(Msg.VaultCoins, (client, p: { coin?: unknown; amount?: unknown; dir?: unknown }) => void this.vaultOp(client, (pl, v) => moveCoins(pl.inv, v, p?.coin, p?.amount, p?.dir)));

    this.setSimulationInterval((dtMs) => this.tick(dtMs / 1000), 1000 / TICK_RATE);
  }

  // ------------------------------------------------------------------ travessia entre zonas
  /** Aprova a travessia: congela o jogador, grava progresso E a nova zona no banco e só então avisa o cliente (que entra na sala nova). */
  // ------------------------------------------------------------------ baú da cidade
  /** Operação no baú pessoal: abre/lê do banco na 1ª vez, valida distância e estado, aplica, grava (bolsa+baú juntos) e devolve as fotografias. */
  private async vaultOp(client: Client, op: (p: Player, v: Vault) => { ok: true } | { ok: false; error: string }) {
    if(this.duelFor(client.sessionId)?.[1].active)return this.notify(client.sessionId,"Termine o duelo para usar o baú.");
    if (!this.allow(client)) return;
    if (this.gmTravado(client.sessionId)) return;
    const p = this.state.players.get(client.sessionId);
    const at = this.zone.vault;
    if (!p || p.dead || p.traveling || p.vaultBusy) return;
    if (!at || dist(p.x, p.y, at.x, at.y) > VAULT_REACH) return this.notify(client.sessionId, "Chegue mais perto do baú.");
    if (p.trading) return this.notify(client.sessionId, "Termine ou cancele a troca primeiro.");
    p.vaultBusy = true; // uma operação por vez por jogador (a carga do banco é assíncrona)
    try {
      if (!p.vault) p.vault = await this.repo.loadVault(p.charId);
      if (!this.state.players.has(client.sessionId) || p.dead || p.traveling) return;
      const r = op(p, p.vault);
      if (!r.ok) this.notify(client.sessionId, r.error);
      else {
        p.invDirty = p.vaultDirty = true;
        this.refreshStats(p);
        void this.save(p); // grava bolsa e baú na mesma transação (na fila do jogador)
        this.sendInv(client.sessionId, p);
      }
      client.send(Evt.Vault, vaultSnapshot(p.vault));
    } catch (e) {
      console.error("[baú] falha:", (e as Error).message);
      this.notify(client.sessionId, "O baú não respondeu. Tente de novo.");
    } finally {
      p.vaultBusy = false;
    }
  }

  /** Ponto de nascimento: o `spawn` real da zona (o cliente e os testes de chegada usam sempre este). */
  private spawnPoint(_bot: boolean): { x: number; y: number } {
    return this.zone.spawn;
  }

  /** começa a contar a bolha de chegada (o dono é avisado para mostrar o tempo restante) */
  private startShield(id: string, p: Player, s = ARRIVAL_SHIELD_S) {
    p.shield = true;
    p.shieldPending = false;
    p.shieldUntil = this.t + s;
    this.clients.getById(id)?.send(Evt.Shield, { ms: s * 1000 });
  }

  /** a bolha estoura na hora: o jogador agiu (atacou, usou habilidade, causou dano) */
  private breakShield(p: Player) {
    if (!p.shield) return;
    p.shield = false;
    p.shieldPending = false;
    p.shieldUntil = 0;
  }

  private async travel(id: string, p: Player, portal: Pick<PortalDef, "to">, fromDeath = false) {
    if(this.duelFor(id))return this.notify(id,"Termine o duelo antes de viajar.");
    if (p.traveling || !ZONES[portal.to]) return;
    if (!fromDeath) { // em combate não se atravessa nem se usa o portão (a morte leva à cidade normalmente)
      const wait = TRAVEL_COMBAT_LOCK_S - (this.t - p.combatAt);
      if (wait > 0) {
        if (this.t - p.travelNoteAt > 2) { p.travelNoteAt = this.t; this.notify(id, `Em combate: espere ${Math.ceil(wait)}s para atravessar.`); this.clients.getById(id)?.send(Evt.TravelDenied, {}); }
        return;
      }
      const espera = p.travelOkAt - this.t; // acabou de chegar por um portal: espera antes de atravessar de novo
      if (espera > 0) {
        if (this.t - p.travelNoteAt > 2) { p.travelNoteAt = this.t; this.notify(id, `Recém-chegado: espere ${Math.ceil(espera)}s para viajar de novo.`); this.clients.getById(id)?.send(Evt.TravelDenied, {}); }
        return;
      }
    }
    p.traveling = true;
    p.tx = p.x;
    p.ty = p.y;
    p.invulnUntil = this.t + 30;
    this.interruptPvp(id, p);
    try {
      await this.save(p);
      await this.repo.setZone(p.charId, portal.to);
    } catch (e) {
      console.error("[zona] falha ao gravar a travessia:", (e as Error).message);
      p.traveling = false; // não atravessa sem gravar: tenta de novo quando pisar no portal outra vez
      p.invulnUntil = 0;
      if (fromDeath) p.deadUntil = this.t + 2; // morto: tenta de novo em 2 s
      this.clients.getById(id)?.send(Evt.TravelDenied, {}); // o cliente tira a tela de load
      return this.notify(id, "A passagem falhou. Tente de novo.");
    }
    arrivals.set(p.charId, fromDeath ? 0 : this.zone.id); // 0 = sem portal de origem: nasce no ponto de nascimento da cidade
    this.clients.getById(id)?.send(Evt.Travel, { zone: portal.to });
    setTimeout(() => this.clients.getById(id)?.leave(4010), 3000); // se o cliente não sair sozinho, o servidor o solta
  }

  // ------------------------------------------------------------------ Retorno à cidade (T)
  /** custo do retorno agora: casas ocupadas da mochila + IP do equipamento que está vestido (servidor decide) */
  private custoRetornoDe(p: Player): number {
    const slots = p.inv.slots.filter((s) => s !== null).length;
    return custoRetorno(slots, poderDoEquipamento(p.cls as CharClass, p.level, equipAtivo(p.inv), p.prof));
  }

  private recargaRetornoS(charId: string): number {
    return recargaRetornoRestanteS(charId, Date.now());
  }

  /** trocar equipamento no meio do retorno cancela a canalização */
  private trocaEquipRetorno(id: string) {
    const pl = this.state.players.get(id);
    if (pl) this.cancelarRetorno(id, pl, "equip");
  }

  private retornoEvt(id: string, e: RetornoEvent) {
    this.clients.getById(id)?.send(Evt.Retorno, e);
  }

  private pedirRetorno(id: string, p: Player, confirmar: boolean) {
    if (p.dead || p.traveling || p.retornoChan) return;
    if (this.zone.id === HUB_ZONE) return this.notify(id, "Você já está em Brasalume.");
    if (this.duelFor(id)) return this.notify(id, "Termine o duelo antes de voltar à cidade.");
    if (p.pvpChan !== 0) return this.notify(id, "Espere a mudança de PvP terminar para voltar à cidade.");
    const recarga = this.recargaRetornoS(p.charId);
    if (recarga > 0) {
      this.retornoEvt(id, { s: "cd", seg: Math.ceil(recarga) });
      return this.notify(id, `Retorno em recarga: espere ${Math.ceil(recarga)}s.`);
    }
    const custo = this.custoRetornoDe(p);
    if (!confirmar) { this.retornoEvt(id, { s: "info", custo, seg: RETORNO_CANAL_S }); return; }
    if (this.t - p.combatAt < TRAVEL_COMBAT_LOCK_S) return this.notify(id, `Em combate: espere ${Math.ceil(TRAVEL_COMBAT_LOCK_S - (this.t - p.combatAt))}s para voltar à cidade.`);
    if (p.travelOkAt > this.t) return this.notify(id, "Recém-chegado: espere um pouco para voltar à cidade.");
    if (!this.standingStill(p)) return this.notify(id, "Pare para iniciar o retorno.");
    if (p.inv.iron < custo) {
      this.retornoEvt(id, { s: "info", custo, seg: RETORNO_CANAL_S, why: "cost" });
      return this.notify(id, `Tostões insuficientes para o retorno (precisa de ${custo}).`);
    }
    p.tx = p.x; p.ty = p.y;
    p.retornoChan = true;
    p.retornoChanUntil = this.t + RETORNO_CANAL_S;
    this.retornoEvt(id, { s: "start", custo, seg: RETORNO_CANAL_S });
  }

  /** qualquer interrupção: cancela a canalização e a recarga começa por inteira (como um uso completo) */
  private cancelarRetorno(id: string, p: Player, why: NonNullable<RetornoEvent["why"]>, msg?: string) {
    if (!p.retornoChan) return;
    p.retornoChan = false;
    marcarRecargaRetorno(p.charId, Date.now());
    this.retornoEvt(id, { s: "cancel", why, seg: RETORNO_RECARGA_S });
    this.notify(id, msg ?? `Retorno cancelado: recarga de ${RETORNO_RECARGA_S}s.`);
  }

  private updateRetorno(id: string, p: Player) {
    if (!p.retornoChan) return;
    if (p.dead) return this.cancelarRetorno(id, p, "death", "Retorno cancelado: você caiu.");
    if (p.stunned || p.stunUntil > this.t) return this.cancelarRetorno(id, p, "stun");
    if (p.dashLeft > 0) return this.cancelarRetorno(id, p, "dodge");
    if (!this.standingStill(p)) return this.cancelarRetorno(id, p, "move");
    if (this.t < p.retornoChanUntil) return;
    // conclusão: cobra só agora, com o custo recalculado, e viaja pela mesma rotina das travessias
    p.retornoChan = false;
    const custo = this.custoRetornoDe(p);
    if (p.inv.iron < custo) return this.cancelarRetorno(id, p, "cost", `Retorno cancelado: faltam tostões (custo ${custo}).`);
    if (this.t - p.combatAt < TRAVEL_COMBAT_LOCK_S || p.travelOkAt > this.t) return this.cancelarRetorno(id, p, "travel", "Retorno cancelado: não é possível viajar agora.");
    p.inv.iron -= custo;
    p.invDirty = true;
    this.sendInv(id, p);
    marcarRecargaRetorno(p.charId, Date.now());
    this.retornoEvt(id, { s: "done", custo, seg: RETORNO_RECARGA_S });
    this.notify(id, `Retorno a Brasalume: ${custo} tostões. Recarga de ${RETORNO_RECARGA_S}s.`);
    void this.travel(id, p, { to: HUB_ZONE });
  }

  // ------------------------------------------------------------------ PvP
  private pvpEvt(id: string, s: "start" | "cancel" | "stop" | "on" | "off", why?: "move" | "act" | "damage") {
    this.clients.getById(id)?.send(Evt.Pvp, { s, why });
  }

  /** parado de verdade: sem destino pendente e sem deslocamento (avanço/esquiva) em curso */
  private standingStill(p: Player) {
    return p.dashLeft <= 0 && Math.hypot(p.tx - p.x, p.ty - p.y) < 0.05;
  }

  /** liga/desliga o modo. Já estar no estado pedido não faz nada; pedir o contrário no meio da canalização a cancela. */
  private requestPvp(id: string, p: Player, on: boolean) {
    // o PvP agora vale SÓ na Arena Sangrenta (zona com `pvp`), e lá ele já está ligado o tempo todo: o pedido manual não existe mais
    if (this.zone.safe) return this.notify(id, "A cidade é um lugar de paz: o PvP não existe aqui.");
    if (this.zone.pacifica) return this.notify(id, `${this.zone.name} é uma zona pacífica: o PvP não existe aqui.`);
    if (this.zone.pvp) { if (!on) this.notify(id, "Na arena o PvP vale o tempo todo: não há como sair dele."); return; }
    if (this.zone.risco === "preta") { if (!on) this.notify(id, `Na ${this.zone.name} o PvP vale o tempo todo: não há como sair dele.`); return; }
    if (this.zone.risco !== "amarela") return this.notify(id, "O PvP só existe na Arena Sangrenta e nas zonas de risco.");
    // zona amarela: o jogador liga e desliga de propósito, canalizando parado
    if (p.pvpChan !== 0) { // pedir o contrário no meio da canalização a cancela
      if ((p.pvpChan === 1) !== on) { p.pvpChan = 0; this.pvpEvt(id, "stop"); }
      return;
    }
    if (p.pvp === on || p.dead || p.traveling) return;
    const desde = this.t - (on ? p.hurtAt : p.combatAt); // para sair vale também o dano causado: não se foge do PvP no meio da luta
    if (desde < PVP_NO_DAMAGE_S) return this.notify(id, `Em combate: espere ${Math.ceil(PVP_NO_DAMAGE_S - desde)}s para ${on ? "entrar no" : "sair do"} PvP.`);
    if (p.dashLeft > 0) return;
    p.tx = p.x; p.ty = p.y;
    p.pvpChan = on ? 1 : 2;
    p.pvpChanUntil = this.t + PVP_CHANNEL_S;
    this.pvpEvt(id, "start");
  }

  private avisarRisco(id: string, p: Player, zona: number) {
    p.tx = p.x; p.ty = p.y;
    this.clients.getById(id)?.send(Evt.Risco, { zone: zona } satisfies RiscoEvent);
  }

  /** a zona tem dano entre jogadores? (arena, amarela e preta; a cidade só pelo duelo) */
  private zonaDePvp(): boolean {
    return this.zone.pvp === true || this.zone.risco === "amarela" || this.zone.risco === "preta";
  }

  /** morreu para outro jogador: a mochila cai? Preta: sempre. Amarela: só com os dois no PvP. Fora delas (arena, duelo): nunca. */
  private perdeMochila(id: string, p: Player, autor?: string): boolean {
    if (!autor || autor === id) return false;
    if (this.zone.risco === "preta") return true;
    return this.zone.risco === "amarela" && p.pvp && this.state.players.get(autor)?.pvp === true;
  }

  /**
   * A mochila cai no chão. Roda na fila de gravação do jogador (depois de troca, mercado ou entrega em andamento): tira os itens da memória,
   * grava a mochila vazia e a volta a Brasalume numa transação e SÓ ENTÃO os põe no chão. Nada fica em dois lugares; se a gravação falhar, voltam.
   * Item vinculado do Modo Deus, equipamento vestido e moedas ficam com o dono.
   */
  private derrubarMochila(id: string, p: Player) {
    const x = p.x, y = p.y, charId = p.charId;
    this.quedas++;
    this.autoDispose = false; // a sala fica de pé enquanto houver mochila caída
    p.saveChain = p.saveChain.then(async () => {
      const levados: [number, InvStack][] = [];
      p.inv.slots.forEach((s, i) => { if (s && !bloqueioGm(s)) { levados.push([i, s]); p.inv.slots[i] = null; } });
      try { // mochila vazia também grava: quem morreu já consta em Brasalume mesmo que desconecte agora
        await this.repo.saveQueda(charId, this.repo.inventoryRows(p.inv), HUB_ZONE);
      } catch (e) {
        for (const [i, s] of levados) if (!p.inv.slots[i]) p.inv.slots[i] = s; else addItem(p.inv, s.id, s.qty, s.af, s.rf, s.gm, s.gmv, s.du);
        p.invDirty = true;
        console.error("[queda] falha ao gravar, a mochila fica com o dono:", (e as Error).message);
        return;
      }
      for (const g of this.spawnGround(levados.map(([, s]) => ({ id: s.id, qty: s.qty, af: s.af, rf: s.rf, gm: s.gm, du: s.du })), x, y, "", 0)) g.bolsa = true;
      if (!levados.length) return;
      this.sendInv(id, p);
      this.notify(id, "Você foi abatido: os itens da mochila ficaram caídos no chão.");
    }).catch((e) => console.error("[queda] falhou:", (e as Error).message)).finally(() => { this.quedas--; });
    anotarGravacao(charId, p.saveChain);
  }

  /** dano, movimento ou ação interrompem a canalização na hora (`why` diz o motivo ao jogador) */
  private interruptPvp(id: string, p: Player, why?: "move" | "act" | "damage") {
    if (p.pvpChan === 0) return;
    p.pvpChan = 0;
    this.pvpEvt(id, "cancel", why);
  }

  private updatePvp(id: string, p: Player) {
    if (p.pvpChan !== 0 && !this.standingStill(p)) return this.interruptPvp(id, p, "move");
    if (p.pvpChan === 0 || this.t < p.pvpChanUntil) return;
    p.pvp = p.pvpChan === 1;
    p.pvpChan = 0;
    this.pvpEvt(id, p.pvp ? "on" : "off");
  }

  /** dano de jogador em jogador: só se AMBOS estão em PvP (quem não está nunca é alvo) */
  private canPvpHit(by: string, o: Player, oid: string): boolean {
    if(this.zone.safe)return this.dueling(by,oid)&&!o.dead&&!o.shield&&this.t>=o.invulnUntil;
    if (!this.zonaDePvp() || oid === by || o.dead || !o.pvp || o.shield || this.t < o.invulnUntil || o.gmInvuln || (o.gm && o.gmInvis)) return false; // PvP: arena e zonas de risco (Modo Deus: invisível ou invulnerável não é alvo)
    const a = this.state.players.get(by);
    if (!a || a.dead || !a.pvp) return false;
    return !(a.party && a.party === o.party); // membros do mesmo grupo nunca se ferem
  }

  /** inimigo de quem agiu no PvP (os dois em PvP e de grupos diferentes): curas, bônus e área de apoio só valem para aliados */
  private hostile(byId: string, by: Player, oid: string, o: Player): boolean {
    if (this.dueling(byId, oid)) return true;
    if (oid === byId || (by.party && by.party === o.party)) return false;
    if (this.zone.pvp || this.zone.risco === "preta") return true; // todos contra todos: fora do grupo é hostil
    if (this.zone.risco === "amarela") return o.pvp; // quem ligou o PvP só recebe apoio do próprio grupo
    return by.pvp && o.pvp;
  }

  /** controle de jogador (PvP), com as mesmas regras dos inimigos: atordoa (não age nem anda), enraíza e puxa. Cancela a canalização de quem é afetado. */
  private stunPlayer(oid: string, o: Player, s: number) {
    if (o.dead || this.t < o.ccImmuneUntil) return;
    const m = aplicarResistenciaCc(o.ccHist, "stun", this.t); // resistência progressiva: 100%, 50%, 25% e depois não aplica
    if (m <= 0) return;
    o.stunUntil = Math.max(o.stunUntil, this.t + duracaoControle(s, o.gear.af.ccResist) * m); // Vontade de Ferro (afixo)
    o.dashLeft = 0; // corta a esquiva ou investida no meio
    this.interruptPvp(oid, o, "damage");
    this.cancelarRetorno(oid, o, "stun");
  }

  /** Enraíza o jogador (PvP). Devolve a duração aplicada em segundos (0 = não aplicou: morto, imune ou já resistente). */
  private rootPlayer(oid: string, o: Player, s: number): number {
    if (o.dead || this.t < o.ccImmuneUntil) return 0;
    const m = aplicarResistenciaCc(o.ccHist, "root", this.t);
    if (m <= 0) return 0;
    const dur = duracaoControle(raizEmJogador(s), o.gear.af.ccResist) * m; // raiz máx. 2 s em jogador; Vontade de Ferro (afixo)
    o.rootUntil = Math.max(o.rootUntil, this.t + dur);
    this.interruptPvp(oid, o, "damage");
    return dur;
  }

  /** Lentidão em jogador (PvP): maior efeito ativo, sem soma, teto LENTIDAO_TETO_PCT; a duração encurta com Vontade de Ferro. `depoisDe` (s) empurra o fim: a lentidão só pesa depois da raiz (Correntes). */
  private slowPlayer(o: Player, pct: number, s: number, depoisDe = 0) {
    if (o.dead || pct <= 0 || s <= 0) return;
    const ativo = this.t < o.slowUntil;
    o.slowPct = lentidaoEfetiva(ativo ? o.slowPct : 0, pct);
    o.slowUntil = Math.max(ativo ? o.slowUntil : 0, this.t + depoisDe + duracaoControle(s, o.gear.af.ccResist));
  }

  /** Quebra de armadura em jogador (PvP): maior efeito ativo, sem soma, teto QUEBRA_TETO_PCT; guarda como fração (0,2 = +20% de dano recebido). */
  private shredPlayer(o: Player, pct: number, s: number) {
    if (o.dead || pct <= 0 || s <= 0) return;
    const ativo = this.t < o.shredUntil;
    o.shredPct = quebraEfetiva(ativo ? o.shredPct * 100 : 0, pct) / 100;
    o.shredUntil = Math.max(ativo ? o.shredUntil : 0, this.t + s);
  }

  /** Empurrão em jogador (PvP): desloca `tiles` para longe do ponto de origem, sujeito à resistência a deslocamento e à imunidade. Raiz impede. */
  private knockPlayer(oid: string, o: Player, fromX: number, fromY: number, tiles: number) {
    if (o.dead || this.t < o.ccImmuneUntil || this.t < o.rootUntil) return;
    const m = aplicarResistenciaCc(o.ccHist, "push", this.t);
    if (m <= 0) return;
    const d = dist(o.x, o.y, fromX, fromY) || 1, k = tiles * m;
    let nx = o.x, ny = o.y;
    for (let st = 0.25; st <= k + 1e-6; st += 0.25) { // anda em passos e para antes de qualquer bloqueio
      const tx = clamp(o.x + ((o.x - fromX) / d) * st, 0, this.zone.w - 1), ty = clamp(o.y + ((o.y - fromY) / d) * st, 0, this.zone.h - 1);
      if (this.mapaCidade && !this.canStandInTown(tx, ty)) break;
      nx = tx; ny = ty;
    }
    o.pullUntil = this.t + 0.25; o.pullX = nx; o.pullY = ny;
    this.interruptPvp(oid, o, "damage");
  }

  /** Debuffs de um golpe sobre um jogador (PvP): os mesmos que valem contra monstros, com imunidade, resistência e tetos. Provocar NÃO entra: só afeta monstros. */
  private debuffsEmJogador(oid: string, o: Player, cc?: { stunS?: number; rootS?: number; rootPvpS?: number; slowPct?: number; slowS?: number; shredPct?: number; shredS?: number }) {
    if (!cc) return;
    if (cc.stunS) this.stunPlayer(oid, o, cc.stunS);
    const raizS = cc.rootS ? (cc.rootPvpS ? Math.min(cc.rootS, cc.rootPvpS) : cc.rootS) : 0; // rootPvpS: teto da própria skill contra jogadores (Meteoro: 1,5 s)
    const raiz = raizS ? this.rootPlayer(oid, o, raizS) : 0;
    if (cc.slowPct) this.slowPlayer(o, cc.slowPct, cc.slowS ?? 3, raiz); // raiz + lentidão na mesma ação (Correntes): a lentidão começa quando a raiz acaba
    if (cc.shredPct) this.shredPlayer(o, cc.shredPct, cc.shredS ?? 5);
  }

  /** Dano de área em jogadores (PvP) com os debuffs do golpe. Devolve quantos jogadores acertou (gatilhos "ao acertar" contam monstros E jogadores). `forceCrit`: crítico garantido (2º golpe do Golpe Cruzado). */
  private hitPlayers(by: string, baseDmg: number, inArea: (o: Player) => boolean, cc?: { stunS?: number; rootS?: number; rootPvpS?: number; slowPct?: number; slowS?: number; shredPct?: number; shredS?: number }, acc?: { dano: number }, forceCrit = false): number {
    let n = 0;
    this.state.players.forEach((o, oid) => {
      if (!this.canPvpHit(by, o, oid) || !inArea(o)) return;
      n++;
      const feito = this.damagePvp(by, oid, o, baseDmg, forceCrit);
      if (acc) acc.dano += feito; // acumula o dano EFETIVO (o Martelo Sagrado cura por ele)
      if(this.zone.safe&&!this.dueling(by,oid))return;
      this.debuffsEmJogador(oid, o, cc);
    });
    return n;
  }

  /** chance de crítico de quem atacou: base + equipamento + kit da arma */
  private critChance(by: string): number {
    const pl = this.state.players.get(by), g = pl?.gear;
    return CRIT.chance + (g ? g.crit + (g.kit.crit ?? 0) : 0) / 100 + (pl && this.t < pl.critUntil ? pl.critBonus / 100 : 0);
  }

  /** Devolve o dano EFETIVO: a vida que o jogador realmente perdeu (barreira, absorção, bolha e cidade segura contam zero). O Martelo Sagrado cura por ele. */
  private damagePvp(by: string, oid: string, o: Player, baseDmg: number, forceCrit = false): number {
    const fixo = danoFixo();
    const crit = forceCrit || (!fixo && Math.random() < this.critChance(by));
    const variance = fixo ? 1 : 1 + (Math.random() * 2 - 1) * DAMAGE_VARIANCE;
    const antes = o.hp;
    this.damagePlayer(oid, o, Math.max(1, baseDmg * variance * (crit ? CRIT.mult : 1)), by, crit);
    return Math.max(0, antes - o.hp);
  }

  /** chat de grupo: só para os membros, em qualquer zona; mesmas regras de limite, taxa e silenciamento */
  private chatGrupo(client: Client, pl: Player, raw: unknown) {
    if (!pl.party) return this.notify(client.sessionId, "Você não está em um grupo.");
    const text = this.chatText(client, raw);
    if (text) parties.sendToParty(pl.charId, Evt.PartyChat, { name: pl.name, text });
  }

  /** valida, limpa e aplica a taxa do chat (zona e grupo dividem o mesmo limite); "" = descartar */
  private chatText(client: Client, raw: unknown, max = CHAT_MAX_LEN): string {
    if (typeof raw !== "string") return "";
    const ate = silenciadoAte(this.userIds.get(client.sessionId));
    if (ate && ate > Date.now()) { this.notify(client.sessionId, `Você está silenciado até ${horaLegivel(ate)}.`); return ""; }
    if (raw.length > max) { this.notify(client.sessionId, `Mensagem longa demais (máx. ${max} caracteres).`); return ""; }
    const text = cleanChat(raw);
    if (!text) return "";
    const now = Date.now();
    const recent = (this.chatAt.get(client.sessionId) ?? []).filter((t) => now - t < ZoneRoom.CHAT_WINDOW_MS);
    if (recent.length >= ZoneRoom.CHAT_MAX_IN_WINDOW) {
      this.chatAt.set(client.sessionId, recent);
      this.notify(client.sessionId, "Calma! Você está falando rápido demais.");
      return "";
    }
    recent.push(now);
    this.chatAt.set(client.sessionId, recent);
    return text;
  }

  // ------------------------------------------------------------------ moderação (C0.6)
  /** aviso para a conta, se ela estiver online em alguma zona */
  private avisarConta(contaId: string, text: string) {
    const s = active.get(contaId);
    if (s) s.room.notify(s.sid, text);
  }

  /** comandos de admin (já reconhecidos como comando): só para contas em ADMIN_ACCOUNT_IDS */
  private async comandoAdmin(client: Client, texto: string) {
    const cmd = parseComandoAdmin(texto) as ComandoAdmin;
    if (!isAdmin(this.userIds.get(client.sessionId))) return this.notify(client.sessionId, "Comando reservado a administradores.");
    try {
      if (cmd.tipo === "uso") return this.notify(client.sessionId, cmd.texto);
      if (cmd.tipo === "anuncio") {
        this.dispararAnuncio(cmd.texto || undefined);
        return this.notify(client.sessionId, "Anúncio de FrixeP Online transmitido ao chat!");
      }
      if (cmd.tipo === "denuncias") {
        const lista = await this.repo.denunciasAbertas();
        if (!lista.length) return this.notify(client.sessionId, "Nenhuma denúncia aberta.");
        for (const d of lista) this.notify(client.sessionId, `Denúncia #${d.id} contra ${d.nome}: ${d.motivo}`);
        return;
      }
      const alvo = await this.repo.findCharacterByName(cmd.nome);
      if (!alvo) return this.notify(client.sessionId, `Jogador "${cmd.nome}" não encontrado.`);
      if (cmd.tipo === "silenciar") {
        const ate = Date.now() + cmd.minutos * 60_000;
        await this.repo.setSilencio(alvo.account_id, ate, cmd.motivo);
        guardarSancao(alvo.account_id, { ...sancaoEmCache(alvo.account_id), silenciadoAte: ate });
        void registrarEvento(this.repo.db, "silenciado", { contaId: alvo.account_id, personagemId: alvo.id, dados: { minutos: cmd.minutos } });
        this.avisarConta(alvo.account_id, `Você foi silenciado até ${horaLegivel(ate)}${cmd.motivo ? `: ${cmd.motivo}` : ""}.`);
        return this.notify(client.sessionId, `${alvo.name} silenciado por ${cmd.minutos} min.`);
      }
      if (cmd.tipo === "banir") {
        await this.repo.setBanido(alvo.account_id, true, cmd.motivo);
        guardarSancao(alvo.account_id, { ...sancaoEmCache(alvo.account_id), banido: true });
        void registrarEvento(this.repo.db, "banido", { contaId: alvo.account_id, personagemId: alvo.id });
        const s = active.get(alvo.account_id); // derruba a sessão atual, se estiver online
        s?.room.clients.getById(s.sid)?.leave(4003);
        return this.notify(client.sessionId, `${alvo.name} banido.`);
      }
      // desbanir
      await this.repo.setBanido(alvo.account_id, false, "");
      guardarSancao(alvo.account_id, { ...sancaoEmCache(alvo.account_id), banido: false });
      return this.notify(client.sessionId, `${alvo.name} desbanido.`);
    } catch (e) {
      console.error("[moderacao] comando:", (e as Error).message);
      this.notify(client.sessionId, "Erro ao executar o comando.");
    }
  }

  /** denúncia: valida; 1 por minuto por conta (checagem e marca síncronas, sem corrida); grava na tabela */
  private async denunciar(client: Client, p: { name?: unknown; id?: unknown; motivo?: unknown }) {
    if (!this.allow(client)) return;
    const pl = this.state.players.get(client.sessionId);
    const uid = this.userIds.get(client.sessionId);
    if (!pl || !uid) return;
    const porId = typeof p?.id === "string" ? this.state.players.get(p.id)?.name : undefined; // suspeito: denuncia sem saber o nome
    const nome = porId ?? (typeof p?.name === "string" ? p.name.trim().slice(0, 40) : "");
    const motivo = typeof p?.motivo === "string" ? cleanChat(p.motivo).slice(0, MOTIVO_MAX).trim() : "";
    if (!nome || !motivo) return this.notify(client.sessionId, "Escreva o motivo da denúncia (até 200 caracteres).");
    try {
      const alvo = await this.repo.findCharacterByName(nome);
      if (!alvo) return this.notify(client.sessionId, "Jogador não encontrado.");
      if (alvo.id === pl.charId || alvo.account_id === uid) return; // denunciar a si mesmo é ignorado (nem conta no limite)
      // checagem e marca no mesmo passo síncrono: duas denúncias seguidas não passam juntas
      const agora = Date.now();
      if (agora - (ultimaDenuncia.get(uid) ?? -Infinity) < 60_000) return this.notify(client.sessionId, "Aguarde 1 minuto entre denúncias.");
      ultimaDenuncia.set(uid, agora);
      const id = await this.repo.addDenuncia(uid, alvo.id, alvo.name, motivo);
      void registrarEvento(this.repo.db, "denuncia", { contaId: uid, personagemId: alvo.id, dados: { denuncia: id } });
      this.notify(client.sessionId, "Denúncia registrada. Obrigado.");
    } catch (e) {
      console.error("[moderacao] denúncia:", (e as Error).message);
      this.notify(client.sessionId, "Erro ao registrar a denúncia.");
    }
  }

  // ------------------------------------------------------------------ coleta
  private sendColeta(sid: string, ev: ColetaEvent) {
    this.clients.getById(sid)?.send(Evt.Coleta, ev);
  }

  private sendEstadoColeta(sid: string) {
    const ev = this.estadoColeta();
    this.coletaEnviado.set(sid, JSON.stringify(ev));
    this.sendColeta(sid, ev);
  }

  /** Os nós da zona como estão agora (lugar e quais estão sem carga): iguais para todos. Nunca leva tempos. */
  private estadoColeta(): ColetaEvent {
    const mapa = this.mapaCidade;
    if (!mapa?.nosColeta.length) return { s: "estado", nos: [], esgotados: [] };
    return { s: "estado", nos: posicoesDosNos(mapa, this.zone.spawn, this.zone.id), esgotados: esgotados(this.zone.id, mapa) };
  }

  /** Manda o estado a quem já o pediu (coleta_sync) e ainda não tem este. */
  private difundirNos() {
    if (!this.coletaEnviado.size) return;
    const ev = this.estadoColeta(), agora = JSON.stringify(ev);
    this.coletaEnviado.forEach((antes, sid) => {
      if (antes === agora) return;
      this.coletaEnviado.set(sid, agora);
      this.sendColeta(sid, ev);
    });
  }

  /** O ponto esgotou: quem ainda o coletava para na hora e todos recebem o novo estado. */
  private noEsgotou(id: number, nome: string) {
    this.coletando.forEach((c, sid) => {
      if (c.no !== id) return;
      this.pararColeta(sid);
      this.notify(sid, `${nome}: esgotado.`);
    });
    this.difundirNos();
  }

  /** Uma vez por segundo: carga que voltou ou nó que mudou de lugar vira um novo estado para todos (o cliente não conta tempo). */
  private atualizarNos() {
    if (!this.mapaCidade?.nosColeta.length || this.t < this.nosAt) return;
    this.nosAt = this.t + 1;
    this.difundirNos();
  }

  private posicaoDoNo(id: number): { x: number; y: number } | null {
    if (!this.mapaCidade) return null;
    const n = posicoesDosNos(this.mapaCidade, this.zone.spawn, this.zone.id).find((q) => q[0] === id);
    return n ? { x: n[1], y: n[2] } : null;
  }

  /** Estado das proficiências do que está equipado + o que já tem XP (só para o dono). */
  private sendProficiencia(sid: string, p: Player, subiram?: ProfSubida[]) {
    const chaves = new Set(Object.keys(p.prof));
    for (const id of Object.values(equipAtivo(p.inv))) { const c = chaveProficiencia(id); if (c) chaves.add(c.chave); }
    this.clients.getById(sid)?.send(Evt.Proficiencia, { itens: [...chaves].map((c) => profLinha(c, p.prof[c] ?? 0)), marcos: PROF_MARCOS, ...(subiram?.length ? { subiu: subiram[subiram.length - 1], subiram } : {}) } satisfies ProficienciaEvent);
  }

  /** XP de proficiência de um ABATE REAL (nunca boneco de treino): arma, mão secundária e peças (elmo, peitoral, botas) equipadas, se o grau do inimigo atende ao mínimo do nível. */
  private darXpProficiencia(sid: string, p: Player, nivelInimigo: number, chefe: boolean) {
    const subiram: ProfSubida[] = [];
    let mudou = false;
    for (const slot of ["weapon", "offhand", "helmet", "armor", "boots"] as const) {
      const itemId = equipAtivo(p.inv)[slot], c = chaveProficiencia(itemId);
      if (!itemId || !c || c.cls !== p.cls) continue;
      const antes = p.prof[c.chave] ?? 0, base = profXpDoAbate(antes, nivelInimigo, chefe);
      if (base <= 0) continue;
      const bruto = base * (1 + p.gear.profXp / 100), g = Math.floor(bruto) + (Math.random() < bruto - Math.floor(bruto) ? 1 : 0); // Capa do Estudioso: +% de XP (arredonda sorteando a fração, sem viés)
      p.prof[c.chave] = antes + g;
      mudou = true;
      if (profNivel(antes + g) > profNivel(antes)) subiram.push({ chave: c.chave, nivel: profNivel(antes + g), itemId });
    }
    if (!mudou) return;
    p.proficienciaDirty = true;
    if (subiram.length) {
      this.refreshStats(p); // o bônus novo vale já
      this.sendProficiencia(sid, p, subiram); // o cliente mostra a animação no centro da tela
      void this.save(p);
    }
  }

  private sendProfissoes(sid: string, p: Player, subiu?: ProfissoesEvent["subiu"]) {
    this.clients.getById(sid)?.send(Evt.Profissoes, { xp: p.profXp, ...(subiu ? { subiu } : {}) } satisfies ProfissoesEvent);
  }

  /** XP de uma carga coletada; subir de nível avisa e salva na hora. */
  private darXpProfissao(sid: string, p: Player, id: ProfissaoId, ganho: number) {
    const antes = p.profXp[id] ?? 0;
    const g = ganharXpProfissao(antes, ganho);
    if (g.xp === antes) return;
    p.profXp[id] = g.xp;
    p.profDirty = true;
    this.sendProfissoes(sid, p, g.subiu ? { id, nivel: g.subiu } : undefined);
    if (g.subiu) {
      this.notifyOk(sid, `${PROFISSOES[id].nome}: nível ${g.subiu}, ${tituloProfissao(id, g.subiu)}! Grau ${GRAUS[g.subiu].nome} liberado.`);
      void this.save(p);
    }
  }

  /** Nível, distância, ferramenta e carga: confere e abre a canalização. */
  private comecarColeta(sid: string, p: Player, noId: number) {
    const no = this.mapaCidade?.nosColeta.find((n) => n.id === noId);
    const r = no ? RECURSOS_COLETA[no.recursoId] : undefined;
    const pos = this.posicaoDoNo(noId);
    if (!no || !r || !pos) return;
    if (p.trading || p.marketBusy) return this.notify(sid, "Termine a negociação antes de coletar.");
    const travado = faltaNivel(p.profXp, r);
    if (travado) return this.notify(sid, travado);
    if (dist(p.x, p.y, pos.x, pos.y) > COLETA_ALCANCE) return this.notify(sid, "Chegue mais perto do recurso.");
    const ms = tempoDeColeta(p.inv, r);
    if (ms === null) {
      const minimo = Math.max(1, r.tier - 1) as Grau;
      return this.notify(sid, `Você precisa de uma ferramenta de grau ${GRAUS[minimo].nome} ou melhor: ${ITEMS[ferramentaId(r.ferramentaNecessaria, minimo)].name} (a Ferreira de Brasalume fabrica).`);
    }
    if (cargasDe(`${this.zone.id}:${no.id}`, r) <= 0) return this.notify(sid, `${r.nome}: esgotado.`);
    if (this.coletando.get(sid)?.no === noId) return;
    p.tx = p.x; p.ty = p.y;
    this.coletando.set(sid, { no: noId, x: p.x, y: p.y, inicio: this.t, fim: this.t + ms / 1000 });
    this.sendColeta(sid, { s: "inicio", id: noId, ms });
  }

  private pararColeta(sid: string) {
    if (this.coletando.delete(sid)) this.sendColeta(sid, { s: "fim" });
  }

  /** Mover, levar dano, atordoar ou negociar interrompe; ao completar, entrega o material, gasta uma carga e recomeça enquanto houver. */
  private updateColeta(sid: string, p: Player) {
    const c = this.coletando.get(sid);
    if (!c) return;
    if (p.dead || p.traveling || p.stunned || p.trading || p.marketBusy || p.hurtAt > c.inicio || Math.hypot(p.x - c.x, p.y - c.y) > 0.15 || Math.hypot(p.tx - c.x, p.ty - c.y) > 0.15) return this.pararColeta(sid);
    if (this.t < c.fim) return;
    const no = this.mapaCidade!.nosColeta.find((n) => n.id === c.no)!;
    const r = RECURSOS_COLETA[no.recursoId];
    const chave = `${this.zone.id}:${no.id}`;
    const pos = this.posicaoDoNo(no.id);
    if (!pos || dist(p.x, p.y, pos.x, pos.y) > COLETA_ALCANCE) return this.pararColeta(sid); // o nó mudou de lugar
    if (tempoDeColeta(p.inv, r) === null || cargasDe(chave, r) <= 0) return this.pararColeta(sid);
    const qtd = r.quantidadeMin + Math.floor(Math.random() * (r.quantidadeMax - r.quantidadeMin + 1));
    const ganhou = qtd - addItem(p.inv, r.itemDropId, qtd);
    if (ganhou <= 0) { this.notify(sid, "Mochila cheia."); return this.pararColeta(sid); }
    const sobra = gastarCarga(chave, r, this.mapaCidade!.nosColeta.indexOf(no));
    this.clients.getById(sid)?.send(Evt.Loot, { id: r.itemDropId, qty: ganhou });
    p.invDirty = true;
    this.sendInv(sid, p);
    this.darXpProfissao(sid, p, r.profissao, r.xpProfissao);
    this.pararColeta(sid);
    if (sobra > 0) this.comecarColeta(sid, p, no.id);
    else for (const sala of liveRooms) if (sala.zone.id === this.zone.id) sala.noEsgotou(no.id, r.nome);
  }

  // ------------------------------------------------------------------ inventário
  private notify(id: string, text: string) {
    this.clients.getById(id)?.send(Evt.Notice, { text });
  }

  private sendInv(id: string, p: Player) {
    this.questsDaMochila(id, p); // objetivos "coletar" acompanham a mochila (também é o caminho de todo item novo)
    this.clients.getById(id)?.send(Evt.Inv, snapshot(p.inv));
  }

  /** vida máxima e dano dependem do nível E do equipamento */
  private refreshStats(p: Player, fill = false) {
    // talentos (C2.3) somam aos bônus do equipamento: vida, dano, recurso, recarga, cura, redução e crítico
    // conjuntos (C3.4) somam por último: 2 ou 4 peças do mesmo conjunto equipadas agora (tirar uma desliga)
    p.gear = aplicarProficiencia(aplicarSets(aplicarTalentos(bonuses(p.inv, this.classOf(p).id), limparTalentos(p.talentos, this.classOf(p).id, p.level), this.classOf(p).id), equipAtivo(p.inv), this.classOf(p).id), equipAtivo(p.inv), p.prof, this.classOf(p).id); // proficiência (fase 1): soma no dano/cura, igual ao shared
    const wId = equipAtivo(p.inv).weapon;
    p.weaponRarity = (wId ? ITEMS[wId]?.rarity : undefined) ?? "";
    const look = montarLook(equipAtivo(p.inv)); // aparência pública derivada do que está vestido (corpo/cabelo: padrão 0 até o M7)
    if (p.look !== look) p.look = look; // só muda (e replica) quando muda
    p.maxHp = maxHpFor(this.classOf(p).id, p.level, p.gear.hp);
    p.hp = fill ? p.maxHp : Math.min(p.hp, p.maxHp);
    p.maxMana = maxManaFor(this.classOf(p).id, p.level) + p.gear.mana;
    p.manaF = fill ? p.maxMana : Math.min(p.manaF, p.maxMana);
    p.mana = Math.floor(p.manaF);
    p.poder = poderTotal(statsDoPersonagem(this.classOf(p).id, p.level, p.gear)); // poder total: o servidor decide; o cliente só mostra
  }

  private notifyOk(id: string, text: string) {
    this.clients.getById(id)?.send(Evt.Notice, { text, ok: true });
  }

  /** NPC da zona (comerciante/ferreira) ao alcance do jogador, ou null. A distância é do SERVIDOR: o cliente não escolhe onde está. */
  private npcNear(p: Player, id: unknown, kind: NpcKind) {
    const n = typeof id === "string" ? zoneNpcs(this.zone.id).find((q) => q.id === id && q.kind === kind) : undefined;
    return n && dist(p.x, p.y, n.x, n.y) <= NPC_REACH ? n : null;
  }

  // ------------------------------------------------------------------ mercado
  private marketActor(p: Player) { return { charId: p.charId, name: p.name, inv: p.inv }; }

  /** consultas do mercado: só pedem proximidade do leiloeiro e limite de taxa (não mudam nada) */
  private marketRead(client: Client, npcId: unknown, fn: (p: Player) => unknown) {
    if (!this.allow(client)) return;
    const p = this.state.players.get(client.sessionId);
    if (!p || p.dead || p.traveling || !p.charId) return;
    if (!this.npcNear(p, npcId, "auctioneer")) return this.notify(client.sessionId, "Chegue mais perto do leiloeiro.");
    Promise.resolve(fn(p)).catch((e) => console.error("[mercado] consulta falhou:", (e as Error).message));
  }

  private async sendMarketMine(sid: string, p: Player) {
    const listings = await this.market.mine(p.charId);
    this.clients.getById(sid)?.send(Evt.MarketMine, { listings, open: listings.length, max: MARKET_MAX_OPEN } satisfies MarketMineEvent);
  }

  /**
   * Operação do mercado que mexe na mochila: roda na FILA DE SALVAMENTO do jogador (nada grava por cima) e com a mochila travada
   * para os outros caminhos enquanto o banco decide. O resultado volta por Evt.MarketDone, mais a mochila e as minhas listagens.
   */
  private marketOp(client: Client, npcId: unknown, kind: MarketDoneEvent["kind"], op: (a: { charId: string; name: string; inv: Player["inv"] }) => Promise<{ ok: true; msg: string } | { ok: false; error: string }>) {
    if(this.duelFor(client.sessionId)?.[1].active)return this.notify(client.sessionId,"Termine o duelo para alterar a mochila ou negociar.");
    if (!this.allow(client)) return;
    if (this.gmTravado(client.sessionId)) return;
    const sid = client.sessionId;
    const p = this.state.players.get(sid);
    if (!p || p.dead || p.traveling || !p.charId) return;
    if (p.trading) return this.notify(sid, "Termine ou cancele a troca primeiro.");
    if (p.marketBusy) return this.notify(sid, "Aguarde a operação anterior do mercado.");
    if (!this.npcNear(p, npcId, "auctioneer")) return this.notify(sid, "Chegue mais perto do leiloeiro.");
    p.marketBusy = true;
    const res = p.saveChain.then(async () => {
      if (!this.state.players.has(sid)) return; // saiu no meio: a operação não começa (nada mudou)
      const r = await op(this.marketActor(p));
      p.invDirty = true;
      this.refreshStats(p);
      this.sendInv(sid, p);
      const c = this.clients.getById(sid);
      c?.send(Evt.MarketDone, { ok: r.ok, text: r.ok ? r.msg : r.error, kind } satisfies MarketDoneEvent);
      await this.sendMarketMine(sid, p);
    }).catch((e) => console.error("[mercado] operação falhou:", (e as Error).message)).finally(() => { p.marketBusy = false; });
    p.saveChain = res;
  }

  /** Operação de economia: valida taxa, vida, viagem, troca em andamento e (se houver NPC) a distância; depois grava e devolve a fotografia. */
  private econOp(client: Client, npcId: unknown, kind: NpcKind | null, op: (p: Player) => { ok: true; msg: string } | { ok: false; error: string }) {
    if(this.duelFor(client.sessionId)?.[1].active)return this.notify(client.sessionId,"Termine o duelo para alterar a mochila ou negociar.");
    if (!this.allow(client)) return;
    const p = this.state.players.get(client.sessionId);
    if (!p || p.dead || p.traveling) return;
    if (p.trading) return this.notify(client.sessionId, "Termine ou cancele a troca primeiro.");
    if (p.marketBusy) return this.notify(client.sessionId, "Aguarde a operação do mercado.");
    if (kind && !this.npcNear(p, npcId, kind)) return this.notify(client.sessionId, "Chegue mais perto do NPC.");
    const gearBefore=this.duelGear(p);
    const r = op(p);
    if (!r.ok) return this.notify(client.sessionId, r.error);
    const duel=this.duelFor(client.sessionId);if(duel&&!duel[1].active&&this.duelGear(p)!==gearBefore)this.endDuel(duel[0],"Convite cancelado: equipamento alterado.");
    p.invDirty = true;
    this.refreshStats(p);
    this.sendInv(client.sessionId, p);
    this.notifyOk(client.sessionId, r.msg);
  }

  /** Solta o item do espaço no chão, à frente do jogador: qualquer um pode pegar; quem soltou só o pega sozinho de novo depois de alguns segundos. */
  private dropToGround(sid: string, p: Player, slot: unknown): { ok: true } | { ok: false; error: string } {
    if (!validSlot(slot)) return { ok: false, error: "Espaço inválido." };
    const st = p.inv.slots[slot];
    if (!st) return { ok: false, error: "Espaço vazio." };
    const travado = bloqueioGm(st);
    if (travado) return { ok: false, error: travado };
    if (this.t < p.dropAt + 0.3) return { ok: false, error: "Calma! Solte um item por vez." };
    const item = { id: st.id, qty: st.qty, af: st.af, rf: st.rf, gm: st.gm, du: st.du }; // afixos, refino, gemas e durabilidade vão junto
    dropSlot(p.inv, slot);
    p.dropAt = this.t;
    const x = clamp(p.x + Math.cos(p.face) * 1.3, 0, this.zone.w - 1), y = clamp(p.y + Math.sin(p.face) * 1.3, 0, this.zone.h - 1);
    for (const g of this.spawnGround([item], x, y, "", 0)) { g.noAutoSid = sid; g.noAutoUntil = this.t + 4; }
    return { ok: true };
  }

  // ------------------------------------------------------------------ troca entre jogadores
  private trades = new Map<string, Trade>(); // sessão -> troca (as duas pontas apontam para a mesma)
  private tradeInvites = new Map<string, { from: string; until: number }>(); // sessão convidada -> convite pendente

  private side(tr: Trade, id: string, mine: boolean): TradeOfferSide {
    const o = tr.offer[id] ?? emptyOffer();
    return { items: o.items.map((i) => (mine ? { id: i.id, qty: i.qty, slot: i.slot } : { id: i.id, qty: i.qty })), iron: o.iron, obols: o.obols, ready: !!tr.ready[id], ...(mine ? { seq: tr.seq[id] ?? 0 } : {}) };
  }

  private sendTrade(tr: Trade) {
    for (const [me, other] of [[tr.a, tr.b], [tr.b, tr.a]] as const) {
      const ev: TradeEvent = { open: true, with: this.nomeVisto(me, other), mine: this.side(tr, me, true), theirs: this.side(tr, other, false), rev: tr.rev };
      this.clients.getById(me)?.send(Evt.Trade, ev);
    }
  }

  private closeTrade(tr: Trade, reason: string, done = false) {
    for (const id of [tr.a, tr.b]) {
      this.trades.delete(id);
      const p = this.state.players.get(id);
      if (p) p.trading = false;
      this.clients.getById(id)?.send(Evt.Trade, { open: false, reason, done } satisfies TradeEvent);
    }
  }

  private tradeBusy(id: string) { return this.trades.has(id) || this.tradeInvites.has(id); }

  private tradeInvite(client: Client, rawName: unknown) {
    if(this.duelFor(client.sessionId))return;
    if (!this.allow(client)) return;
    const me = this.state.players.get(client.sessionId);
    if (!me || me.dead || me.traveling || typeof rawName !== "string") return;
    if (me.marketBusy) return this.notify(client.sessionId, "Aguarde a operação do mercado.");
    if (this.gmTravado(client.sessionId)) return;
    if (this.trades.has(client.sessionId)) return this.notify(client.sessionId, "Você já está numa troca.");
    const want = rawName.normalize("NFC").trim().toLowerCase();
    let tid = "", target: Player | undefined;
    this.state.players.forEach((o, oid) => { if (o.name.toLowerCase() === want) { tid = oid; target = o; } });
    if (!target || tid === client.sessionId) return this.notify(client.sessionId, "Jogador não encontrado nesta zona.");
    if ((target.gm || target.gmUsado) && travasAtivas()) return this.notify(client.sessionId, `${target.name} usou o Modo Deus e não negocia.`);
    if (target.dead || target.traveling || this.corpos.has(tid) || this.tradeBusy(tid)) return this.notify(client.sessionId, `${target.name} está ocupado.`);
    if (dist(me.x, me.y, target.x, target.y) > TRADE_RANGE) return this.notify(client.sessionId, "Chegue mais perto para trocar.");
    this.tradeInvites.set(tid, { from: client.sessionId, until: this.t + TRADE_INVITE_S });
    this.clients.getById(tid)?.send(Evt.TradeInvite, { from: this.nomeVisto(tid, client.sessionId) });
    this.notifyOk(client.sessionId, `Convite de troca enviado a ${target.name}.`);
  }

  private tradeAccept(client: Client) {
    if (!this.allow(client)) return;
    if (this.gmTravado(client.sessionId)) return;
    const inv = this.tradeInvites.get(client.sessionId);
    if (!inv) return;
    this.tradeInvites.delete(client.sessionId);
    client.send(Evt.TradeInviteEnd, {});
    const a = this.state.players.get(inv.from), b = this.state.players.get(client.sessionId);
    if (!a || !b || a.dead || b.dead || a.traveling || b.traveling || a.marketBusy || b.marketBusy || this.trades.has(inv.from) || this.trades.has(client.sessionId)) return this.notify(client.sessionId, "A troca não está mais disponível.");
    if (dist(a.x, a.y, b.x, b.y) > TRADE_RANGE) return this.notify(client.sessionId, "Longe demais para trocar.");
    if(this.duelFor(client.sessionId)||[...this.duels.values()].some(d=>this.state.players.get(d.a)===a||this.state.players.get(d.b)===a||this.state.players.get(d.a)===b||this.state.players.get(d.b)===b))return;
    const tr: Trade = { a: inv.from, b: client.sessionId, offer: { [inv.from]: emptyOffer(), [client.sessionId]: emptyOffer() }, ready: {}, rev: 1, seq: {} };
    this.trades.set(tr.a, tr);
    this.trades.set(tr.b, tr);
    a.trading = b.trading = true;
    this.sendTrade(tr);
  }

  private tradeDecline(client: Client) {
    if (!this.allow(client)) return;
    const inv = this.tradeInvites.get(client.sessionId);
    if (!inv) return;
    this.tradeInvites.delete(client.sessionId);
    client.send(Evt.TradeInviteEnd, {});
    this.notify(inv.from, `${this.nomeVisto(inv.from, client.sessionId) || "O jogador"} recusou a troca.`);
  }

  private tradeOffer(client: Client, raw: unknown) {
    if (!this.allow(client)) return;
    if (this.gmTravado(client.sessionId)) return;
    const tr = this.trades.get(client.sessionId), p = this.state.players.get(client.sessionId);
    if (!tr || !p) return;
    const seq = (raw as { seq?: unknown } | null)?.seq;
    if (typeof seq === "number" && Number.isInteger(seq) && seq > (tr.seq[client.sessionId] ?? 0)) tr.seq[client.sessionId] = seq;
    const r = parseOffer(p.inv, raw);
    if (!r.ok) { this.notify(client.sessionId, r.error); return this.sendTrade(tr); } // devolve o estado: o cliente volta à oferta real
    if (!sameOffer(tr.offer[client.sessionId], r.offer)) {
      tr.offer[client.sessionId] = r.offer;
      tr.ready = {}; // qualquer mudança desfaz os aceites dos DOIS lados
      tr.rev++;
    }
    this.sendTrade(tr);
  }

  /** `rev` = a versão da oferta que quem aceita estava vendo: se mudou no meio do caminho, o aceite é recusado. */
  private tradeReady(client: Client, ready: boolean, rev: unknown) {
    if (!this.allow(client)) return;
    const tr = this.trades.get(client.sessionId);
    if (!tr) return;
    if (!ready) { delete tr.ready[client.sessionId]; return this.sendTrade(tr); }
    if (rev !== tr.rev) { this.notify(client.sessionId, "A oferta mudou. Confira de novo antes de aceitar."); return this.sendTrade(tr); }
    if (!tr.offer[tr.a].items.length && !tr.offer[tr.b].items.length && !tr.offer[tr.a].iron && !tr.offer[tr.b].iron && !tr.offer[tr.a].obols && !tr.offer[tr.b].obols) { this.notify(client.sessionId, "Ponha algo na oferta antes de aceitar."); return this.sendTrade(tr); }
    tr.ready[client.sessionId] = true;
    if (!(tr.ready[tr.a] && tr.ready[tr.b])) return this.sendTrade(tr);
    this.executeTradeNow(tr);
  }

  /** Os dois confirmaram: confere tudo de novo, troca em memória (atômico) e grava os DOIS personagens na mesma transação. */
  private executeTradeNow(tr: Trade) {
    const a = this.state.players.get(tr.a), b = this.state.players.get(tr.b);
    if (!a || !b || a.dead || b.dead || a.traveling || b.traveling) return this.closeTrade(tr, "A troca foi cancelada.");
    if (dist(a.x, a.y, b.x, b.y) > TRADE_RANGE + 2) return this.closeTrade(tr, "Vocês se afastaram demais.");
    const r = executeTrade(a.inv, tr.offer[tr.a], b.inv, tr.offer[tr.b]);
    if (!r.ok) {
      tr.ready = {}; tr.rev++;
      for (const id of [tr.a, tr.b]) this.notify(id, r.error);
      return this.sendTrade(tr);
    }
    // grava: a fotografia dos dois é tirada AGORA; a gravação espera as filas de salvamento de cada um e vai numa transação só
    const ra = this.repo.inventoryRows(a.inv), rb = this.repo.inventoryRows(b.inv);
    a.invDirty = b.invDirty = false;
    const pr = Promise.all([a.saveChain, b.saveChain]).then(() => this.repo.saveInventoryPair([a.charId, ra], [b.charId, rb]))
      .catch((e) => { a.invDirty = b.invDirty = true; console.error("[db] falha ao gravar a troca:", (e as Error).message); });
    a.saveChain = b.saveChain = pr;
    this.refreshStats(a);
    this.refreshStats(b);
    this.sendInv(tr.a, a);
    this.sendInv(tr.b, b);
    const gave = (o: TradeOffer) => [...o.items.map((i) => `${ITEMS[i.id].name}${i.qty > 1 ? ` x${i.qty}` : ""}`), describeCoins(o.iron, o.obols)].filter(Boolean).join(", ") || "nada";
    this.notifyOk(tr.a, `Troca feita! Recebeu: ${gave(tr.offer[tr.b])}.`);
    this.notifyOk(tr.b, `Troca feita! Recebeu: ${gave(tr.offer[tr.a])}.`);
    this.closeTrade(tr, "Troca concluída.", true);
  }

  /** a cada tick: expira convites e cancela trocas de quem se afastou, morreu ou viajou */
  private updateTrades() {
    for (const [id, inv] of this.tradeInvites) {
      if (this.t >= inv.until || !this.state.players.has(inv.from)) { this.tradeInvites.delete(id); this.clients.getById(id)?.send(Evt.TradeInviteEnd, {}); }
    }
    for (const tr of new Set(this.trades.values())) {
      const a = this.state.players.get(tr.a), b = this.state.players.get(tr.b);
      if (!a || !b || a.dead || b.dead || a.traveling || b.traveling) this.closeTrade(tr, "A troca foi cancelada.");
      else if (dist(a.x, a.y, b.x, b.y) > TRADE_RANGE + 2) this.closeTrade(tr, "Vocês se afastaram demais.");
    }
  }

  private invOp(client: Client, op: (p: Player) => { ok: true } | { ok: false; error: string }) {
    if(this.duelFor(client.sessionId)?.[1].active)return this.notify(client.sessionId,"Termine o duelo para alterar a mochila ou negociar.");
    if (!this.allow(client)) return;
    const p = this.state.players.get(client.sessionId);
    if (!p || p.dead) return;
    if (p.trading || p.marketBusy) return this.notify(client.sessionId, p.trading ? "Termine ou cancele a troca primeiro." : "Aguarde a operação do mercado.");
    const gearBefore=this.duelGear(p);
    const r = op(p);
    if (!r.ok) return this.notify(client.sessionId, r.error);
    const duel=this.duelFor(client.sessionId);if(duel&&!duel[1].active&&this.duelGear(p)!==gearBefore)this.endDuel(duel[0],"Convite cancelado: equipamento alterado.");
    p.invDirty = true;
    this.refreshStats(p);
    this.sendInv(client.sessionId, p);
    this.questsDaMochila(client.sessionId, p); // equipar e coletar acompanham o que o personagem tem agora
  }

  private usePotion(id: string, p: Player, slot: unknown): { ok: true } | { ok: false; error: string } {
    if (!validSlot(slot)) return { ok: false, error: "Espaço inválido." };
    const stack = p.inv.slots[slot];
    const def = stack ? ITEMS[stack.id] : undefined;
    if (!stack || !def || def.kind !== "potion") return { ok: false, error: "Esse item não pode ser usado." };
    if (this.t < p.potionCdUntil) return { ok: false, error: "Poção em recarga." };
    if (p.hp >= p.maxHp) return { ok: false, error: "Sua vida já está cheia." };
    consumeOne(p.inv, slot);
    p.potionCdUntil = this.t + POTION_COOLDOWN_S;
    this.healPlayer(id, p, def.heal ?? 0); // Bênção soma; limita à vida máxima e avisa o valor efetivo (poção não é bloqueada por combate)
    return { ok: true };
  }

  /** auto-poção: com a vida em (ou abaixo de) autoPotAt % e uma poção na bolsa, bebe uma sozinha. Segue as mesmas regras do botão (recarga, vida cheia). */
  private autoPotTick(id: string, p: Player) {
    if (p.dead || p.traveling || !autoPotDispara(p.hp, p.maxHp, p.autoPotAt)) return; // acima do limiar, ou desligada
    if (this.t < p.potionCdUntil) return; // recarga das poções
    const slot = p.inv.slots.findIndex((s) => s && ITEMS[s.id]?.kind === "potion");
    if (slot < 0) return; // sem poção: não faz nada (sem aviso repetido)
    if (!this.usePotion(id, p, slot).ok) return;
    p.invDirty = true;
    this.refreshStats(p);
    this.sendInv(id, p);
  }

  // ------------------------------------------------------------------ itens no chão
  private canPickup(id: string, p: Player, g: GroundItem): boolean {
    return this.t >= g.unlockAt || g.owner === id || (!!g.party && g.party === p.party);
  }

  /** Coloca os itens no chão em volta de (x, y), reservados a `owner` (e ao grupo dele) por `lockS`. O mais antigo sai se passar do limite. */
  private spawnGround(drops: Drop[], x: number, y: number, owner: string, lockS: number, shareParty = true): GroundItem[] {
    const party = shareParty ? this.state.players.get(owner)?.party ?? "" : ""; // drops de abate: dono EXCLUSIVO (a divisão é por rodízio)
    const made: GroundItem[] = [];
    drops.forEach((d, i) => {
      const g = new GroundItem();
      // No teste de afixos os itens precisam permanecer no chão até a asserção inicial.
      // O jogador já está junto do inimigo, então o raio normal pode auto-coletar a primeira peça.
      const ang = (i / Math.max(1, drops.length)) * Math.PI * 2 + Math.random() * 0.6;
      const rad = drops.length > 1 ? (process.env.AFIXO_TEST === "1" ? 2.8 + Math.random() * 0.4 : 1.2 + Math.random() * 0.4) : 0;
      g.itemId = d.id; g.qty = d.qty; g.af = (d.af ?? []).join(",");
      g.rf = d.rf ?? 0; g.du = d.du; g.gm = d.gm ? [...d.gm] : [];
      g.x = clamp(x + Math.cos(ang) * rad, 0, this.zone.w - 1);
      g.y = clamp(y + Math.sin(ang) * rad, 0, this.zone.h - 1);
      if (!this.canStandInTown(g.x, g.y)) { g.x = x; g.y = y; } // nunca dentro de parede ou árvore
      g.owner = owner; g.party = party; g.lockS = lockS;
      g.unlockAt = this.t + lockS; g.expireAt = this.t + lockS + GROUND_TTL_S;
      this.state.items.set(`g${++this.seq}`, g);
      made.push(g);
    });
    this.apararChao();
    return made;
  }

  /** Passou do limite: sai o mais antigo (menor tempo para expirar). Itens de mochila caída não contam nem saem: só pegos ou pelo tempo. */
  private apararChao() {
    for (;;) {
      let oldest: string | null = null, at = Infinity, n = 0;
      this.state.items.forEach((g, gid) => { if (g.bolsa) return; n++; if (g.expireAt < at) { at = g.expireAt; oldest = gid; } });
      if (n <= GROUND_MAX) return;
      if (!oldest) return;
      this.state.items.delete(oldest);
    }
  }

  private tryPickup(id: string, p: Player, gid: string, g: GroundItem, quiet = false) {
    if (p.marketBusy) return; // mercado ou entrega gravando: a operação reescreve a mochila e o item pego sumiria
    if (isCoinItem(g.itemId)) { // moeda no chão: vai direto para o saldo (não ocupa espaço na mochila)
      const kind = g.itemId === COIN_OBOL.id ? "obols" : "iron";
      const add = addCoins(p.inv, kind, g.qty);
      if (add <= 0) { if (!quiet || this.t >= p.fullNoticeAt) { this.notify(id, "Saldo de moedas cheio."); p.fullNoticeAt = this.t + 4; } return; }
      this.clients.getById(id)?.send(Evt.Coins, { iron: kind === "iron" ? add : 0, obols: kind === "obols" ? add : 0, x: g.x, y: g.y });
      p.invDirty = true;
      this.sendInv(id, p);
      if (add < g.qty) g.qty -= add; else this.state.items.delete(gid);
      return;
    }
    const left = addItem(p.inv, g.itemId, g.qty, g.af ? g.af.split(",") : undefined, g.rf, g.gm, false, g.du);
    const got = g.qty - left;
    if (got <= 0) {
      if (!quiet || this.t >= p.fullNoticeAt) { this.notify(id, "Mochila cheia."); p.fullNoticeAt = this.t + 4; }
      return;
    }
    this.clients.getById(id)?.send(Evt.Loot, { id: g.itemId, qty: got });
    p.invDirty = true;
    this.sendInv(id, p);
    if (left > 0) g.qty = left; else this.state.items.delete(gid);
    if (g.bolsa) void this.save(p); // saque de mochila caída grava na hora
  }

  /** a cada tick: pega o que está ao alcance (e liberado para o jogador) e remove o que expirou */
  private updateGround() {
    if (!this.autoDispose && !this.quedas && !this.corpos.size && ![...this.state.items.values()].some((g) => g.bolsa)) this.autoDispose = true;
    if (this.state.items.size === 0) return;
    const gone: string[] = [];
    this.state.items.forEach((g, gid) => {
      if (this.t >= g.expireAt) { gone.push(gid); return; }
      this.state.players.forEach((p, pid) => {
        if (p.dead || p.traveling || this.corpos.has(pid) || !this.state.items.has(gid) || dist(p.x, p.y, g.x, g.y) > PICKUP_AUTO || !this.canPickup(pid, p, g)) return;
        if (g.noAutoSid === pid && this.t < g.noAutoUntil) return; // acabou de soltar: não pega de volta sozinho
        this.tryPickup(pid, p, gid, g, true);
      });
    });
    for (const gid of gone) this.state.items.delete(gid);
  }

  /** tempo de reserva (nos testes pode ser encurtado por LOOT_LOCK_S) */
  private lockSeconds(base: number) {
    const o = Number(process.env.LOOT_LOCK_S);
    return process.env.NODE_ENV !== "production" && Number.isFinite(o) && o > 0 ? o : base;
  }

  async onAuth(_client: Client, options: { token?: string; charId?: string }): Promise<JoinAuth> {
    let user: AuthUser;
    try {
      user = await verifySession(options?.token);
    } catch {
      throw new ServerError(401, "não autorizado"); // não vaza detalhes do JWT
    }
    // banimento: recusado antes de qualquer coisa; o cache de sanções também vale para o chat
    const sancao = await this.repo.getSancao(user.id);
    guardarSancao(user.id, { silenciadoAte: sancao.silenciadoAte, banido: sancao.banido });
    if (sancao.banido) throw new ServerError(403, "Esta conta está banida do FrixeP.");
    const charId = typeof options?.charId === "string" ? options.charId : undefined; // o personagem escolhido na tela de seleção
    const character = await this.repo.getCharacter(user.id, charId);
    if (!character) throw new ServerError(403, charId ? "personagem não encontrado nesta conta" : "crie um personagem antes de entrar");
        // o personagem só entra na sala da zona em que está (a zona é gravada pelo servidor): ninguém "teletransporta" pedindo outra sala
    if ((character.zone ?? START_ZONE) !== this.zone.id) throw new ServerError(403, "zona errada");
    // uma sessão por conta (em qualquer zona): derruba a anterior, exceto quem já está saindo por um portal.
    // A antiga é congelada e GRAVADA antes de lermos a mochila: senão a nova sessão entraria com itens que a antiga ainda perde (ou já passou adiante).
    const old = active.get(user.id);
    let assumir = false;
    if (old) {
      const op = old.room.state.players.get(old.sid);
      if (op && !op.traveling && old.room.emLuta(op)) {
        // em combate não se troca de sessão para escapar: só o MESMO personagem, nesta sala, reassume o corpo como ele está
        if (op.charId !== character.id || old.room !== this) throw new ServerError(403, `${op.name} ainda está em combate: espere a luta acabar.`);
        assumir = true;
      } else if (op) {
        const saindo = op.traveling;
        op.traveling = true; op.invulnUntil = Infinity;
        await old.room.save(op);
        if (old.room.corpos.has(old.sid)) await old.room.removerCorpo(old.sid);
        else if (!saindo) old.room.clients.getById(old.sid)?.leave(4001);
      }
    }
    await gravando.get(character.id);
    const atual = await this.repo.getCharacter(user.id, character.id);
    if (!atual || (atual.zone ?? START_ZONE) !== this.zone.id) throw new ServerError(403, "zona errada");
    const inventory = await this.repo.loadInventory(atual.id, atual.class);
    const quests = await this.repo.loadQuests(character.id);
    const profissoes = await this.repo.loadProfissoes(character.id);
    const proficiencia = await this.repo.loadProficiencia(character.id);
    return { user, character: atual, inventory, quests, profissoes, proficiencia, assumir };
  }

  onJoin(client: Client, options: { load?: boolean } | undefined, auth: JoinAuth) {
    let corpo: [string, Player] | null = null;
    if (auth.assumir) { // reassume quem ficou lutando: vale o que está VIVO na memória, nunca a foto lida do banco
      const old = active.get(auth.user.id);
      const op = old?.room === this ? this.state.players.get(old.sid) : undefined;
      if (!old || !op || op.charId !== auth.character.id || op.dead || op.traveling || op.marketBusy || op.vaultBusy) throw new ServerError(409, "o personagem ainda não pode ser reassumido: tente de novo");
      corpo = [old.sid, op];
    }
    this.userIds.set(client.sessionId, auth.user.id);
    client.send(Evt.Balance, { valores: valoresEfetivos() } satisfies BalanceEvent); // valores efetivos do balanceamento (dicas e fichas mostram os números certos)
    active.set(auth.user.id, { room: this, sid: client.sessionId });
    const pl = new Player();
    const from = arrivals.get(auth.character.id); // chegou por um portal: nasce junto do portal de volta
    arrivals.delete(auth.character.id);
    const gd = gmDestino.get(auth.character.id); // teleporte do Modo Deus entre zonas: nasce na coordenada pedida
    gmDestino.delete(auth.character.id);
    const requested = gd ?? ((from !== undefined && this.zone.arrive[from]) || this.spawnPoint(options?.load !== true));
    const at = this.canStandInTown(requested.x, requested.y) ? requested : this.zone.spawn;
    pl.x = pl.tx = at.x;
    pl.y = pl.ty = at.y;
    // o cliente de verdade avisa que vai carregar (options.load): a bolha já vale durante o load e só começa a contar no Msg.Ready.
    // Sem o aviso (bots e testes antigos) não há bolha: ninguém ganha proteção sem o cliente confirmar que a tela está pronta.
    const porPortal = from !== undefined && from !== 0; // 0 = renasceu na cidade (morte): não é travessia
    if (porPortal) pl.travelOkAt = this.t + TRAVEL_COOLDOWN_S;
    // a bolha de chegada por portal tem intervalo: atravessar de novo logo em seguida não renova a proteção (login e morte sempre dão)
    const agora = Date.now();
    const bolhaLivre = !porPortal || agora - (ultimaBolha.get(auth.character.id) ?? -Infinity) >= ARRIVAL_SHIELD_CD_S * 1000;
    if (options?.load === true && bolhaLivre && !corpo) {
      pl.shield = true; pl.shieldPending = true; pl.shieldUntil = this.t + ARRIVAL_SHIELD_WAIT_S;
      if (porPortal) ultimaBolha.set(auth.character.id, agora);
    }
    pl.name = auth.character.name;
    pl.charId = auth.character.id;
    pl.cls = auth.character.class;
    pl.level = auth.character.level;
    if (process.env.VARIACAO_TEST_LEVEL && process.env.NODE_ENV !== "production") pl.level = Number(process.env.VARIACAO_TEST_LEVEL); // só nos testes (test/variacoes.mjs): nível para testar o desbloqueio
    pl.pvp = this.zone.pvp === true || this.zone.risco === "preta"; // arena e zona preta: PvP ligado desde a entrada (o servidor decide)
    pl.xp = auth.character.xp;
    pl.inv = auth.inventory;
    pl.quests = auth.quests;
    pl.profXp = auth.profissoes;
    pl.prof = auth.proficiencia;
    const xpTeste = Number(process.env.PROF_TEST_XP); // PROF_TEST_XP (só testes): XP inicial de toda profissão ainda sem registro
    if (xpTeste > 0 && process.env.NODE_ENV !== "production") for (const pr of PROFISSOES_LISTA) pl.profXp[pr.id] ??= xpValido(xpTeste);
    pl.autoPotAt = clampAutoPot(auth.character.auto_pot_at); // a escolha da auto-poção volta com o personagem
    pl.variacoes = JSON.stringify(limparEscolhas(auth.character.variacoes, pl.cls as CharClass, pl.level)); // as variações voltam com o personagem (C2.2)
    pl.talentos = JSON.stringify(limparTalentos(auth.character.talentos, pl.cls as CharClass, pl.level)); // os talentos também (C2.3)
    pl.talentosResets = Math.max(0, Math.floor(Number(auth.character.talentos_resets) || 0));
    pl.loadouts = JSON.stringify(limparLoadouts(auth.character.loadouts, pl.cls as CharClass)); // os 3 builds voltam com o personagem (C2.4)
    pl.slotEsc = JSON.stringify(limparEscolhasPeca(auth.character.slots_skill)); // a skill escolhida de cada peça volta com o personagem (Fase 2A)
    pl.gmUsado = auth.character.gm_usado === true; // a marca do personagem volta com ele
    if (isAdmin(auth.user.id) && auth.character.gm_modo) { // Modo Deus volta com o personagem (só para conta admin)
      pl.gm = true;
      pl.gmInvis = auth.character.gm_invis === true;
      pl.gmInvuln = auth.character.gm_invuln === true;
      pl.gmVel = Math.min(GM_VEL_MAX, Math.max(GM_VEL_MIN, Number(auth.character.gm_vel) || 1));
    }
    if (econTest() && !auth.inventory.slots.some(Boolean) && auth.inventory.iron === 0) { // só nos testes (ECON_TEST=1): kit inicial para exercitar loja, fusão e troca sem jogar horas
      const i = auth.inventory;
      i.iron = 50000; i.obols = 2;
      for (const k of ["espada_1m_common", "arco_curto_common", "cetro_common", "varinha_common", "warrior_armor_common", "warrior_armor_common", "warrior_armor_common", "warrior_armor_common", "warrior_armor_rare", "warrior_helmet_epic"]) addItem(i, k, 1);
      addItem(i, "pocao_de_vida", 5);
      if (process.env.GUERREIRO_2B_TEST === "1") for (const k of ["espada_larga_common", "lamina_runica_common", "warrior_boots_common"]) addItem(i, k, 1); // 2B (Guerreiro): armas e botas para testar os slots E e F
      if (process.env.MAGO_TEST === "1") for (const k of ["cajado_arcano_common", "orbe_instavel_common", "mage_helmet_epic", "mage_armor_epic", "mage_boots_epic"]) addItem(i, k, 1); // MAGO_TEST=1 (só testes): peças e armas do Mago
      if (process.env.ARQUEIRO_TEST === "1") for (const k of ["arco_longo_common", "archer_helmet_common", "archer_armor_common", "archer_boots_common"]) addItem(i, k, 1); // ARQUEIRO_TEST=1 (só testes): arma e peças do Arqueiro (sessão completa por classe)
      if (process.env.COLETA_TEST === "1") for (const f of TOOL_IDS.filter((t) => ITEMS[t].tool!.tier === 1)) addItem(i, f, 1); // COLETA_TEST=1 (só testes): ferramentas de coleta de grau 1
      if (process.env.CLERIGO_TEST === "1") for (const k of ["maca_common", "cleric_helmet_common", "cleric_armor_common", "cleric_boots_common"]) addItem(i, k, 1); // CLERIGO_TEST=1 (só testes): arma e peças do Clérigo para as skills da 2B
      if (process.env.CRAFT_TEST === "1") for (const m of ["mat_ferro_bruto", "mat_couro_curtido", "mat_essencia_arcana"]) for (let k = 0; k < 2; k++) addItem(i, m, 50); // CRAFT_TEST=1 (só testes): ingredientes para o craft
      pl.invDirty = true;
    }
    if (auth.inventory.migrated) { pl.invDirty = true; auth.inventory.migrated = false; } // itens antigos traduzidos: grava no próximo salvamento
    this.refreshStats(pl, !corpo);
    if (corpo) this.assumirCorpo(corpo[0], corpo[1], client.sessionId, pl);
    this.state.players.set(client.sessionId, pl);
    this.sendInv(client.sessionId, pl);
    this.sendQuests(client.sessionId, pl);
    void this.sendDicas(client.sessionId);
    this.sendProficiencia(client.sessionId, pl);
    // grupo: registra a presença (o grupo atravessa as zonas: a identidade é o personagem)
    parties.attach({ charId: pl.charId, name: pl.name, sid: client.sessionId, zone: this.zone.id, player: pl, send: (t, m) => this.clients.getById(client.sessionId)?.send(t, m) });
  }

  // ------------------------------------------------------------------ limite de taxa
  // balde de fichas por cliente: rajada de 40, reposição de 30 mensagens/s. Jogo legítimo
  // fica bem abaixo disso (cliques e teclas); excesso é descartado e a insistência derruba a conexão.
  private buckets = new Map<string, { tokens: number; last: number; strikes: number }>();
  private abatesRegistrados = new Set<string>(); // telemetria: 1º abate de cada personagem já anotado nesta execução (evita consulta a cada abate)
  private static readonly CHAT_WINDOW_MS = 8000; // no máximo 5 mensagens de chat a cada 8 s por jogador
  private static readonly CHAT_MAX_IN_WINDOW = 5;
  private chatAt = new Map<string, number[]>();
  private static readonly BURST = 40;
  private static readonly REFILL = 30;
  private static readonly MAX_STRIKES = 100;
  private static readonly STRIKE_DECAY = 10; // infrações perdoadas por segundo

  private allow(client: Client): boolean {
    const now = performance.now();
    let b = this.buckets.get(client.sessionId);
    if (!b) this.buckets.set(client.sessionId, (b = { tokens: ZoneRoom.BURST, last: now, strikes: 0 }));
    const dtS = (now - b.last) / 1000;
    b.tokens = Math.min(ZoneRoom.BURST, b.tokens + dtS * ZoneRoom.REFILL);
    b.strikes = Math.max(0, b.strikes - dtS * ZoneRoom.STRIKE_DECAY); // bom comportamento "perdoa" aos poucos
    b.last = now;
    if (b.tokens >= 1) {
      b.tokens -= 1;
      return true;
    }
    if (++b.strikes > ZoneRoom.MAX_STRIKES) {
      console.warn(`[anti-abuso] ${client.sessionId} derrubado por excesso de mensagens`);
      client.leave(4003);
    }
    return false;
  }

  async onLeave(client: Client) {
    const sid = client.sessionId;
    const duel=this.duelFor(sid);
    if(duel) this.endDuel(duel[0],"O adversário desconectou: duelo encerrado.",duel[1].active?(duel[1].a===sid?duel[1].b:duel[1].a):undefined);
    const tr = this.trades.get(sid);
    if (tr) this.closeTrade(tr, "O outro jogador saiu.");
    this.tradeInvites.delete(sid);
    this.buckets.delete(sid);
    this.chatAt.delete(sid);
    this.coletando.delete(sid);
    this.coletaEnviado.delete(sid);
    this.nomesEnviados.delete(sid);
    const pl = this.state.players.get(sid);
    if (pl && !this.encerrando && !pl.traveling && !pl.gmInvuln && !(pl.gm && pl.gmInvis) && this.emLuta(pl)) {
      // não se escapa da morte desconectando: o personagem fica no mapa, parado e vulnerável, até a luta acabar (ou ele cair)
      pl.tx = pl.x; pl.ty = pl.y; pl.dashLeft = 0; pl.queued = null; pl.pvpChan = 0;
      this.corpos.add(sid);
      this.autoDispose = false;
      const pr = this.save(pl);
      anotarGravacao(pl.charId, pr);
      return pr;
    }
    await this.sair(sid);
  }

  /** o personagem deixa o mapa de vez: grava e libera a conta */
  private async sair(sid: string, depois?: (p: Player) => Promise<void>) {
    const uid = this.userIds.get(sid);
    if (uid && active.get(uid)?.sid === sid) active.delete(uid);
    this.userIds.delete(sid);
    for (const tr of this.traps.filter((x) => x.owner === sid)) this.removeTrap(tr, "gone"); // armadilhas somem com o dono
    const pl = this.state.players.get(sid);
    if (pl) parties.detach(pl.charId, sid); // continua no grupo (ausente) por um tempo: recarregar ou atravessar não o desfaz
    this.state.players.delete(sid);
    if (!pl) return;
    void registrarEvento(this.repo.db, "saida", { contaId: uid, personagemId: pl.charId, dados: { nivel: pl.level, zona: this.zone.id } });
    let pr = this.save(pl);
    if (depois) pr = pl.saveChain = pr.then(() => depois(pl)).catch((e) => console.error("[saida] falha ao gravar:", (e as Error).message));
    anotarGravacao(pl.charId, pr);
    await pr;
  }

  private emLuta(p: Player): boolean {
    return !this.zone.safe && !p.dead && this.t - p.combatAt < saidaCombateS();
  }

  private async removerCorpo(sid: string) {
    if (!this.corpos.delete(sid)) return;
    const caiu = this.state.players.get(sid)?.dead === true && !this.zone.pvp; // abatido: volta em Brasalume, como quem morreu conectado
    await this.sair(sid, caiu ? (p) => this.repo.setZone(p.charId, HUB_ZONE) : undefined);
  }

  /** a nova sessão continua o personagem que ficou na luta: mesmo lugar, vida, recargas, efeitos, mochila e fila de gravação */
  private assumirCorpo(antigo: string, o: Player, novo: string, p: Player) {
    const tr = this.trades.get(antigo);
    if (tr) this.closeTrade(tr, "O outro jogador saiu.");
    const campos = [
      "x", "y", "face", "hp", "mana", "manaF", "pvp", "qMode", "level", "xp", "inv", "quests", "questDirty", "profXp", "prof", "proficienciaDirty", "vault", "dirty", "invDirty", "vaultDirty", "profDirty", "saveChain",
      "autoPotAt", "variacoes", "talentos", "talentosResets", "loadouts", "gm", "gmInvis", "gmInvuln", "gmVel", "gmUsado", "party", "cdUntil", "potionCdUntil", "combatAt", "hurtAt", "regenAcc",
      "stunUntil", "rootUntil", "pullUntil", "pullX", "pullY", "slowUntil", "slowPct", "shredUntil", "shredPct", "ccHist", "invulnUntil", "buffUntil", "buffRed", "reflectUntil", "reflectPct", "emberUntil", "emberPct", "ember", "reflect",
      "healStackUntil", "healStackPct", "healStacks", "guardUntil", "provokeUntil", "hasteUntil", "hastePct", "furiaUntil", "furiaPct", "critUntil", "critBonus", "rangeBonus", "travelOkAt", "dropAt",
    ] as const;
    for (const k of campos) (p as unknown as Record<string, unknown>)[k] = o[k];
    p.tx = p.x; p.ty = p.y;
    this.refreshStats(p);
    for (const t of this.traps) if (t.owner === antigo) t.owner = novo;
    for (const j of this.projs) { if (j.owner === antigo) j.owner = novo; if (j.hit.has(antigo)) j.hit.add(novo); }
    this.state.enemies.forEach((e) => {
      if (e.targetId === antigo) e.targetId = novo;
      if (e.tauntId === antigo) e.tauntId = novo;
      if (e.burnBy === antigo) e.burnBy = novo;
      const c = e.contrib.get(antigo);
      if (c !== undefined) { e.contrib.delete(antigo); e.contrib.set(novo, c); }
    });
    this.state.items.forEach((g) => { if (g.owner === antigo) g.owner = novo; });
    this.corpos.delete(antigo);
    this.userIds.delete(antigo);
    parties.detach(o.charId, antigo);
    this.state.players.delete(antigo);
    this.clients.getById(antigo)?.leave(4001); // a sessão antiga ainda aberta (outra aba) é derrubada
  }

  onBeforeShutdown() {
    this.encerrando = true;
    return super.onBeforeShutdown();
  }

  /** ajuste de balanceamento ao vivo: avisa os clientes e ajusta o que já está em jogo (vida dos inimigos e dos jogadores vivos) */
  private aplicarBalanceamento(mudou: string[]) {
    if (mudou.length === 0) return;
    this.broadcast(Evt.Balance, { valores: valoresEfetivos() } satisfies BalanceEvent);
    // inimigos vivos: a vida nova vale também para eles, mantendo a fração que ainda têm (o dano já usa o valor novo a cada golpe)
    this.state.enemies.forEach((e) => {
      if (!mudou.includes(`inimigo.${e.kind}.hp`)) return;
      const novo = enemyHp(e.level, e.kind);
      if (novo === e.maxHp) return;
      const frac = e.maxHp > 0 ? e.hp / e.maxHp : 1;
      e.maxHp = novo;
      if (e.st !== "dead") e.hp = Math.max(1, Math.round(novo * frac));
    });
    // jogadores vivos: a vida máxima da classe muda; quem está vivo mantém a fração de vida que tinha
    if (mudou.some((k) => k.startsWith("classe."))) {
      this.state.players.forEach((p) => {
        const novo = maxHpFor(this.classOf(p).id, p.level, p.gear.hp);
        if (novo === p.maxHp) return;
        const frac = p.maxHp > 0 ? p.hp / p.maxHp : 1;
        p.maxHp = novo;
        if (!p.dead) p.hp = Math.max(1, Math.min(novo, Math.round(novo * frac)));
      });
    }
  }

  /** Modo Deus ligado (com as travas): o personagem não negocia, não usa mercado nem baú. Avisa quem tentou. */
  private gmTravado(sid: string): boolean {
    const pl = this.state.players.get(sid);
    if (!(pl?.gm || pl?.gmUsado) || !travasAtivas()) return false;
    this.notify(sid, pl.gmUsado
      ? "Este personagem usou o Modo Deus: fica isolado da economia (mercado, negociação e baú)."
      : "Modo Deus ligado: este personagem não negocia, não usa o mercado nem o baú.");
    return true;
  }

  /** marca permanente: o personagem usou moedas, item ou XP do Modo Deus */
  private async marcaGmUsado(p: Player): Promise<void> {
    if (p.gmUsado) return;
    p.gmUsado = true;
    await this.repo.marcarGmUsado(p.charId);
  }

  private achaJogador(charId: unknown): [string, Player] | null {
    if (typeof charId !== "string" || !charId) return null;
    let r: [string, Player] | null = null;
    this.state.players.forEach((o, oid) => { if (!r && o.charId === charId) r = [oid, o]; });
    return r;
  }

  // ------------------------------------------------------------------ Modo Deus (ferramenta de admin)
  /**
   * Uma ação do Modo Deus no personagem desta sessão. A rota do painel já confirmou sessão, conta admin e token;
   * aqui se confere de novo. Quem chama grava a auditoria com `antes` e `depois`.
   */
  async gmAcao(sid: string, acao: string, q: Record<string, unknown>): Promise<GmResultado> {
    const p = this.state.players.get(sid);
    if (!p || !isAdmin(this.userIds.get(sid))) return { ok: false, status: 403, erro: "Acesso restrito a administradores." };
    const bad = (erro: string): GmResultado => ({ ok: false, status: 400, erro });
    const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : NaN);
    const semMorte = acao !== "modo" && acao !== "reviver";
    if (p.dead && semMorte) return { ok: false, status: 409, erro: "Você está morto: espere renascer para usar esta ação." };

    switch (acao) {
      case "modo": {
        const antes = { modo: p.gm, invis: p.gmInvis, invuln: p.gmInvuln, vel: p.gmVel };
        if (q.ligado === false) { p.gm = false; p.gmInvis = false; p.gmInvuln = false; p.gmVel = 1; }
        else {
          const mexeu = q.ligado === true || q.invis !== undefined || q.invuln !== undefined || q.vel !== undefined;
          if (!mexeu) return bad("Nada a mudar no Modo Deus.");
          if (q.ligado === true) p.gm = true;
          if (q.invis !== undefined && typeof q.invis !== "boolean") return bad("Invisível: sim ou não.");
          if (q.invuln !== undefined && typeof q.invuln !== "boolean") return bad("Invulnerável: sim ou não.");
          if (!p.gm && (q.invis !== undefined || q.invuln !== undefined || q.vel !== undefined)) return { ok: false, status: 409, erro: "Ligue o Modo Deus antes de mudar invisibilidade, invulnerabilidade ou velocidade." };
          if (typeof q.invis === "boolean") p.gmInvis = q.invis;
          if (typeof q.invuln === "boolean") p.gmInvuln = q.invuln;
          if (q.vel !== undefined) {
            const v = velocidadeValida(q.vel);
            if (v === null) return bad(`Velocidade de ${GM_VEL_MIN} a ${GM_VEL_MAX}.`);
            p.gmVel = v;
          }
        }
        await this.repo.setGmModo(p.charId, { modo: p.gm, invis: p.gmInvis, invuln: p.gmInvuln, vel: p.gmVel });
        const depois = { modo: p.gm, invis: p.gmInvis, invuln: p.gmInvuln, vel: p.gmVel };
        this.notify(sid, p.gm ? "Modo Deus ligado." : "Modo Deus desligado.");
        return { ok: true, resumo: p.gm ? "Modo Deus ligado" : "Modo Deus desligado", antes, depois };
      }

      case "xp": {
        const antes = { nivel: p.level, xp: p.xp };
        const nivel = q.nivel === undefined ? undefined : num(q.nivel);
        const xp = q.xp === undefined ? undefined : num(q.xp);
        if (nivel === undefined && xp === undefined) return bad("Informe XP ou nível.");
        if (nivel !== undefined && (!Number.isInteger(nivel) || nivel < 1 || nivel > LEVEL_CAP)) return bad(`Nível de 1 a ${LEVEL_CAP}.`);
        if (xp !== undefined && (!Number.isInteger(xp) || xp < 1 || xp > 10_000_000)) return bad("XP de 1 a 10.000.000.");
        if (nivel !== undefined) { p.level = nivel; p.xp = 0; }
        if (xp !== undefined) this.addXp(sid, p, xp);
        p.dirty = true;
        this.refreshStats(p);
        await this.marcaGmUsado(p);
        return { ok: true, resumo: `Nível ${p.level} (XP ${p.xp})`, antes, depois: { nivel: p.level, xp: p.xp }, detalhes: { nivelPedido: nivel, xpDado: xp } };
      }

      case "item": {
        const v = validarItemGm({ id: q.id, qtd: q.qtd, refino: q.refino, afixos: q.afixos });
        if (!v.ok) return bad(v.error);
        const teste: Inventory = { ...p.inv, slots: p.inv.slots.map((s) => (s ? { ...s } : null)) };
        if (addItem(teste, v.id, v.qtd, v.af, v.refino, undefined, true) > 0) return { ok: false, status: 409, erro: "Mochila sem espaço para isso." };
        p.inv.slots = teste.slots;
        p.invDirty = true;
        this.sendInv(sid, p);
        await this.marcaGmUsado(p);
        return { ok: true, resumo: `${ITEMS[v.id].name} x${v.qtd} na mochila (vinculado ao GM)`, detalhes: { item: v.id, qtd: v.qtd, refino: v.refino, afixos: v.af } };
      }

      case "moedas": {
        const tipo = q.tipo === "obols" ? "obols" : q.tipo === "iron" ? "iron" : null;
        const qtd = num(q.qtd);
        if (!tipo) return bad("Moeda: iron (Tostões) ou obols (Óbolos).");
        if (!Number.isInteger(qtd) || qtd < 1 || qtd > 1_000_000_000) return bad("Quantidade de 1 a 1.000.000.000.");
        const antes = { [tipo]: p.inv[tipo] };
        p.inv[tipo] = Math.min(MAX_COINS, p.inv[tipo] + qtd);
        p.invDirty = true;
        this.sendInv(sid, p);
        await this.marcaGmUsado(p);
        return { ok: true, resumo: `+${qtd} ${tipo === "iron" ? "Tostões" : "Óbolos"}`, antes, depois: { [tipo]: p.inv[tipo] }, detalhes: { moeda: tipo, qtd } };
      }

      case "curar": {
        const antes = { hp: p.hp, mana: p.mana };
        p.hp = p.maxHp;
        p.manaF = p.maxMana;
        p.mana = p.maxMana;
        return { ok: true, resumo: "Vida e recurso cheios", antes, depois: { hp: p.hp, mana: p.mana } };
      }

      case "teleporte": {
        if (typeof q.jogador === "string" && q.jogador) { // até um jogador desta zona
          const alvo = this.achaJogador(q.jogador);
          if (!alvo || alvo[1] === p) return { ok: false, status: 404, erro: "Jogador não está nesta zona." };
          const antes = { x: p.x, y: p.y };
          p.x = p.tx = alvo[1].x;
          p.y = p.ty = alvo[1].y;
          return { ok: true, resumo: `Teleportado até ${alvo[1].name}`, antes, depois: { x: p.x, y: p.y }, detalhes: { jogador: q.jogador } };
        }
        const zona = q.zona === undefined ? this.zone.id : num(q.zona);
        const x = num(q.x), y = num(q.y);
        const dest = ZONES[zona];
        if (!dest) return bad("Zona inexistente.");
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > dest.w - 1 || y > dest.h - 1) return bad(`Coordenada dentro da zona: x de 0 a ${dest.w - 1}, y de 0 a ${dest.h - 1}.`);
        if (zona === this.zone.id) {
          if (!this.canStandInTown(x, y)) return bad("Destino bloqueado por construção ou limite do mapa.");
          const antes = { x: p.x, y: p.y };
          p.x = p.tx = x;
          p.y = p.ty = y;
          return { ok: true, resumo: `Teleportado para (${x}, ${y})`, antes, depois: { x, y }, detalhes: { zona, x, y } };
        }
        if (p.traveling) return { ok: false, status: 409, erro: "Você já está atravessando para outra zona." };
        gmDestino.set(p.charId, { x, y }); // a próxima entrada nasce na coordenada pedida
        void this.travel(sid, p, { to: zona }, true); // o admin não passa pelo tempo de combate
        return { ok: true, resumo: `Teleporte para ${dest.name} (${x}, ${y})`, detalhes: { zona, x, y } };
      }

      case "puxar": {
        const alvo = this.achaJogador(q.jogador);
        if (!alvo || alvo[1] === p) return { ok: false, status: 404, erro: "Jogador não está nesta zona (puxar só vale na mesma zona)." };
        const [tid, t] = alvo;
        const antes = { x: t.x, y: t.y };
        const px = clamp(p.x + 1, 0, this.zone.w - 1), py = clamp(p.y, 0, this.zone.h - 1);
        if (!this.canStandInTown(px, py)) return bad("Espaço ao lado do administrador está bloqueado.");
        t.x = t.tx = px;
        t.y = t.ty = py;
        this.notify(tid, `Um administrador puxou você até ele.`);
        return { ok: true, resumo: `${t.name} puxado até você`, antes, depois: { x: t.x, y: t.y }, detalhes: { jogador: t.charId } };
      }

      case "reviver": {
        const alvo = this.achaJogador(q.jogador);
        if (!alvo) return { ok: false, status: 404, erro: "Jogador não está nesta zona." };
        const [tid, t] = alvo;
        if (!t.dead) return bad("Este jogador não está morto.");
        const antes = { hp: t.hp, morto: true };
        t.dead = false;
        t.deadUntil = 0;
        t.hp = t.maxHp;
        t.tx = t.x; t.ty = t.y;
        this.notify(tid, "Um administrador trouxe você de volta.");
        return { ok: true, resumo: `${t.name} reviveu`, antes, depois: { hp: t.hp, morto: false }, detalhes: { jogador: t.charId } };
      }

      case "monstros": {
        const modo = q.modo === "renascer" ? "renascer" : q.modo === "matar" ? "matar" : null; // "acao" já é o nome da ação (monstros)
        if (!modo) return bad("Use matar ou renascer.");
        const raio = q.raio === undefined ? 0 : num(q.raio);
        if (!Number.isFinite(raio) || raio < 0 || raio > 200) return bad("Raio de 0 (zona toda) a 200.");
        let n = 0;
        this.state.enemies.forEach((e, eid) => {
          if (raio > 0 && dist(e.x, e.y, p.x, p.y) > raio) return;
          if (modo === "matar") {
            if (e.st === "dead") return;
            e.hp = 0; e.st = "dead"; e.respawnAt = this.t + enemyKind(e.kind).respawnS;
            e.targetId = ""; e.contrib.clear(); e.fightStart = 0;
            this.broadcast(Evt.Died, { k: "e", id: eid });
          } else {
            e.hp = e.maxHp; e.x = e.sx; e.y = e.sy; e.st = "idle";
            e.contrib.clear(); e.fightStart = 0; e.lastHurt = -1e9;
          }
          n++;
        });
        return { ok: true, resumo: `${n} monstro(s) ${modo === "matar" ? "abatido(s)" : "renascido(s)"}`, detalhes: { modo, raio, quantos: n } };
      }

      default:
        return bad("Ação desconhecida.");
    }
  }

  /** zona desta sala e quantos jogadores estão nela (painel de administração) */
  infoZona(): { zona: number; nome: string; jogadores: number } {
    return { zona: this.zone.id, nome: this.zone.name, jogadores: this.state.players.size };
  }

  /** aviso discreto para uma sessão desta sala (usado pelo painel, fora da sala) */
  notificarSessao(sid: string, text: string) {
    this.notify(sid, text);
  }

  async onDispose() {
    liveRooms.delete(this);
    this.soltarBalance?.();
    clearInterval(this.saver);
    if (this.anuncioTimer) clearInterval(this.anuncioTimer);
    await this.saveAll();
  }

  // ------------------------------------------------------------------ persistência
  /** Os salvamentos de um mesmo jogador rodam em fila: um estado velho nunca termina depois de um novo. */
  private save(p: Player): Promise<void> {
    p.saveChain = p.saveChain.then(() => this.doSave(p));
    return p.saveChain;
  }

  private async doSave(p: Player) {
    if (!p.charId || (!p.dirty && !p.invDirty && !p.vaultDirty && !p.questDirty.size && !p.profDirty && !p.proficienciaDirty)) return;
    const progress = p.dirty, inv = p.invDirty, vault = p.vaultDirty && !!p.vault;
    const qIds = [...p.questDirty];
    const qRows = qIds.map((id) => p.quests.get(id)).filter((q): q is QuestRt => !!q); // fotografia copiada agora (antes de qualquer espera)
    const prof = p.profDirty ? { ...p.profXp } : null;
    const proficiencia = p.proficienciaDirty ? { ...p.prof } : null;
    p.dirty = p.invDirty = p.vaultDirty = p.profDirty = p.proficienciaDirty = false;
    p.questDirty.clear();
    try {
      if (prof) await this.repo.saveProfissoes(p.charId, prof);
      if (proficiencia) await this.repo.saveProficiencia(p.charId, proficiencia);
      if (qRows.length) await this.repo.saveQuests(p.charId, qRows);
      if (progress) await this.repo.saveProgress(p.charId, p.level, p.xp);
      if (vault) await this.repo.saveInventoryAndVault(p.charId, p.inv, p.vault!); // bolsa e baú na MESMA transação
      else if (inv) await this.repo.saveInventory(p.charId, p.inv);
    } catch (e) {
      p.dirty ||= progress; // tenta de novo no próximo ciclo
      p.invDirty ||= inv;
      p.vaultDirty ||= vault;
      p.profDirty ||= !!prof;
      p.proficienciaDirty ||= !!proficiencia;
      qIds.forEach((id) => p.questDirty.add(id));
      console.error("[db] falha ao salvar personagem:", (e as Error).message);
    }
  }

  private async saveAll() {
    await Promise.all([...this.state.players.values()].map((p) => this.save(p)));
  }

  // ------------------------------------------------------------------ quests (C1.1)
  /** Fotografia completa das quests para o dono. */
  private sendQuests(sid: string, p: Player) {
    this.clients.getById(sid)?.send(Evt.Quests, { quests: estadoParaCliente(p.quests) } satisfies QuestEvent);
  }

  /** Marca as quests alteradas (grava no próximo salvamento), avisa o dono e, se alguma ficou pronta, diz para entregar. */
  private questsMudaram(sid: string, p: Player, ids: string[]) {
    if (!ids.length) return;
    ids.forEach((id) => p.questDirty.add(id));
    this.sendQuests(sid, p);
    for (const id of ids) {
      const rt = p.quests.get(id);
      if (rt?.estado === "pronta") this.notifyOk(sid, `Missão pronta para entregar: ${DEFS.get(id)?.nome ?? id}.`);
    }
  }

  /** Mochila mudou: recalcula os objetivos "coletar" (o que o personagem tem agora). */
  private questsDaMochila(sid: string, p: Player) {
    const ids: string[] = [];
    for (const rt of p.quests.values()) {
      const def = DEFS.get(rt.id);
      if (def && atualizarColetas(rt, def, p.inv)) ids.push(rt.id);
    }
    this.questsMudaram(sid, p, ids);
  }

  /** NPC da quest ao alcance (distância do SERVIDOR). */
  private npcPerto(p: Player, npc: string): boolean {
    const n = zoneNpcs(this.zone.id).find((q) => q.id === npc);
    return !!n && dist(p.x, p.y, n.x, n.y) <= NPC_REACH;
  }

  /** Um abate contou para as quests deste jogador (mesmo caminho do XP: só quem é elegível). */
  private questAbate(sid: string, p: Player, kind: string, zona: number) {
    this.questsMudaram(sid, p, progredirAbate(p.quests, DEFS, kind, zona).map((rt) => rt.id));
  }

  /** Uma habilidade (skill1..3, ultimate) disparou: conta nas quests "usar" (C1.4). */
  private questUso(sid: string, p: Player, a: string) {
    if (p.quests.size === 0 || !["skill1", "skill2", "skill3", "ultimate"].includes(a)) return;
    this.questsMudaram(sid, p, progredirUso(p.quests, DEFS, a as AcaoUsar).map((rt) => rt.id));
  }

  /** Conferência dos objetivos "chegar" (a cada 0,5 s, só para quem tem quest ativa). */
  private checarChegadas() {
    this.state.players.forEach((p, sid) => {
      if (p.dead || p.traveling || p.quests.size === 0) return;
      this.questsMudaram(sid, p, progredirChegada(p.quests, DEFS, this.zone.id, p.x, p.y).map((rt) => rt.id));
    });
  }

  /** Dicas já vistas pelo personagem (C1.6), enviadas ao dono. */
  private async sendDicas(sid: string) {
    const pl = this.state.players.get(sid);
    if (!pl?.charId) return;
    try {
      const ids = dicasValidas(await this.repo.loadDicas(pl.charId));
      this.clients.getById(sid)?.send(Evt.DicasVistas, { ids } satisfies DicasVistasEvent);
    } catch (e) { console.error("[dicas] falha ao ler:", (e as Error).message); }
  }

  /** Grava que o personagem viu a dica (C1.6). Id desconhecido é ignorado. */
  private async dicaVista(sid: string, id: unknown) {
    const pl = this.state.players.get(sid);
    if (!pl?.charId || !dicaValida(id)) return;
    try { await this.repo.marcarDica(pl.charId, id); } catch (e) { console.error("[dicas] falha ao gravar:", (e as Error).message); }
  }

  private questFalar(sid: string, npc: unknown) {
    const p = this.state.players.get(sid);
    if (!p || p.dead || typeof npc !== "string") return;
    if (!this.npcPerto(p, npc)) return this.notify(sid, "Chegue mais perto do NPC.");
    this.questsMudaram(sid, p, progredirFala(p.quests, DEFS, npc).map((rt) => rt.id));
  }

  private questAceitar(sid: string, id: unknown) {
    const p = this.state.players.get(sid);
    if (!p || p.dead) return;
    if (typeof id !== "string") return this.notify(sid, "Missão inválida.");
    const def = DEFS.get(id);
    if (def?.npc && !this.npcPerto(p, def.npc)) return this.notify(sid, "Chegue mais perto de quem dá essa missão.");
    const r = aceitar(p.quests, DEFS, id, p.level, p.inv);
    if (!r.ok) return this.notify(sid, r.error);
    p.questDirty.add(id);
    void registrarEvento(this.repo.db, "quest_aceita", { contaId: this.userIds.get(sid), personagemId: p.charId, dados: { quest: id } });
    this.sendQuests(sid, p);
    this.notifyOk(sid, `Missão aceita: ${r.def.nome}.`);
    // "falar com o próprio NPC que deu a missão": o jogador já está conversando com ele, então conta na hora (não precisa fechar e reabrir)
    if (r.def.npc && r.def.objetivos.some((o) => o.tipo === "falar" && o.npc === r.def.npc)) {
      this.questsMudaram(sid, p, progredirFala(p.quests, DEFS, r.def.npc).map((rt) => rt.id));
    }
    void this.save(p); // aceitar grava na hora (não espera o salvamento periódico)
  }

  /**
   * Entrega: a recompensa e a mudança de estado são gravadas NUMA transação, na fila de salvamento do jogador.
   * Enquanto isso o jogador fica travado (marketBusy), então nada mexe na mochila por outro caminho.
   * Mochila cheia = recusa antes de gravar: nada se perde.
   */
  private questEntregar(sid: string, id: unknown, semDistancia = false) {
    const p = this.state.players.get(sid);
    if (!p || p.dead) return;
    if (typeof id !== "string") return this.notify(sid, "Missão inválida.");
    const def = DEFS.get(id);
    const rt = p.quests.get(id);
    if (!def || !rt) return this.notify(sid, "Você não aceitou essa missão.");
    if (rt.estado === "entregue") return this.notify(sid, "Você já entregou essa missão.");
    if (p.trading || p.marketBusy) return this.notify(sid, "Espere a operação em andamento terminar.");
    const quem = def.npcEntrega ?? def.npc;
    if (quem && !semDistancia && !this.npcPerto(p, quem)) return this.notify(sid, "Chegue mais perto de quem recebe essa missão.");
    this.questsDaMochila(sid, p); // confere o estado com a mochila de agora
    if (rt.estado !== "pronta") return this.notify(sid, "Essa missão ainda não está pronta.");
    p.marketBusy = true;
    p.saveChain = p.saveChain.then(() => this.gravarEntrega(sid, p, def, rt));
  }

  private async gravarEntrega(sid: string, p: Player, def: QuestDef, rt: QuestRt) {
    try {
      if (!p.charId || rt.estado !== "pronta") return;
      const r = aplicarRecompensa(p.inv, def, p.cls as CharClass);
      if (!r.ok) return this.notify(sid, r.error);
      const lv = xpAposGanho(p.level, p.xp, def.recompensa.xp);
      await this.repo.entregarQuest(p.charId, { id: rt.id, estado: "entregue", progresso: [...rt.progresso] }, lv.level, lv.xp, r.inv);
      // gravado: só agora a memória recebe o resultado
      p.inv.slots = r.inv.slots;
      p.inv.iron = r.inv.iron;
      p.inv.obols = r.inv.obols;
      rt.estado = "entregue";
      p.questDirty.delete(rt.id);
      const subiu = lv.level > p.level;
      p.level = lv.level;
      p.xp = lv.xp;
      if (subiu) { this.refreshStats(p, true); this.broadcast(Evt.LevelUp, { id: sid, level: p.level }); }
      this.sendInv(sid, p);
      this.sendQuests(sid, p);
      void registrarEvento(this.repo.db, "quest_entregue", { contaId: this.userIds.get(sid), personagemId: p.charId, dados: { quest: rt.id } });
      this.notifyOk(sid, `Missão concluída: ${def.nome}! Recompensa recebida.`);
    } catch (e) {
      console.error("[quests] falha ao entregar:", (e as Error).message);
      this.notify(sid, "Não foi possível entregar agora. Tente de novo.");
    } finally {
      p.marketBusy = false;
    }
  }

  private addXp(id: string, p: Player, amount: number) {
    if (p.level >= LEVEL_CAP) return;
    p.xp += amount;
    const nivelAntes = p.level;
    let leveled = false;
    while (p.level < LEVEL_CAP && p.xp >= xpToNext(p.level)) {
      p.xp -= xpToNext(p.level);
      p.level++;
      leveled = true;
    }
    if (p.level >= LEVEL_CAP) p.xp = 0;
    if (nivelAntes < 5 && p.level >= 5) void registrarEvento(this.repo.db, "nivel_5", { contaId: this.userIds.get(id), personagemId: p.charId, dados: { nivel: p.level } });
    p.dirty = true;
    if (leveled) {
      this.refreshStats(p, true);
      this.broadcast(Evt.LevelUp, { id, level: p.level });
      void this.save(p); // subir de nível salva na hora
    }
  }

  // ------------------------------------------------------------------ simulação
  // estado extra da sala (não sincronizado): projéteis, armadilhas e efeitos com atraso
  private projs: Proj[] = [];
  private traps: Trap[] = [];
  private pending: { at: number; run: () => void }[] = [];
  private resourcePulseAt = new Map<string, { at: number; amount: number }>(); // campos sobrepostos dão apenas o maior pulso por aliado
  private trilhas: Trilha[] = []; // Rastro Gélido (Mago)
  private sombras: { x: number; y: number; r: number; until: number; next: number; dono: string; dano: number }[] = [];
  private invocados = 0;
  private seq = 0;
  private questChegadaAt = 0; // próxima conferência dos objetivos "chegar" (relógio da simulação)

  private tick(dt: number) {
    this.t += dt;
    this.atualizarNos();
    if (this.t >= this.questChegadaAt) { this.questChegadaAt = this.t + QUEST_CHEGADA_CHECK_S; this.checarChegadas(); } // quests "chegar": conferido 2 vezes por segundo, não a cada tick
    this.state.players.forEach((p, id) => {
      this.updatePlayer(id, p, dt);
      this.updateColeta(id, p);
      this.updatePvp(id, p);
      this.updateRetorno(id, p);
      if (this.corpos.has(id)) return; // sem ninguém no controle: não bebe poção nem atravessa
      this.autoPotTick(id, p);
      if (!p.dead && !p.traveling) { // pisou num portal: atravessa (sem apertar nada)
        const portal = this.zone.portals.find((q) => dist(p.x, p.y, q.x, q.y) <= PORTAL_TRIGGER_RADIUS); // só quem encosta na passagem
        if (portal && entradaPerigosa(this.zone.id, portal.to)) { // risco maior: para e pede confirmação (uma vez por pisada)
          if (!p.atGate) { p.atGate = true; this.avisarRisco(id, p, portal.to); }
        } else if (portal) void this.travel(id, p, portal);
        else p.atGate = false;
      }
    });
    for (const id of [...this.corpos]) {
      const p = this.state.players.get(id);
      if (!p || (p.dead ? this.t >= p.deadUntil : !this.emLuta(p))) void this.removerCorpo(id);
    }
    this.syncNomes();
    this.updateProjectiles(dt);
    this.updateTraps();
    this.updateTrilhas();
    this.updateGround();
    this.updateTrades();
    this.updateDuels();
    if (this.pending.length) {
      const due = this.pending.filter((x) => this.t >= x.at);
      if (due.length) {
        this.pending = this.pending.filter((x) => this.t < x.at);
        due.forEach((x) => x.run());
      }
    }
    this.state.enemies.forEach((e, id) => this.updateEnemy(id, e, dt));
    this.tickSombras();
  }

  private inspectSnapshot(target:Player): InspectEvent {
      const cls = this.classOf(target).id;
      const ps = statsDoPersonagem(cls, target.level, target.gear);
      const critPct = Math.min(100, Math.round((CRIT.chance * 100) + target.gear.crit + (target.gear.kit.crit ?? 0)));
    return {
        name: target.name,
        cls,
        level: target.level,
        poder: target.poder,
        equip: { ...target.inv.equip },
        equipAf: target.inv.equipAf ? { ...target.inv.equipAf } : undefined,
        equipRf: target.inv.equipRf ? { ...target.inv.equipRf } : undefined,
        equipGm: target.inv.equipGm ? { ...target.inv.equipGm } : undefined,
        stats: {
          hp: target.maxHp,
          mana: target.maxMana,
          dano: Math.round(ps.dano),
          defesaPct: Math.round(target.gear.dr * 100),
          criticoPct: critPct,
          cdrPct: Math.round(target.gear.cdr * 100),
          velocidade: Number(MOVE_SPEED.toFixed(1)),
        },
      };
  }

  private duelFor(id:string) {return [...this.duels.entries()].find(([,d])=>d.a===id||d.b===id);}
  private duelGear(p:Player) {return JSON.stringify([p.inv.equip,p.inv.equipAf,p.inv.equipRf,p.inv.equipGm,p.talentos,p.variacoes]);}
  private dueling(a:string,b:string) {const d=this.duelFor(a)?.[1];return !!d?.active&&(d.a===b||d.b===b)&&a!==b;}
  private duelInvite(c:Client,q:{name?:unknown;stake?:unknown}) {
    if(!this.allow(c))return;
    if(this.zone.id!==HUB_ZONE)return this.notify(c.sessionId,"Envie desafios de duelo na cidade de Brasalume.");
    const a=this.state.players.get(c.sessionId);
    if(!a)return;
    const name=typeof q?.name==="string"?q.name.normalize("NFC").trim().toLowerCase():"";
    // O menu envia o nome exibido, não o charId usado pelas ferramentas administrativas.
    const target=[...this.state.players.entries()].find(([,p])=>p.name.normalize("NFC").toLowerCase()===name);
    if(!target||target[0]===c.sessionId)return this.notify(c.sessionId,"Jogador não encontrado nesta zona para o duelo.");
    const [bid,b]=target,stake=q?.stake;
    if(typeof stake!=="number"||!Number.isSafeInteger(stake)||stake<0||stake>1000000000)return this.notify(c.sessionId,"Informe uma aposta inteira entre zero e 1 bilhão de Tostões.");
    if([a,b].some(p=>p.gm||p.gmUsado))return this.notify(c.sessionId,"Personagens que usaram o Modo Deus não podem participar de duelos.");
    if(this.duelFor(c.sessionId)||this.duelFor(bid)||[a,b].some(p=>p.dead||p.traveling||p.trading||p.marketBusy||p.vaultBusy)||dist(a.x,a.y,b.x,b.y)>12)return this.notify(c.sessionId,"Duelo indisponível. Aproxime-se e termine outras operações.");
    if(a.inv.iron<stake||b.inv.iron<stake)return this.notify(c.sessionId,"Os dois precisam ter os Tostões da aposta.");
    const id=String(++this.duelSeq),d={a:c.sessionId,b:bid,stake,until:this.t+25,active:false,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,gearA:this.duelGear(a),gearB:this.duelGear(b)};
    this.duels.set(id,d);
    for(const sid of [d.a,d.b])this.clients.getById(sid)?.send("duel",{id,state:"pending",from:a.name,to:b.name,stake,recipient:sid===d.b,ms:25000,...(sid===d.b?{challenger:this.inspectSnapshot(a)}:{})});
  }
  private duelReply(c:Client,q:{id?:unknown;accept?:unknown}) {
    if(!this.allow(c)||typeof q?.id!=="string")return;
    const d=this.duels.get(q.id);if(!d||d.active||![d.a,d.b].includes(c.sessionId))return;
    if(q.accept!==true)return this.endDuel(q.id,"Convite cancelado.");
    if(c.sessionId!==d.b)return;
    const a=this.state.players.get(d.a),b=this.state.players.get(d.b);
    if(!a||!b||this.t>=d.until||[a,b].some(p=>p.dead||p.traveling||p.trading||p.marketBusy||p.vaultBusy||p.inv.iron<d.stake)||this.duelGear(a)!==d.gearA||this.duelGear(b)!==d.gearB||dist(a.x,a.y,b.x,b.y)>12)return this.endDuel(q.id,"O convite deixou de ser válido.");
    d.active=true;d.until=this.t+180;
    for(const sid of [d.a,d.b]) {const p=this.state.players.get(sid)!;this.breakShield(p);p.invulnUntil=0;this.clients.getById(sid)?.send("duel",{id:q.id,state:"active",opponent:sid===d.a?d.b:d.a,text:"Duelo iniciado! Sair do raio de 20 tiles conta como derrota. Duração: 3 minutos.",ms:180000});}
  }
  private endDuel(id:string,text:string,winner?:string) {
    const d=this.duels.get(id);if(!d)return;this.duels.delete(id);
    const a=this.state.players.get(d.a),b=this.state.players.get(d.b);
    if(d.active&&a&&b) {
      if(winner&&d.stake>0) {
        const win=winner===d.a?a:b,lose=winner===d.a?b:a;
        // Os saldos ficam reservados em memória: operações econômicas são bloqueadas durante o duelo.
        lose.inv.iron-=d.stake;win.inv.iron+=d.stake;
        const ra=this.repo.inventoryRows(a.inv),rb=this.repo.inventoryRows(b.inv);
        const pr=Promise.all([a.saveChain,b.saveChain]).then(()=>this.repo.saveInventoryPair([a.charId,ra],[b.charId,rb])).catch(e=>{a.invDirty=b.invDirty=true;console.error("[duelo] persistência pendente",(e as Error).message);});
        a.saveChain=b.saveChain=pr;this.sendInv(d.a,a);this.sendInv(d.b,b);
      }
      for(const p of [a,b]) {p.hp=Math.max(1,p.hp);p.stunUntil=p.rootUntil=p.pullUntil=0;p.dashLeft=0;p.tx=p.x;p.ty=p.y;}
      this.projs=this.projs.filter(p=>![d.a,d.b].includes(p.owner));
      for(const tr of this.traps.filter(t=>[d.a,d.b].includes(t.owner)))this.removeTrap(tr,"gone");
    }
    for(const sid of [d.a,d.b])this.clients.getById(sid)?.send("duel",{id,state:"ended",text});
  }
  private updateDuels() {
    for(const [id,d] of this.duels) {
      const a=this.state.players.get(d.a),b=this.state.players.get(d.b);
      if(!a||!b||this.t>=d.until){this.endDuel(id,"Duelo encerrado pelo tempo limite, sem aposta transferida.");continue;}
      if(this.duelGear(a)!==d.gearA||this.duelGear(b)!==d.gearB)this.endDuel(id,"Convite cancelado: equipamento ou build alterado.");
      else if(d.active) {
        const da=dist(a.x,a.y,d.cx,d.cy),db=dist(b.x,b.y,d.cx,d.cy);
        if(Math.max(da,db)>20)this.endDuel(id,"Saída da área de duelo: vitória do adversário.",da>db?d.b:d.a);
      }
    }
  }

  private canStandInTown(x: number, y: number): boolean {
    if (!this.mapaCidade) return true;
    return pontoAndavel(this.mapaCidade, x, y, PLAYER_RADIUS); // paredes e água: o tile inteiro; árvores: só o tronco (círculo pequeno)
  }

  private moveInTown(p: Player, x: number, y: number): void {
    const nx = clamp(x, 0, this.zone.w - 1), ny = clamp(y, 0, this.zone.h - 1);
    const sx = p.x, sy = p.y;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(nx - sx), Math.abs(ny - sy)) / 0.25));
    for (let i = 1; i <= steps; i++) {
      const tx = sx + (nx - sx) * i / steps, ty = sy + (ny - sy) * i / steps;
      if (this.canStandInTown(tx, p.y)) p.x = tx;
      if (this.canStandInTown(p.x, ty)) p.y = ty;
    }
  }

  /** Queda no PvE: cada peça vestida perde durabilidade (ver durabilidade.ts); peça quebrada perde os bônus até consertar. */
  protected aoCair(id: string, p: Player) {
    const r = perderDurabilidadeQueda(p.inv);
    if (!r.gastas.length) return;
    p.invDirty = true;
    this.refreshStats(p);
    this.sendInv(id, p);
    if (r.quebradas.length) this.notify(id, `Equipamento destruído: ${r.perdidas.map((i) => ITEMS[i]?.name ?? i).join(", ")}. Conserte as peças danificadas antes que quebrem (Ferreira de Brasalume).`);
    else if (r.alerta.length) this.notify(id, "Seu equipamento está muito danificado. Conserte na Ferreira de Brasalume.");
  }

  /** Queda no PvE: o jogador não volta à cidade; uma barra enche até ele se levantar no lugar.
   *  Sozinho: ~8 s. Em grupo com aliado em pé e o grupo ainda lutando: bem devagar; luta resolvida (inimigo morto ou reiniciado): rápido. */
  private atualizarQueda(id: string, p: Player, dt: number) {
    const aliados = new Set<string>();
    this.state.players.forEach((q: Player, qid: string) => { if (qid !== id && !q.dead && q.party && q.party === p.party) aliados.add(qid); });
    let lutando = false;
    if (aliados.size > 0) this.state.enemies.forEach((e: Enemy) => { if (aliados.has(e.targetId) && (e.st === "chase" || e.st === "windup" || e.st === "recover")) lutando = true; });
    const seg = QUEDA_RAPIDA ? 1 : aliados.size === 0 ? QUEDA_SOLO_S : lutando ? QUEDA_GRUPO_LUTANDO_S : QUEDA_GRUPO_LIVRE_S;
    p.queda = Math.min(1, p.queda + dt / seg);
    const v = Math.round(p.queda * 100) / 100;
    if (p.rise !== v) p.rise = v;
    if (p.queda < 1) return;
    p.dead = false; p.rise = -1; p.queda = 0; p.quedaPve = false;
    p.hp = Math.max(1, Math.round(p.maxHp * (QUEDA_RAPIDA ? 1 : QUEDA_VIDA_PCT)));
    p.combatAt = this.t;
    p.invulnUntil = this.t + 3; // um respiro ao levantar
    p.tx = p.x; p.ty = p.y;
  }

  private updatePlayer(id: string, p: Player, dt: number) {
    if (p.dead && p.quedaPve && !p.traveling && !this.corpos.has(id)) { this.atualizarQueda(id, p, dt); return; }
    if (p.dead) {
      if (p.traveling || this.corpos.has(id) || this.t < p.deadUntil) return;
      // arena (PvP): renasce lá dentro, no ponto da arena, sem perda; nunca volta à cidade
      if (!this.zone.safe && !this.zone.pvp && (this.zone.risco || !(process.env.TEST_START_ZONE && process.env.NODE_ENV !== "production"))) {
        // morreu numa zona de combate: vai direto à cidade (o checkpoint). O corpo fica onde caiu (não volta ao ponto de nascimento da zona);
        // a tela de load cobre a viagem e quem chega na cidade já nasce inteiro no ponto de nascimento dela.
        void this.travel(id, p, { to: HUB_ZONE }, true);
        return;
      }
      p.dead = false; // cidade, arena ou testes antigos: renasce aqui mesmo, no ponto de nascimento (na arena, o da arena)
      p.hp = p.maxHp;
      p.manaF = p.maxMana;
      p.mana = p.maxMana;
      const sp = this.zone.pvp ? this.zone.spawn : this.spawnPoint(true);
      p.x = p.tx = sp.x;
      p.y = p.ty = sp.y;
      p.combatAt = -1e9;
      p.invulnUntil = this.t + 2; // um respiro ao renascer
      this.startShield(id, p); // renasceu: bolha de proteção (sem tela de load aqui, conta já)
      return;
    }
    if (p.shield && this.t >= p.shieldUntil) { if (p.shieldPending) this.startShield(id, p); else p.shield = false; } // fim da bolha (ou fim da espera sem aviso do cliente)
    p.buff = this.t < p.buffUntil;
    p.ember = this.t < p.emberUntil;
    this.syncBuffs(id, p);
    p.reflect = this.t < p.reflectUntil;
    p.stunned = this.t < p.stunUntil;
    if (p.canalUntil > 0 && (p.stunned || this.t < p.pullUntil || p.dead)) p.canalUntil = 0; // atordoado, puxado ou morto: a Cura de Emergência é interrompida
    p.rooted = this.t < p.rootUntil;
    if (this.t >= p.healStackUntil) { p.healStacks = 0; p.healStackPct = 0; } // acúmulos de Cura Focada expiraram
    p.healStackS = this.t < p.healStackUntil ? Math.round((p.healStackUntil - this.t) * 10) / 10 : 0; // para a UI mostrar o tempo
    if (p.gear.af.hpRegen > 0 && p.hp < p.maxHp && !p.dead && !this.healBlocked(id, p)) { // Vitalidade (afixo): regenera o tempo todo
      p.regenAcc += p.gear.af.hpRegen * dt;
      const w = Math.floor(p.regenAcc);
      if (w >= 1) { p.hp = Math.min(p.maxHp, p.hp + w); p.regenAcc -= w; }
    }
    if (p.hp < p.maxHp && this.t - p.combatAt >= PLAYER_REGEN_DELAY_S && !this.healBlocked(id, p)) { // fora de combate: recupera aos poucos (o servidor decide)
      p.regenAcc += p.maxHp * PLAYER_REGEN_PCT_S * dt;
      const whole = Math.floor(p.regenAcc);
      if (whole >= 1) { p.hp = Math.min(p.maxHp, p.hp + whole); p.regenAcc -= whole; }
    } else if (p.hp >= p.maxHp) p.regenAcc = 0;
    if (p.manaF < p.maxMana) { // regenera o recurso; só mexe no valor sincronizado quando o inteiro muda
      p.manaF = Math.min(p.maxMana, p.manaF + (this.classOf(p).resource.regen + p.gear.regen) * (this.t < p.manaRegenUntil ? 1 + p.manaRegenPct / 100 : 1) * dt);
      const m = Math.floor(p.manaF);
      if (m !== p.mana) p.mana = m;
    }

    if (p.queued) { // comando guardado: sai quando o deslocamento acabou e a recarga está pronta; vence em meio segundo
      const q = p.queued;
      if (this.t > q.until) { p.queued = null; this.sendTo(id, Evt.ActDenied, { a: q.a }); }
      else if (p.dashLeft <= 0 && this.t >= (p.cdUntil[q.key ?? this.skillDoSlotDe(p, q.a as SlotId) ?? q.a] ?? 0) - 0.05) { p.queued = null; this.doAction(id, p, q.a as SlotId, q.ax, q.ay, q.key as SkillKey | undefined); }
    }
    if (this.t < p.pullUntil) { // puxado pelo Compressor de Ar: vai até o ponto; depois fica atordoado
      const d = Math.hypot(p.pullX - p.x, p.pullY - p.y);
      if (!p.rooted && d > 0.5) {
        const sp = Math.max(d, 0.5) / Math.max(0.05, p.pullUntil - this.t);
        const st = Math.min(d, sp * dt);
        p.x += ((p.pullX - p.x) / d) * st;
        p.y += ((p.pullY - p.y) / d) * st;
      }
      p.tx = p.x; p.ty = p.y;
      return;
    }
    if (p.stunned) { p.dashLeft = 0; p.tx = p.x; p.ty = p.y; return; } // atordoado: parado, sem deslocamento

    if (p.dashLeft > 0) {
      const step = Math.min(dt, p.dashLeft);
      if (this.mapaCidade) {
        const ox = p.x, oy = p.y;
        this.moveInTown(p, p.x + p.dashVx * step, p.y + p.dashVy * step);
        if (p.x === ox && p.y === oy) p.dashLeft = 0;
      } else {
        p.x = clamp(p.x + p.dashVx * step, 0, this.zone.w - 1);
        p.y = clamp(p.y + p.dashVy * step, 0, this.zone.h - 1);
      }
      p.dashLeft -= dt;
      if (p.dashLeft <= 0) { p.tx = p.x; p.ty = p.y; }
      return;
    }
    if (p.rooted) { p.tx = p.x; p.ty = p.y; return; } // enraizado (Correntes): não anda

    if (Math.hypot(p.tx - p.x, p.ty - p.y) < 0.01) return;
    // Na cidade, o próximo ponto pode ser um canto do chafariz (contorno até o destino pedido).
    const alvo = this.zone.id === HUB_ZONE ? desvioDoChafariz(p.x, p.y, p.tx, p.ty, PLAYER_RADIUS) : { x: p.tx, y: p.ty };
    const dx = alvo.x - p.x, dy = alvo.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const foraDeCombate = this.t - p.combatAt >= PLAYER_REGEN_DELAY_S; // Capa do Andarilho: só fora de combate
    const step = Math.min(d, MOVE_SPEED * dt * (p.gm ? p.gmVel : 1) * (this.t < p.moveHasteUntil ? 1 + p.moveHastePct / 100 : 1) * (this.t < p.speedUntil ? 1 + p.speedPct / 100 : 1) * (foraDeCombate ? 1 + p.gear.moveFora / 100 : 1) * (this.t < p.canalUntil ? 1 - p.canalSlowPct / 100 : 1) * (this.t < p.slowUntil ? 1 - p.slowPct / 100 : 1) * multVelocidadeAfixo(p.gear.af.moveSpeed)); // Pés Leves (afixo); Modo Deus: velocidade ajustável (1 = normal)
    if (this.mapaCidade) {
      const ox = p.x, oy = p.y;
      this.moveInTown(p, p.x + (dx / d) * step, p.y + (dy / d) * step);
      if (p.x === ox && p.y === oy) { p.tx = p.x; p.ty = p.y; }
    } else {
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
    }
    p.face = Math.atan2(dy, dx);
  }

  // ------------------------------------------------------------------ ações do jogador
  private classOf(p: Player): ClassDef {
    return CLASS_DEFS[p.cls as CharClass] ?? CLASS_DEFS.warrior;
  }

  /** aliado caído mais próximo dentro do raio (para Ressurgir) */
  private nearestDead(id: string, p: Player, radius: number): [string, Player] | null {
    let best: [string, Player] | null = null;
    let bestD = radius;
    this.state.players.forEach((o, oid) => {
      if (!o.dead || this.corpos.has(oid) || this.hostile(id, p, oid, o)) return;
      const d = dist(o.x, o.y, p.x, p.y);
      if (d <= bestD) { bestD = d; best = [oid, o]; }
    });
    return best;
  }

  /** Variação de habilidade (C2.2): só na cidade, só no nível da habilidade, só variação da própria classe e slot. id null = volta à base. */
  private escolherVariacao(id: string, pl: Player, p: { slot?: unknown; id?: unknown }) {
    if(this.duelFor(id)?.[1].active)return this.notify(id,"Termine o duelo para mudar variações.");
    if (pl.dead) return;
    if (!this.zone.safe) return this.notify(id, "Troque as variações na cidade.");
    const slot = p?.slot as VariacaoSlot;
    if (!(VARIACAO_SLOTS as readonly string[]).includes(slot)) return;
    if (!variacaoDesbloqueada(slot, pl.level)) return this.notify(id, `Esta variação libera no nível ${VARIACAO_NIVEL[slot]}.`);
    const novo = typeof p.id === "string" ? p.id : null;
    if (novo !== null) {
      const v = variacaoPorId(novo);
      if (!v || v.classe !== pl.cls || v.slot !== slot) return; // id de outra classe ou de outra habilidade
    }
    const e: EscolhasVariacao = limparEscolhas(pl.variacoes, pl.cls as CharClass, pl.level);
    if (novo === null) delete e[slot]; else e[slot] = novo;
    const json = JSON.stringify(e);
    if (json === pl.variacoes) return;
    pl.variacoes = json;
    if (pl.charId) this.repo.setVariacoes(pl.charId, json).catch((err) => console.error("[db] falha ao gravar as variações:", (err as Error).message));
    const nome = novo ? variacaoPorId(novo)?.nome ?? novo : "base";
    this.notifyOk(id, `${slot === "skill1" ? "Q" : slot === "skill2" ? "W" : "E"}: ${nome}`);
  }

  /** Gasta 1 ponto num talento (C2.3). A validação (pontos, máximo, porta do ramo) é a do shared; o servidor grava e manda o estado. */
  private escolherTalento(sid: string, pl: Player, p: { id?: unknown }) {
    if(this.duelFor(sid)?.[1].active)return this.notify(sid,"Termine o duelo para mudar talentos.");
    if (pl.dead) return;
    const id = typeof p?.id === "string" ? p.id : "";
    const cls = pl.cls as CharClass;
    const esc = limparTalentos(pl.talentos, cls, pl.level);
    const r = podeSubirTalento(esc, cls, pl.level, id);
    if (!r.ok) return this.notify(sid, r.error);
    const novo = subirTalento(esc, id);
    pl.talentos = JSON.stringify(novo);
    this.gravarTalentos(pl);
    this.refreshStats(pl);
    const t = talentoPorId(id);
    this.notifyOk(sid, `${t?.nome ?? id}: rank ${novo[id]}/${t?.max ?? novo[id]}`);
  }

  /** Reset dos talentos (C2.3): só na cidade e pagando tostões (50 × (resets + 1)). Usa a operação de economia (mochila e tostões juntos). */
  private resetarTalentos(client: Client) {
    this.econOp(client, null, null, (p) => {
      if (!this.zone.safe) return { ok: false, error: "Os talentos só podem ser resetados na cidade (Brasalume)." };
      if (p.talentos === "{}") return { ok: false, error: "Nenhum talento para resetar." };
      const custo = resetCusto(p.talentosResets);
      if (p.inv.iron < custo) return { ok: false, error: `Tostões insuficientes (o reset custa ${custo}).` };
      p.inv.iron -= custo;
      p.talentos = "{}";
      p.talentosResets++;
      this.gravarTalentos(p);
      return { ok: true, msg: `Talentos resetados (−${custo} tostões).` };
    });
  }

  /** Grava os talentos e o número de resets em fila (a última gravação é sempre a mais nova). */
  private gravarTalentos(p: Player) {
    if (!p.charId) return;
    const charId = p.charId, json = p.talentos, resets = p.talentosResets;
    p.saveChain = p.saveChain.then(() => this.repo.setTalentos(charId, json, resets)).catch((err) => console.error("[db] falha ao gravar os talentos:", (err as Error).message));
  }

  /** Motivo para não trocar de build agora (builds, C2.4), ou null. Trocar exige cidade segura, personagem vivo e sem combate recente. */
  private loadoutBloqueio(pl: Player): string | null {
    if([...this.duels.values()].some(d=>d.active&&(this.state.players.get(d.a)===pl||this.state.players.get(d.b)===pl)))return "Termine o duelo para alterar a build.";
    if (pl.dead) return "Você está morto.";
    if (!this.zone.safe) return "Troque de build na cidade (Brasalume).";
    const falta = LOADOUT_COMBAT_LOCK_S - (this.t - pl.combatAt);
    if (falta > 0) return `Espere ${Math.ceil(falta)}s sem combate para trocar de build.`;
    return null;
  }

  /** Índice de slot vindo do cliente (0 a 2), ou null se for inválido. */
  private slotBuild(p: { slot?: unknown }): number | null {
    const i = typeof p?.slot === "number" ? p.slot : NaN;
    return Number.isInteger(i) && i >= 0 && i < LOADOUT_SLOTS ? i : null;
  }

  /** Salva as variações e os talentos atuais no slot (o nome fica). O slot salvo vira o build ativo. */
  private salvarLoadout(sid: string, pl: Player, p: { slot?: unknown }) {
    const i = this.slotBuild(p);
    if (i === null) return;
    const bloqueio = this.loadoutBloqueio(pl);
    if (bloqueio) return this.notify(sid, bloqueio);
    const cls = pl.cls as CharClass;
    const lo: Loadouts = limparLoadouts(pl.loadouts, cls);
    lo.slots[i] = { ...lo.slots[i], salvo: true, variacoes: limparEscolhas(pl.variacoes, cls, pl.level), talentos: limparTalentos(pl.talentos, cls, pl.level) }; // o equipamento salvo (C3.6) não é tocado
    lo.ativo = i;
    this.gravarLoadouts(pl, lo);
    this.notifyOk(sid, `${lo.slots[i].nome} salvo.`);
  }

  /** Aplica o build do slot de uma vez (variações e talentos), sem custo. O nível atual decide: um build que não cabe é recusado com o motivo. */
  private aplicarLoadout(sid: string, pl: Player, p: { slot?: unknown }) {
    const i = this.slotBuild(p);
    if (i === null) return;
    const bloqueio = this.loadoutBloqueio(pl);
    if (bloqueio) return this.notify(sid, bloqueio);
    const cls = pl.cls as CharClass;
    const lo: Loadouts = limparLoadouts(pl.loadouts, cls);
    const slot = lo.slots[i];
    const r = validarLoadout(slot, cls, pl.level);
    if (!r.ok) return this.notify(sid, r.error);
    pl.variacoes = JSON.stringify(slot.variacoes);
    if (pl.charId) this.repo.setVariacoes(pl.charId, pl.variacoes).catch((err) => console.error("[db] falha ao gravar as variações:", (err as Error).message));
    pl.talentos = JSON.stringify(slot.talentos);
    this.gravarTalentos(pl);
    this.refreshStats(pl);
    lo.ativo = i;
    this.gravarLoadouts(pl, lo);
    this.notifyOk(sid, `${slot.nome} aplicado.`);
  }

  /** Renomeia o slot (até 16 caracteres, sanitizado; vazio volta ao padrão). */
  private renomearLoadout(pl: Player, p: { slot?: unknown; nome?: unknown }) {
    const i = this.slotBuild(p);
    if (i === null) return;
    const cls = pl.cls as CharClass;
    const lo: Loadouts = limparLoadouts(pl.loadouts, cls);
    lo.slots[i].nome = sanitizarNomeLoadout(p.nome, loadoutNomePadrao(i));
    this.gravarLoadouts(pl, lo);
  }

  /** Salva no slot as peças que o personagem veste agora (C3.6). Não mexe no build de talentos/variações nem no ativo. */
  private salvarEquipLoadout(sid: string, pl: Player, p: { slot?: unknown }) {
    const i = this.slotBuild(p);
    if (i === null) return;
    const bloqueio = this.loadoutBloqueio(pl);
    if (bloqueio) return this.notify(sid, bloqueio);
    const cls = pl.cls as CharClass;
    const inv = pl.inv;
    const build: EquipBuild = {};
    for (const s of EQUIP_SLOTS) {
      const id = inv.equip[s];
      if (!id) continue;
      const af = inv.equipAf?.[s], rf = inv.equipRf?.[s], gm = inv.equipGm?.[s];
      build[s] = { id, ...(af?.length ? { af: [...af] } : {}), ...(rf ? { rf } : {}), ...(gm?.length ? { gm: [...gm] } : {}) };
    }
    const lo: Loadouts = limparLoadouts(pl.loadouts, cls);
    lo.slots[i] = { ...lo.slots[i], equipSalvo: true, equip: build };
    this.gravarLoadouts(pl, lo);
    this.notifyOk(sid, `Equipamento salvo em ${lo.slots[i].nome}.`);
  }

  /** Veste o conjunto salvo no slot (C3.6): peça que não existe mais é ignorada; nada é duplicado nem perdido. */
  private aplicarEquipLoadout(sid: string, pl: Player, p: { slot?: unknown }) {
    const i = this.slotBuild(p);
    if (i === null) return;
    const bloqueio = this.loadoutBloqueio(pl);
    if (bloqueio) return this.notify(sid, bloqueio);
    if (pl.trading || pl.marketBusy) return this.notify(sid, pl.trading ? "Termine ou cancele a troca primeiro." : "Aguarde a operação do mercado.");
    const cls = pl.cls as CharClass;
    const lo: Loadouts = limparLoadouts(pl.loadouts, cls);
    const slot = lo.slots[i];
    if (!slot.equipSalvo) return this.notify(sid, "Este slot não tem equipamento salvo: salve um conjunto nele primeiro.");
    const r = aplicarEquipBuild(pl.inv, slot.equip ?? {}, cls, pl.level);
    if (!r.ok) return this.notify(sid, r.error);
    this.trocaEquipRetorno(sid); // aplicar uma build troca o equipamento: cancela o retorno em andamento
    pl.invDirty = true;
    this.refreshStats(pl);
    this.sendInv(sid, pl);
    this.questsDaMochila(sid, pl);
    this.notifyOk(sid, r.faltando.length ? `${slot.nome} aplicado; ${r.faltando.length} peça(s) não estão mais com você e foram ignoradas.` : `${slot.nome} (equipamento) aplicado.`);
  }

  /** Grava os builds em fila (a última gravação é sempre a mais nova) e manda o estado ao cliente. */
  private gravarLoadouts(pl: Player, lo: Loadouts) {
    pl.loadouts = JSON.stringify(lo);
    if (!pl.charId) return;
    const charId = pl.charId, json = pl.loadouts;
    pl.saveChain = pl.saveChain.then(() => this.repo.setLoadouts(charId, json)).catch((err) => console.error("[db] falha ao gravar os builds:", (err as Error).message));
  }

  private queueAct(p: Player, a: SlotId, key: SkillKey | undefined, ax: number, ay: number) { p.queued = { a, key, ax, ay, until: this.t + 0.5 }; }

  private sendTo(id: string, evt: string, payload: unknown) { this.clients.getById(id)?.send(evt, payload); }

  /** Skill que o slot dispara agora (pelo equipamento ativo e pela escolha de cada peça), ou null se o slot está vazio. */
  private skillDoSlotDe(p: Player, slot: SlotId): SkillKey | null {
    const eq = equipAtivo(p.inv);
    return skillDoSlot(p.cls as CharClass, slot, eq, limparEscolhasPeca(p.slotEsc));
  }

  /** Escolhe qual das 3 skills da peça equipada o slot D/R/F dispara. Em qualquer lugar do mapa, mas só fora de combate. */
  private escolherSkillPeca(id: string, p: Player, msg: { slot?: unknown; i?: unknown }) {
    if (p.dead || p.traveling) return;
    const slot = msg?.slot as SlotPeca, i = msg?.i;
    if (!(SLOTS_PECA as readonly string[]).includes(slot) || typeof i !== "number" || !Number.isInteger(i) || i < 0 || i > 2) return;
    const cls = p.cls as CharClass;
    if (!pecaValidaParaSlot(equipAtivo(p.inv)[SLOT_PECA[slot]], cls, slot)) return this.notify(id, `Equipe ${SLOT_PECA_NOME[slot] === "Botas" ? "as" : "o"} ${SLOT_PECA_NOME[slot].toLowerCase()} do conjunto para escolher a skill.`);
    const falta = SLOT_TROCA_FORA_COMBATE_S - (this.t - p.combatAt);
    if (falta > 0) return this.notify(id, `Em combate: troque a skill ${slot.toUpperCase()} fora de combate (${Math.ceil(falta)}s).`);
    const esc = limparEscolhasPeca(p.slotEsc);
    if ((esc[slot] ?? 0) === i) return;
    if (i === 0) delete esc[slot]; else esc[slot] = i;
    const json = JSON.stringify(esc);
    p.slotEsc = json;
    if (p.charId) this.repo.setSlotsSkill(p.charId, json).catch((err) => console.error("[db] falha ao gravar a skill da peça:", (err as Error).message));
    this.travarSkillsPorTroca(p);
    this.sendTo(id, Evt.SkillTrocaCd, { s: SKILL_TROCA_CD_S });
    this.notifyOk(id, `${slot.toUpperCase()}: ${classAction(cls, opcoesDaPeca(cls, slot, equipAtivo(p.inv)[SLOT_PECA[slot]])[i].skill).name}`);
  }

  /** Balanceamento: trocar a skill de uma peça põe TODAS as habilidades em recarga de SKILL_TROCA_CD_S (mantém a maior). */
  travarSkillsPorTroca(p: Player) {
    if (process.env.SEM_TROCA_CD_TEST === "1" && process.env.NODE_ENV !== "production") return; // só em teste: suítes antigas trocam a skill e usam na hora
    const ate = this.t + SKILL_TROCA_CD_S;
    const chaves = new Set<string>([...Object.keys(CLASS_DEFS[p.cls as CharClass]?.actions ?? {}), "slot:e"]);
    for (const s of SLOT_IDS) { const k = this.skillDoSlotDe(p, s); if (k) chaves.add(k); } // a skill de cada slot (peças e arma), venha de onde vier
    for (const k of chaves) if (k !== "attack" && (p.cdUntil[k] ?? 0) < ate) p.cdUntil[k] = ate;
  }

  /** alvo do ataque básico: "e:<id>" (inimigo vivo) ou "p:<id>" (jogador que as regras de PvP/duelo/zona permitem ferir), dentro do alcance de seleção; senão null */
  private alvoDoBasico(id: string, p: Player, t: unknown): { x: number; y: number } | null {
    if (typeof t !== "string" || t.length > 64 || t.length < 3 || t[1] !== ":") return null;
    const chave = t.slice(2);
    let alvo: { x: number; y: number } | null = null;
    if (t[0] === "e") {
      const e = this.state.enemies.get(chave);
      if (e && e.st !== "dead") alvo = e;
    } else if (t[0] === "p") {
      const o = this.state.players.get(chave);
      if (o && this.canPvpHit(id, o, chave)) alvo = o;
    }
    if (!alvo || dist(p.x, p.y, alvo.x, alvo.y) > ALVO_ALCANCE + ATAQUE_ALVO_FOLGA) return null;
    return { x: alvo.x, y: alvo.y };
  }

  private doAction(id: string, p: Player, slot: SlotId, ax: number, ay: number, forcada?: SkillKey, repeat = false, alvoBasico?: string) {
    const a = forcada ?? this.skillDoSlotDe(p, slot); // chave da skill no pool da classe (o cooldown e os kits de arma usam esta chave)
    if (!a) { // slot vazio: sem a arma ou a peça do conjunto equipada
      this.sendTo(id, Evt.ActDenied, { a: slot });
      return this.notify(id, slot === "e" ? "Equipe uma arma da sua classe para usar o E." : `Equipe ${slot === "d" ? "o elmo" : slot === "r" ? "o peitoral" : "as botas"} do conjunto da sua classe para usar o ${slot.toUpperCase()}.`);
    }
    const mods = modificadoresDaEscolha(limparEscolhas(p.variacoes, p.cls as CharClass, p.level)); // variações escolhidas (C2.2)
    const def: ActionDef = effectiveAction(classAction(p.cls as CharClass, a, p.qMode, mods), a, p.gear.kit, p.gear.cdr); // o kit da arma e as botas ajustam a ação
    if (a === "attack" && p.gear.af.atkSpeed > 0) def.cd *= 1 - p.gear.af.atkSpeed / 100; // Punhos Rápidos (afixo): só o ataque básico
    if (this.t < p.stunUntil) return; // atordoado (PvP ou puxado): não age
    const left = repeat ? 0 : Math.max(p.cdUntil[a] ?? 0, slot === "e" ? p.cdUntil["slot:e"] ?? 0 : 0) - this.t; // E: recarga também POR SLOT (trocar de arma não devolve a ultimate)
    if (left > 0.05) { // em recarga (tolerância de rede)
      if (left <= 0.25) this.queueAct(p, slot, forcada, ax, ay); // quase pronta: guarda o comando em vez de perdê-lo
      else this.sendTo(id, Evt.ActDenied, { a: slot });
      return;
    }
    if (p.dashLeft > 0 && !repeat) return this.queueAct(p, slot, forcada, ax, ay); // durante a esquiva/investida: o comando espera o fim do deslocamento
    this.breakShield(p); // atacar ou usar habilidade estoura a bolha de chegada

    // Ressurgir sem ninguém caído por perto: avisa e NÃO gasta a recarga
    const fallen = def.kind === "revive" ? this.nearestDead(id, p, def.radius ?? 0) : null;
    if (def.kind === "revive" && !fallen) { this.sendTo(id, Evt.ActDenied, { a: slot }); return this.notify(id, "Ninguém caído por perto."); }

    // custo de vida (Fúria Sanguinária): nunca mata e precisa deixar margem de reação (hpKeepPct da vida máxima; sem o campo, 1 de vida); sem vida suficiente a ação NÃO acontece
    const hpCusto = def.hpCostPct ? Math.ceil((p.maxHp * def.hpCostPct) / 100) : 0;
    const hpMargem = def.hpKeepPct ? Math.ceil((p.maxHp * def.hpKeepPct) / 100) : 1;
    if (hpCusto > 0 && p.hp - hpCusto < hpMargem) { this.sendTo(id, Evt.ActDenied, { a: slot }); return this.notify(id, def.hpKeepPct ? `Vida insuficiente: depois do custo precisa sobrar ${def.hpKeepPct}% da vida máxima.` : "Vida insuficiente."); }

    // custo do recurso: sem o suficiente a ação NÃO acontece e a recarga NÃO é gasta
    if (def.kind === "blink" && this.t < p.rootUntil) { this.sendTo(id, Evt.ActDenied, { a: slot }); return this.notify(id, "Enraizado: não dá para piscar."); }
    const cost = repeat ? 0 : (def.cost ?? 0);
    if (cost > 0) {
      if (p.manaF < cost) { this.sendTo(id, Evt.ActDenied, { a: slot }); return this.notify(id, `${this.classOf(p).resource.name} insuficiente.`); }
      p.manaF -= cost;
      p.mana = Math.floor(p.manaF);
    }
    if (hpCusto > 0) p.hp -= hpCusto;

    if (p.canalUntil > this.t) p.canalUntil = 0; // qualquer outra ação encerra a Cura de Emergência (a cura para junto)
    this.interruptPvp(id, p, "act"); // agir cancela a canalização do PvP
    this.cancelarRetorno(id, p, "act");
    let dx = ax - p.x, dy = ay - p.y;
    const aimDist = Math.hypot(dx, dy);
    if (aimDist < 0.01) { dx = Math.cos(p.face); dy = Math.sin(p.face); } else { dx /= aimDist; dy /= aimDist; }
    p.face = Math.atan2(dy, dx);
    if (!repeat) {
      const mente = a !== "attack" && this.t < p.cdrBuffUntil; // Mente Clara: só a recarga que COMEÇA na janela encurta (nunca uma já em curso); a E não volta antes de a janela acabar (recargaMenteClara)
      p.cdUntil[a] = this.t + (a === "attack" ? def.cd / Math.max(0.2, p.atkSpeed * (this.t < p.hasteUntil ? 1 + p.hastePct : 1)) : recargaMenteClara(def.cd, mente ? p.cdrBuffPct : 0, slot === "e", p.cdrBuffUntil - this.t)); // ataque básico: intervalo pela velocidade de ataque
    }
    if (!repeat && slot === "e") p.cdUntil["slot:e"] = p.cdUntil[a]; // trava do slot E: vale para qualquer arma
    if (!repeat && a !== "attack") this.questUso(id, p, a);
    if (!repeat && a !== "attack" && this.t < p.doubleUntil && DUPLICAVEIS.has(def.kind)) { // Duplo Arcano: esta skill (o ataque básico não conta) sai de novo logo depois, sem custo nem recarga, SÓ repetindo dano (ver `fx`)
      p.doubleUntil = 0;
      this.pending.push({ at: this.t + 0.45, run: () => { if (!p.dead && this.state.players.get(id) === p) this.doAction(id, p, slot, ax, ay, a, true); } });
    } // a habilidade disparou (quests "usar")
    if (!mantemMovimento(def)) { // ação interrompe o movimento (buffs de corrida das botas não: segue para o mesmo destino)
      p.tx = p.x;
      p.ty = p.y;
    }

    if (!repeat) this.broadcast(Evt.Swing, { id, a, s: slot, x: p.x, y: p.y, dir: p.face });

    // poder = nível * arma * Brasa de um aliado (vale para dano e cura)
    const power = dmgMult(p.level, p.gear.dmgPct) * (this.t < p.emberUntil ? 1 + p.emberPct / 100 : 1) * (this.t < p.furiaUntil ? 1 + p.furiaPct / 100 : 1);
    const dmg = (def.dmg ?? 0) * power;
    // ponto de colocação (armadilha/chuva): onde o jogador mira, limitado ao alcance
    const place = () => {
      const d = Math.min(aimDist < 0.01 ? (def.placeRange ?? 0) * 0.5 : aimDist, def.placeRange ?? 0);
      return { x: clamp(p.x + dx * d, 0, this.zone.w - 1), y: clamp(p.y + dy * d, 0, this.zone.h - 1) };
    };

    if (def.cleanse && def.kind !== "healAoe") p.rootUntil = 0; // Passo Fantasma: purifica as raízes ANTES de avançar
    // Duplo Arcano: a CÓPIA (repeat) só repete dano. `fx` = a ação sem nenhum efeito além do dano (sem atordoamento, raiz, lentidão, quebra, queimadura, cura, aceleração, zona
    // nem empurrão); contra jogadores o dano da cópia vale DUPLO_COPIA_PVP (teto do par cópia+original por alvo). Conjuração normal: fx = def e pvpMult = 1.
    const fx: ActionDef = repeat ? { ...def, stunS: undefined, rootS: undefined, rootPvpS: undefined, slowPct: undefined, slowS: undefined, shredPct: undefined, shredS: undefined, burnPct: undefined, burnS: undefined, allyHealPct: undefined, hasteAtkPct: undefined, hasteS: undefined, zoneS: undefined, zoneDmg: undefined, knock: 0, selfHeal: undefined } : def;
    const pvpMult = repeat ? DUPLO_COPIA_PVP : 1;
    switch (def.kind) {
      case "selfBuff": { // Olhar de Águia, Rajada Rápida: reforço só em si mesmo
        if (def.hasteAtkPct) { p.hasteUntil = this.t + (def.hasteS ?? 5); p.hastePct = def.hasteAtkPct / 100; }
        if (def.critPct || def.rangePct) { p.critUntil = this.t + (def.critS ?? 5); p.critBonus = def.critPct ?? 0; p.rangeBonus = (def.rangePct ?? 0) / 100; }
        const s = def.buffS ?? 0;
        if (def.manaRegenPct) { p.manaRegenUntil = this.t + s; p.manaRegenPct = def.manaRegenPct; }
        if (def.guardPct) this.grantGuard(p, def.guardPct, def.guardS ?? s);
        if (def.cdrPct) { p.cdrBuffUntil = this.t + s; p.cdrBuffPct = def.cdrPct; }
        if (def.absorb) { p.absorbUntil = this.t + s; p.absorb = def.absorb; p.absorbSlowPct = def.slowPct ?? 0; }
        if (def.doubleS) p.doubleUntil = this.t + def.doubleS;
        if (def.selfDmgPct) { p.furiaUntil = this.t + (def.selfDmgS ?? 6); p.furiaPct = def.selfDmgPct; }
        if (def.moveHastePct) { p.moveHasteUntil = this.t + s; p.moveHastePct = def.moveHastePct; }
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: p.x, y: p.y, r: 1.3, ms: 450, friendly: true });
        break;
      }
      case "melee":
      case "ring": {
        if (a === "attack" && alvoBasico && def.kind === "melee") { // auto-ataque: o golpe SEMPRE acerta o alvo selecionado dentro do alcance (sem cone nem checagem de ângulo)
          const alvo = this.golpeNoAlvo(id, p, alvoBasico, dmg, (def.offset ?? 0) + (def.radius ?? 1));
          if (alvo && alvo.inimigo && def.hitHeal) this.healPlayer(id, p, Math.round(def.hitHeal * power));
          break;
        }
        const cx = p.x + dx * (def.offset ?? 0), cy = p.y + dy * (def.offset ?? 0);
        const n = this.hitEnemies(id, dmg, (e) => {
          const hit = dist(e.x, e.y, cx, cy) <= (def.radius ?? 1) + enemyKind(e.kind).radius;
          if (hit) this.controleEmInimigo(e, def);
          return hit;
        });
        if (n > 0 && def.hitHeal) this.healPlayer(id, p, Math.round(def.hitHeal * power)); // golpe que acerta cura um pouco (Guerreiro)
        this.hitPlayers(id, dmg, (o) => dist(o.x, o.y, cx, cy) <= (def.radius ?? 1) + PLAYER_RADIUS, def);
        break;
      }
      case "dashHit": {
        const ex = p.x + dx * (def.dash ?? 0), ey = p.y + dy * (def.dash ?? 0);
        const sx = p.x, sy = p.y;
        if (def.landing) { // pulo: o impacto vem na chegada, em área (Salto Sísmico)
          const raio = def.radius ?? 1;
          this.pending.push({ at: this.t + (def.dashTime ?? 0.25), run: () => {
            this.hitEnemies(id, dmg, (e) => {
              const hit = dist(e.x, e.y, ex, ey) <= raio + enemyKind(e.kind).radius;
              if (hit) this.controleEmInimigo(e, def);
              return hit;
            });
            this.hitPlayers(id, dmg, (o) => dist(o.x, o.y, ex, ey) <= raio + PLAYER_RADIUS, def);
          } });
          this.startDash(p, dx, dy, def);
          break;
        }
        const noCaminho = (e: Enemy) => distToSegment(e.x, e.y, sx, sy, ex, ey) <= (def.radius ?? 1) + enemyKind(e.kind).radius;
        this.hitEnemies(id, dmg, (e) => {
          const hit = noCaminho(e);
          if (hit) this.controleEmInimigo(e, def);
          return hit;
        });
        const noCaminhoJ = (o: Player) => distToSegment(o.x, o.y, sx, sy, ex, ey) <= (def.radius ?? 1) + PLAYER_RADIUS;
        this.hitPlayers(id, dmg, noCaminhoJ, def);
        if (def.twinCrit) this.pending.push({ at: this.t + 0.2, run: () => { // Golpe Cruzado: o 2º golpe é crítico garantido, em monstros E em jogadores (PvP)
          if (p.dead || this.state.players.get(id) !== p) return; // quem saiu ou caiu no meio do giro não golpeia
          this.hitEnemies(id, dmg, noCaminho, true);
          this.hitPlayers(id, dmg, noCaminhoJ, undefined, undefined, true);
        } });
        this.startDash(p, dx, dy, def);
        break;
      }
      case "tauntBuff":
      case "reflectBuff": {
        { const r = combinarMaior({ pct: p.buffRed, ate: p.buffUntil }, { pct: def.reduction ?? 0, ate: this.t + (def.buffS ?? 0) }, this.t); p.buffUntil = r.ate; p.buffRed = r.pct; } // maior proteção ativa (não soma com Guarda)
        p.buff = true;
        p.provokeUntil = this.t + (def.tauntS ?? 0); // provocação do próprio Guerreiro (buff na UI)
        if (def.kind === "reflectBuff") { p.reflectUntil = p.buffUntil; p.reflectPct = def.reflect ?? 0; p.reflect = true; }
        this.state.enemies.forEach((e) => {
          if (e.st !== "dead" && dist(e.x, e.y, p.x, p.y) <= (def.tauntRadius ?? 0)) {
            e.tauntId = id;
            e.tauntUntil = this.t + (def.tauntS ?? 0);
            if (e.st === "windup" && !e.slam) { e.st = "recover"; e.recoverEnd = this.t + 0.3; } // o golpe mirado em outro é interrompido (a pancada do chefe não)
          }
        });
        break;
      }
      case "dodge": {
        p.invulnUntil = p.dodgeUntil = this.t + (def.invulnS ?? 0);
        this.startDash(p, dx, dy, def);
        break;
      }
      case "blast":
      case "projectile": {
        const pid = `j${++this.seq}`;
        const sx = p.x + dx * 0.6, sy = p.y + dy * 0.6;
        const look = def.kind === "blast" ? "fire" : def.pierce ? "pierce" : p.cls === "mage" ? "arcane" : p.cls === "cleric" ? "bolt" : "arrow";
        const blast = def.kind === "blast" ? def.blast ?? 2 : 0;
        const alcance = (def.range ?? 8) * (a === "attack" && this.t < p.critUntil ? 1 + p.rangeBonus : 1); // Olhar de Águia
        const homing = a === "attack" && alvoBasico && !blast && !def.pierce ? alvoBasico : undefined; // auto-ataque à distância: teleguiado
        const vel = homing ? Math.max(def.speed ?? 12, PROJ_TELEGUIADO_VEL_MIN) : def.speed ?? 12;
        this.projs.push({ id: pid, owner: id, x: sx, y: sy, dx, dy, speed: vel, left: homing ? PROJ_TELEGUIADO_ALCANCE : alcance, homing, radius: def.radius ?? 0.4, dmg, pierce: !!def.pierce, blast, hit: new Set(), shredPct: fx.shredPct, shredS: fx.shredS, shredPvpPct: def.shredPvpPct, rootS: def.rootS, burnDmg: fx.burnPct ? Math.max(1, Math.round((dmg * fx.burnPct) / 100)) : undefined, burnS: fx.burnS, slowPct: fx.slowPct, slowS: fx.slowS, pvpMult: repeat ? pvpMult : undefined });
        this.broadcast(Evt.Proj, { id: pid, x: sx, y: sy, dir: p.face, speed: vel, range: homing ? PROJ_TELEGUIADO_ALCANCE : alcance, look, blast: blast || undefined, t: homing });
        break;
      }
      case "trap": {
        const mine = this.traps.filter((tr) => tr.owner === id);
        while (mine.length >= (def.maxActive ?? 3)) { // passou do limite: a mais antiga some
          const old = mine.shift()!;
          this.removeTrap(old, "gone");
        }
        const pos = place();
        const tr: Trap = { id: `t${++this.seq}`, owner: id, x: pos.x, y: pos.y, r: def.radius ?? 1.5, dmg, armAt: this.t + (def.armS ?? 0.5), expireAt: this.t + (def.lifeS ?? 20), slowPct: def.slowPct, slowS: def.slowS, stealPct: def.stealSpeedPct, stealS: def.stealSpeedS };
        this.traps.push(tr);
        this.broadcast(Evt.Trap, { id: tr.id, s: "set", x: tr.x, y: tr.y, r: tr.r });
        break;
      }
      case "rain": {
        const pos = place();
        const r = def.radius ?? 2;
        const delay = def.delayS ?? 0.8;
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: pos.x, y: pos.y, r, ms: delay * 1000, friendly: true, fx: def.fx });
        this.pending.push({ at: this.t + delay, run: () => {
          let hits = 0;
          const causado = { dano: 0 }; // dano EFETIVO em monstros e jogadores (o excedente de quem morre não conta)
          this.hitEnemies(id, dmg, (e) => {
            const hit = dist(e.x, e.y, pos.x, pos.y) <= r + enemyKind(e.kind).radius;
            if (hit && fx.stunS) this.stunEnemy(e, fx.stunS);
            const raiz = hit && fx.rootS ? this.rootEnemy(e, fx.rootS) : 0;
            if (hit && fx.slowPct) this.slowEnemy(e, fx.slowPct, fx.slowS ?? 3, raiz); // Correntes: a lentidão começa quando a raiz acaba
            if (hit && fx.shredPct) this.shredEnemy(e, fx.shredPct, fx.shredS ?? 5);
            if (hit && fx.burnPct) this.burnEnemy(e, id, Math.max(1, Math.round((dmg * fx.burnPct) / 100)), fx.burnS ?? 0);
            if (hit) hits++;
            return hit;
          }, false, causado);
          hits += this.hitPlayers(id, dmg * pvpMult, (o) => dist(o.x, o.y, pos.x, pos.y) <= r + PLAYER_RADIUS, fx, causado); // gatilhos de acerto valem em monstros E jogadores
          if (fx.allyHealPct && causado.dano > 0) this.healAlliesNear(id, p, pos.x, pos.y, r, Math.round((Math.min(causado.dano, dmg * (fx.allyHealTargets ?? 1e9)) * fx.allyHealPct) / 100)); // Martelo Sagrado: cura por % do dano EFETIVO, com teto de alvos
          if (hits > 0 && fx.hasteAtkPct) { p.hasteUntil = this.t + (fx.hasteS ?? 5); p.hastePct = fx.hasteAtkPct / 100; } // acertou: o ataque básico acelera
          if (fx.zoneS && fx.zoneDmg) this.zonaDeFogo(id, p, pos.x, pos.y, r, fx.zoneS, fx.zoneDmg * power); // Chuva de Fogo: depois do impacto o chão queima (a cópia do Duplo Arcano não repete a zona)
        } });
        break;
      }
      case "pull": {
        const pos = place();
        const r = def.radius ?? 4;
        const until = this.t + (def.pullS ?? 0.4);
        this.state.enemies.forEach((e, eid) => {
          if (e.st === "dead" || dist(e.x, e.y, pos.x, pos.y) > r + enemyKind(e.kind).radius) return;
          if (dmg > 0) { this.damageEnemy(id, eid, e, dmg); if ((e.st as string) === "dead") return; } // o dano vem junto da puxada
          e.pullUntil = until;
          e.pullX = pos.x;
          e.pullY = pos.y;
          e.st = "recover"; // cancela o golpe que ele preparava e o deixa atordoado depois da puxada
          e.recoverEnd = until + (def.stunS ?? 1);
        });
        this.state.players.forEach((o, oid) => { // PvP: o mesmo efeito nos inimigos jogadores (puxa e atordoa depois)
          if (!this.canPvpHit(id, o, oid) || dist(o.x, o.y, pos.x, pos.y) > r + PLAYER_RADIUS) return;
          if (dmg > 0) this.damagePvp(id, oid, o, dmg); // o dano vale mesmo contra quem resiste ao controle
          if (o.dead || this.t < o.ccImmuneUntil) return;
          const m = aplicarResistenciaCc(o.ccHist, "pull", this.t); // puxão + atordoamento = UMA aplicação de controle (resistência progressiva)
          if (m <= 0) return;
          const ate = this.t + (def.pullS ?? 0.4) * m;
          o.pullUntil = ate;
          o.pullX = pos.x;
          o.pullY = pos.y;
          o.stunUntil = Math.max(o.stunUntil, ate + duracaoControle(def.stunS ?? 1, o.gear.af.ccResist) * m); // Vontade de Ferro (afixo): encurta só o atordoamento depois da puxada
          this.interruptPvp(oid, o, "damage");
        });
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: pos.x, y: pos.y, r, ms: (def.pullS ?? 0.4) * 1000, friendly: true });
        break;
      }
      case "healAoe": {
        const base = (def.heal ?? 0) * power;
        const multProprio = this.multCuraPropria(id, p, def.radius ?? 0); // duelo: a cura sobre si mesmo cai (aliados não)
        let healed = 0;
        if(this.zone.id===HUB_ZONE) for(const d of BRASALUME_DUMMIES) if(d.heal&&dist(d.x,d.y,p.x,p.y)<=(def.radius??0)) this.healDummy(d.id,Math.round(base),id);
        this.state.players.forEach((o, oid) => {
          if ((this.duelFor(oid)?.[1].active&&oid!==id) || o.dead || this.hostile(id, p, oid, o) || dist(o.x, o.y, p.x, p.y) > (def.radius ?? 0)) return;
          this.healPlayer(oid, o, Math.round(base * this.healStackMult(o) * (oid === id ? multProprio : 1)), undefined, true, id); // área: sem "from" (só a cura focada desenha o raio do curandeiro); `by` diz quem curou (medidor)
          if (def.guardPct) this.grantGuard(o, def.guardPct, def.guardS ?? 0);
          if (def.cleanse) { o.stunUntil = 0; o.rootUntil = 0; } // purifica: aliado curado sai do atordoamento e das raízes
          healed++;
        });
        if (healed > 0 && def.manaGain) { // curar devolve mana ao Clérigo
          p.manaF = Math.min(p.maxMana, p.manaF + def.manaGain);
          p.mana = Math.floor(p.manaF);
        }
        break;
      }
      case "healFocus": { // um só alvo: o jogador vivo mais perto da mira (até 2,2 tiles dela) dentro do alcance; sem ninguém ali, cura a si mesmo
        let target: [string, Player] = [id, p], bestD = Infinity;
        this.state.players.forEach((o, oid) => {
          if ((this.duelFor(oid)?.[1].active&&oid!==id) || o.dead || o.traveling || this.hostile(id, p, oid, o) || dist(o.x, o.y, p.x, p.y) > (def.range ?? 9)) return;
          const d = dist(o.x, o.y, ax, ay);
          if (d <= 2.2 && d < bestD) { bestD = d; target = [oid, o]; }
        });
        const dummy=BRASALUME_DUMMIES.filter(d=>d.heal&&this.zone.id===HUB_ZONE&&dist(d.x,d.y,p.x,p.y)<=(def.range??9)&&dist(d.x,d.y,ax,ay)<=2.2).sort((a,b)=>dist(a.x,a.y,ax,ay)-dist(b.x,b.y,ax,ay))[0];
        if(dummy) {this.healDummy(dummy.id,Math.round((def.heal??0)*power),id);break;}
        const [tid, t] = target;
        if ((def.heal ?? 0) > 0) this.healPlayer(tid, t, Math.round((def.heal ?? 0) * power * this.healStackMult(t) * (tid === id ? this.multCuraPropria(id, p, def.range ?? 9) : 1)), id, true); // acúmulos atuais valem para esta cura
        if (def.guardPct) this.grantGuard(t, def.guardPct, def.guardS ?? 0); // Escudo da Fé: barreira no alvo
        if (def.cleanse) { t.stunUntil = 0; t.rootUntil = 0; }
        if (def.stackMax) this.addHealStack(t, def.stackMax, def.stackPct ?? 0, def.stackS ?? 0); // e este uso soma mais um
        break;
      }
      case "support": { // reforço genérico (Clérigo 2B): aliados vivos na área (o raio pequeno atinge só o próprio Clérigo)
        let n = 0;
        this.state.players.forEach((o, oid) => {
          if (o.dead || o.traveling || (oid !== id && ((this.duelFor(oid)?.[1].active) || this.hostile(id, p, oid, o))) || dist(o.x, o.y, p.x, p.y) > (def.radius ?? 0)) return;
          n++;
          if (def.heal) this.healPlayer(oid, o, Math.round(def.heal * power), undefined, true, id);
          if (def.guardPct) this.grantGuard(o, def.guardPct, def.guardS ?? 0);
          if (def.cleanse) { o.stunUntil = 0; o.rootUntil = 0; }
          if (def.dmgPct) this.grantEmber(o, def.dmgPct, def.buffS ?? 0);
          if (def.speedPct) { o.speedUntil = this.t + (def.speedS ?? 0); o.speedPct = def.speedPct; }
          if (def.ccImmuneS) o.ccImmuneUntil = this.t + def.ccImmuneS;
        });
        if (n > 0 && def.manaGain) { p.manaF = Math.min(p.maxMana, p.manaF + def.manaGain); p.mana = Math.floor(p.manaF); }
        break;
      }
      case "resourceField": {
        const pos = place();
        const radius = def.radius ?? 3;
        const ticks = Math.max(1, Math.floor(def.buffS ?? 4));
        for (const [aid, last] of this.resourcePulseAt) if (last.at < this.t - 60) this.resourcePulseAt.delete(aid);
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: pos.x, y: pos.y, r: radius, ms: ticks * 1000, friendly: true });
        for (let i = 1; i <= ticks; i++) this.pending.push({ at: this.t + i, run: () => {
          const owner = this.state.players.get(id);
          if (owner !== p || p.dead || p.traveling) return;
          this.state.players.forEach((ally, aid) => {
            if (ally.dead || ally.traveling || this.hostile(id, p, aid, ally) || dist(ally.x, ally.y, pos.x, pos.y) > radius) return;
            const last = this.resourcePulseAt.get(aid);
            const amount = def.manaGain ?? 0;
            const samePulse = last !== undefined && last.at > this.t - 0.9;
            const gain = samePulse ? Math.max(0, amount - last.amount) : amount;
            if (!gain) return;
            this.resourcePulseAt.set(aid, { at: samePulse ? last.at : this.t, amount: samePulse ? amount : gain });
            ally.manaF = Math.min(ally.maxMana, ally.manaF + gain);
            ally.mana = Math.floor(ally.manaF);
          });
        } });
        break;
      }
      case "dashAlly": { // avança até o aliado mais perto da mira (até o alcance); sem aliado, avança na direção da mira
        let best: Player | null = null, bestD = Infinity;
        this.state.players.forEach((o, oid) => {
          if (oid === id || o.dead || o.traveling || this.hostile(id, p, oid, o) || dist(o.x, o.y, p.x, p.y) > (def.range ?? 10)) return;
          const d = dist(o.x, o.y, ax, ay);
          if (d <= 3 && d < bestD) { bestD = d; best = o; }
        });
        let dir = { x: dx, y: dy }, len = def.dash ?? 0;
        if (best) {
          const b = best as Player, d = dist(b.x, b.y, p.x, p.y) || 1;
          dir = { x: (b.x - p.x) / d, y: (b.y - p.y) / d };
          len = Math.max(0, Math.min(len, d - 1));
        } else {
          len = Math.min(def.dashFree ?? len, Math.max(0, dist(ax, ay, p.x, p.y))); // sem aliado: trecho curto rumo à mira, nunca além dela
        }
        p.face = Math.atan2(dir.y, dir.x);
        this.startDash(p, dir.x, dir.y, { ...def, dash: len });
        break;
      }
      case "emberBuff": {
        this.state.players.forEach((o, oid) => {
          if (!o.dead && !this.hostile(id, p, oid, o) && dist(o.x, o.y, p.x, p.y) <= (def.radius ?? 0)) {
            this.grantEmber(o, def.dmgPct ?? 0, def.buffS ?? 0);
          }
        });
        break;
      }
      case "chain": { // Raio em Cadeia (V2): o primeiro alvo é o mais perto da mira (monstro ou, em PvP, jogador hostil) dentro do alcance; depois salta para o mais próximo ainda não atingido. Cada salto leva chainFalloff do dano anterior (38 / 27 / 19)
        const R = def.range ?? 9, salto = def.radius ?? 4, queda = def.chainFalloff ?? 1;
        type AlvoCadeia = { k: string; x: number; y: number; raio: number; bate: (d: number) => void };
        const alvos = (): AlvoCadeia[] => {
          const l: AlvoCadeia[] = [];
          this.state.enemies.forEach((e, eid) => { if (e.st !== "dead") l.push({ k: `e:${eid}`, x: e.x, y: e.y, raio: enemyKind(e.kind).radius, bate: (d) => this.damageEnemy(id, eid, e, d) }); });
          this.state.players.forEach((o, oid) => { if (this.canPvpHit(id, o, oid)) l.push({ k: `p:${oid}`, x: o.x, y: o.y, raio: PLAYER_RADIUS, bate: (d) => this.damagePvp(id, oid, o, d * pvpMult) }); }); // a cópia do Duplo Arcano vale menos contra jogadores
          return l;
        };
        let cur: AlvoCadeia | undefined = alvos().filter((t) => dist(t.x, t.y, p.x, p.y) <= R + t.raio).sort((u, v) => dist(u.x, u.y, ax, ay) - dist(v.x, v.y, ax, ay))[0];
        const atingidos = new Set<string>();
        for (let n = 0; cur && n < (def.chainJumps ?? 3); n++) {
          const alvo: AlvoCadeia = cur;
          atingidos.add(alvo.k);
          this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: alvo.x, y: alvo.y, r: 0.9, ms: 220 + n * 90, friendly: true, fx: def.fx });
          alvo.bate(dmg * queda ** n);
          cur = alvos().filter((t) => !atingidos.has(t.k) && dist(t.x, t.y, alvo.x, alvo.y) <= salto)
            .sort((u, v) => dist(u.x, u.y, alvo.x, alvo.y) - dist(v.x, v.y, alvo.x, alvo.y))[0];
        }
        break;
      }
      case "nova": { // explosão ao redor: dano e empurrão (chefes não são empurrados). A cópia do Duplo Arcano não empurra (fx.knock = 0)
        const r = def.radius ?? 3, k = fx.knock ?? 3;
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: p.x, y: p.y, r, ms: 350, friendly: true, fx: "lightning" });
        this.hitEnemies(id, dmg, (e) => {
          const hit = dist(e.x, e.y, p.x, p.y) <= r + enemyKind(e.kind).radius;
          if (hit && k > 0 && !enemyKind(e.kind).boss) {
            const d = dist(e.x, e.y, p.x, p.y) || 1, until = this.t + 0.25;
            e.pullUntil = until; e.pullX = e.x + ((e.x - p.x) / d) * k; e.pullY = e.y + ((e.y - p.y) / d) * k;
            e.st = "recover"; e.recoverEnd = until + 0.2;
          }
          return hit;
        });
        if (k > 0) this.state.players.forEach((o, oid) => { // PvP: empurrão também vale em jogadores (resistência a deslocamento, imunidade e raiz bloqueiam)
          if (this.canPvpHit(id, o, oid) && dist(o.x, o.y, p.x, p.y) <= r + PLAYER_RADIUS && !(this.zone.safe && !this.dueling(id, oid))) this.knockPlayer(oid, o, p.x, p.y, k);
        });
        this.hitPlayers(id, dmg * pvpMult, (o) => dist(o.x, o.y, p.x, p.y) <= r + PLAYER_RADIUS);
        break;
      }
      case "blink": { // teleporte curto até onde a mira pede (máx. def.dash); o servidor anda o caminho em passos e para antes de qualquer bloqueio
        const alvo = Math.min(def.dash ?? 5, aimDist < 0.01 ? def.dash ?? 5 : aimDist);
        let nx = p.x, ny = p.y;
        for (let d = 0.25; d <= alvo + 1e-6; d += 0.25) {
          const tx = clamp(p.x + dx * d, 0, this.zone.w - 1), ty = clamp(p.y + dy * d, 0, this.zone.h - 1);
          if (this.mapaCidade && !this.canStandInTown(tx, ty)) break;
          nx = tx; ny = ty;
        }
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: p.x, y: p.y, r: 1, ms: 300, friendly: true });
        p.x = p.tx = nx; p.y = p.ty = ny;
        p.dashLeft = 0;
        this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: nx, y: ny, r: 1, ms: 300, friendly: true });
        break;
      }
      case "trail": { // por buffS segundos, a cada 0,4 s o chão sob o conjurador vira um rastro que lentifica inimigos
        const n = Math.floor((def.buffS ?? 4) / 0.4);
        for (let i = 0; i < n; i++) this.pending.push({ at: this.t + i * 0.4, run: () => {
          if (p.dead || this.state.players.get(id) !== p) return;
          this.trilhas.push({ owner: id, x: p.x, y: p.y, r: def.radius ?? 1.3, until: this.t + (def.lifeS ?? 3), slowPct: def.slowPct ?? 40, slowS: def.slowS ?? 1.5 });
          this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: p.x, y: p.y, r: def.radius ?? 1.3, ms: 500, friendly: true });
        } });
        break;
      }
      case "channel": { // Cura de Emergência: cura em pulsos enquanto canaliza; anda bem devagar; acaba com outra ação, controle ou morte
        const dur = def.buffS ?? 4, n = Math.max(1, Math.round(dur / CANAL_TICK_S));
        const ate = this.t + dur, porPulso = ((def.heal ?? 0) * power) / n;
        p.canalUntil = ate; p.canalSlowPct = def.channelSlowPct ?? 70;
        for (let i = 1; i <= n; i++) this.pending.push({ at: this.t + i * CANAL_TICK_S, run: () => {
          if (p.dead || this.state.players.get(id) !== p || p.canalUntil !== ate) return; // interrompida (ou recomeçada): a cura acaba aqui
          this.healPlayer(id, p, Math.round(porPulso), undefined, true, id);
          this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x: p.x, y: p.y, r: 0.9, ms: 420, friendly: true, fx: "holy" });
          if (i === n) p.canalUntil = 0;
        } });
        break;
      }
      case "revive": {
        const [fid, f] = fallen!;
        f.dead = false;
        f.hp = Math.max(1, Math.ceil((f.maxHp * (def.hpPct ?? 50)) / 100));
        f.invulnUntil = this.t + 1.5; // um instante para se reorganizar
        f.tx = f.x;
        f.ty = f.y;
        this.broadcast(Evt.Heal, { id: fid, amount: f.hp, x: f.x, y: f.y, revive: true });
        break;
      }
    }
    if (fx.selfHeal) this.healPlayer(id, p, Math.round(fx.selfHeal * power)); // cura do próprio jogador ao usar (Guerreiro); a cópia do Duplo Arcano não cura
  }

  /**
   * Zona de fogo (Chuva de Fogo): depois do impacto o chão queima por `s` segundos. A cada ZONA_TIQUE_S machuca (monstros e, em PvP, jogadores hostis) quem estiver
   * DENTRO naquele instante, com `total / tiques` de dano base por tique (quem fica até o fim leva `total`; quem sai para de queimar). Sem controle: só dano.
   */
  private zonaDeFogo(id: string, p: Player, x: number, y: number, r: number, s: number, total: number) {
    const tiques = Math.max(1, Math.round(s / ZONA_TIQUE_S)), dano = total / tiques;
    this.broadcast(Evt.Telegraph, { id: `r${++this.seq}`, x, y, r, ms: tiques * ZONA_TIQUE_S * 1000, friendly: true, forma: "brasas" });
    for (let i = 1; i <= tiques; i++) this.pending.push({ at: this.t + i * ZONA_TIQUE_S, run: () => {
      if (this.state.players.get(id) !== p) return; // o dono saiu da sala: a zona some
      this.hitEnemies(id, dano, (e) => dist(e.x, e.y, x, y) <= r + enemyKind(e.kind).radius);
      this.hitPlayers(id, dano, (o) => dist(o.x, o.y, x, y) <= r + PLAYER_RADIUS);
    } });
  }

  /** Bloqueia só a REGENERAÇÃO AUTOMÁTICA em repouso: apanhou há pouco, ou algum inimigo vivo está focando este jogador. Poções, habilidades de cura e aliados não passam por aqui. */
  private healDummy(id:string,amount:number,by:string) {
    const e=this.state.enemies.get(id);if(!e)return;
    if(!BRASALUME_DUMMIES.some(d=>d.id===id&&d.heal)||amount<=0)return;
    const healed=Math.min(amount,e.maxHp-e.hp);e.hp+=healed;
    e.trainingTotal+=healed;e.lastHurt=this.t;
    this.broadcast(Evt.Heal,{id,amount:healed,x:e.x,y:e.y,by});
  }

  /** Multiplicador da cura que o conjurador faz em si mesmo: sozinho (sem aliado no raio) contra 1-2 hostis => CURA_PROPRIA_DUELO_MULT (ver efeitos.ts). */
  private multCuraPropria(id: string, p: Player, raio: number): number {
    let aliados = 0, inimigos = 0;
    this.state.players.forEach((o, oid) => {
      if (oid === id || o.dead || o.traveling || dist(o.x, o.y, p.x, p.y) > raio) return;
      if (this.hostile(id, p, oid, o)) inimigos++; else aliados++;
    });
    return multCuraPropria(aliados, inimigos);
  }

  private healBlocked(id: string, p: Player): boolean {
    if (this.t - p.hurtAt < HEAL_BLOCK_AFTER_HIT_S) return true;
    let focused = false;
    this.state.enemies.forEach((e: Enemy) => { if (!focused && e.targetId === id && (e.st === "chase" || e.st === "windup" || e.st === "recover")) focused = true; });
    return focused;
  }

  /** `habilidade`: cura de habilidade (área/focada) avisa mesmo com a vida cheia: amount 0 e `excesso` = o que curaria (o número aparece para todos) */
  private healPlayer(id: string, p: Player, amount: number, from?: string, habilidade = false, by?: string) {
    if(this.duelFor(id)?.[1].active&&(by??from??id)!==id)return;
    const healer = by && by !== id ? this.state.players.get(by) : undefined;
    if (healer && this.zonaDePvp() && this.emLuta(p)) healer.combatAt = this.t; // sustentar quem luta também é lutar (não dá para sair no meio)
    const before = p.hp;
    const bruto = Math.round(amount * (1 + p.gear.af.healPct / 100)); // Bênção (afixo): cura mais
    p.hp = Math.min(p.maxHp, p.hp + bruto);
    const healed = p.hp - before;
    if (healed > 0) this.broadcast(Evt.Heal, { id, amount: healed, x: p.x, y: p.y, from, by });
    else if (habilidade && bruto > 0) this.broadcast(Evt.Heal, { id, amount: 0, excesso: bruto, x: p.x, y: p.y, from, by });
  }

  /** Atordoa o inimigo (não age até acabar; cancela o golpe que preparava). Chefes resistem: a duração cai para BOSS_CC_RESIST. */
  /** Controles de um golpe sobre um inimigo (atordoar, enraizar, lentidão, quebra de armadura), os que a ação tiver. */
  private controleEmInimigo(e: Enemy, def: ActionDef) {
    if (def.stunS) this.stunEnemy(e, def.stunS);
    const raiz = def.rootS ? this.rootEnemy(e, def.rootS) : 0;
    if (def.slowPct) this.slowEnemy(e, def.slowPct, def.slowS ?? 3, raiz); // raiz + lentidão na mesma ação (Correntes): a lentidão começa quando a raiz acaba
    if (def.shredPct) this.shredEnemy(e, def.shredPct, def.shredS ?? 5);
  }

  private stunEnemy(e: Enemy, s: number) {
    if (e.st === "dead") return;
    const until = this.t + s * (enemyKind(e.kind).boss ? BOSS_CC_RESIST : 1);
    if (until <= e.stunUntil) return;
    e.stunUntil = until;
    if (e.st === "windup") { e.st = "recover"; e.slam = false; e.recoverEnd = until; }
  }

  /** Quebra a armadura: o inimigo recebe +pct% de dano de todas as fontes por s segundos (chefes: metade do bônus). */
  private shredEnemy(e: Enemy, pct: number, s: number) {
    if (e.st === "dead") return;
    const k = enemyKind(e.kind).boss ? 0.5 : 1;
    e.shredPct = Math.max(this.t < e.shredUntil ? e.shredPct : 0, (Math.min(pct, QUEBRA_TETO_PCT) / 100) * k); // maior efeito ativo, teto de 20%
    e.shredUntil = this.t + s;
  }

  /** Lentidão: o inimigo anda -pct% por s segundos (chefes resistem: força e duração caem para BOSS_CC_RESIST). `depoisDe` (s) empurra o fim: a lentidão só pesa depois da raiz (Correntes). */
  private slowEnemy(e: Enemy, pct: number, s: number, depoisDe = 0) {
    if (e.st === "dead") return;
    const boss = !!enemyKind(e.kind).boss;
    e.slowPct = Math.max(this.t < e.slowUntil ? e.slowPct : 0, (Math.min(pct, LENTIDAO_TETO_PCT) / 100) * (boss ? BOSS_CC_RESIST : 1)); // maior efeito ativo, teto de 50%
    e.slowUntil = this.t + depoisDe + s * (boss ? BOSS_CC_RESIST : 1);
  }

  /** Enraíza o inimigo (não anda; se o alvo estiver ao alcance, ainda ataca). Chefes resistem. Devolve a duração aplicada em segundos (0 = não aplicou). */
  private rootEnemy(e: Enemy, s: number): number {
    if (e.st === "dead") return 0;
    const dur = s * (enemyKind(e.kind).boss ? BOSS_CC_RESIST : 1);
    e.rootUntil = Math.max(e.rootUntil, this.t + dur);
    return dur;
  }

  private startDash(p: Player, dx: number, dy: number, def: ActionDef) {
    if (this.t < p.rootUntil) return; // enraizado: não se desloca (a ação do golpe continua valendo)
    const time = def.dashTime ?? 0.25;
    const speed = (def.dash ?? 0) / time;
    p.dashVx = dx * speed;
    p.dashVy = dy * speed;
    p.dashLeft = time;
  }

  // ------------------------------------------------------------------ projéteis e armadilhas
  private updateProjectiles(dt: number) {
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const pr = this.projs[i];
      if (pr.homing) { this.passoTeleguiado(pr, i, dt); continue; }
      const step = Math.min(pr.speed * dt, pr.left);
      const nx = pr.x + pr.dx * step, ny = pr.y + pr.dy * step;
      // alvos no trecho percorrido neste tick (teste por segmento: a flecha rápida não "atravessa" sem acertar)
      const cands: [number, string, Enemy | Player][] = [];
      this.state.enemies.forEach((e, eid) => {
        if (e.st === "dead" || pr.hit.has(eid)) return;
        if (distToSegment(e.x, e.y, pr.x, pr.y, nx, ny) <= pr.radius + enemyKind(e.kind).radius) cands.push([dist(e.x, e.y, pr.x, pr.y), eid, e]);
      });
      this.state.players.forEach((o, oid) => { // jogadores em PvP (as regras de quem pode ser alvo ficam em canPvpHit)
        if (pr.hit.has(oid) || !this.canPvpHit(pr.owner, o, oid)) return;
        if (distToSegment(o.x, o.y, pr.x, pr.y, nx, ny) <= pr.radius + PLAYER_RADIUS) cands.push([dist(o.x, o.y, pr.x, pr.y), oid, o]);
      });
      cands.sort((a, b) => a[0] - b[0]);
      let ended = false;
      if (pr.blast > 0 && cands.length) { // projétil explosivo: não fere direto, explode no primeiro alvo atingido
        const [, , first] = cands[0];
        pr.x = first.x; pr.y = first.y;
        this.explodeBlast(pr);
        this.projs.splice(i, 1);
        this.broadcast(Evt.ProjEnd, { id: pr.id, x: pr.x, y: pr.y, hit: true });
        continue;
      }
      for (const [, eid, e] of cands) {
        pr.hit.add(eid);
        this.acertoProj(pr, eid, e);
        if (!pr.pierce) { ended = true; break; } // flecha comum para no primeiro alvo
      }
      pr.x = nx;
      pr.y = ny;
      pr.left -= step;
      if (ended || pr.left <= 0.001 || nx < 0 || ny < 0 || nx > this.zone.w - 1 || ny > this.zone.h - 1) {
        if (pr.blast > 0) { pr.x = clamp(pr.x, 0, this.zone.w - 1); pr.y = clamp(pr.y, 0, this.zone.h - 1); this.explodeBlast(pr); ended = true; } // fim do alcance: explode no chão
        this.projs.splice(i, 1);
        this.broadcast(Evt.ProjEnd, { id: pr.id, x: pr.x, y: pr.y, hit: ended });
      }
    }
  }

  /** alvo de um projétil teleguiado/golpe: inimigo vivo ou jogador que as regras de PvP ainda permitem ferir (senão null) */
  private resolverAlvoBasico(by: string, t: string): { eid: string; ent: Enemy | Player; inimigo: boolean } | null {
    const chave = t.slice(2);
    if (t[0] === "e") { const e = this.state.enemies.get(chave); return e && e.st !== "dead" ? { eid: chave, ent: e, inimigo: true } : null; }
    const o = this.state.players.get(chave);
    return o && this.canPvpHit(by, o, chave) ? { eid: chave, ent: o, inimigo: false } : null;
  }

  /** aplica o acerto de um projétil comum num alvo (dano e efeitos de controle) */
  private acertoProj(pr: Proj, eid: string, e: Enemy | Player) {
    if (e instanceof Player) { this.damagePvp(pr.owner, eid, e, pr.dmg * (pr.pvpMult ?? 1)); if (!(this.zone.safe && !this.dueling(pr.owner, eid))) this.debuffsEmJogador(eid, e, { rootS: pr.rootS, slowPct: pr.slowPct, slowS: pr.slowS, shredPct: pr.shredPvpPct ?? pr.shredPct, shredS: pr.shredS }); }
    else { this.damageEnemy(pr.owner, eid, e, pr.dmg); if (pr.rootS) this.rootEnemy(e, pr.rootS); if (pr.shredPct) this.shredEnemy(e, pr.shredPct, pr.shredS ?? 5); if (pr.burnDmg) this.burnEnemy(e, pr.owner, pr.burnDmg, pr.burnS ?? 0); if (pr.slowPct) this.slowEnemy(e, pr.slowPct, pr.slowS ?? 3); }
  }

  /** Auto-ataque corpo a corpo: acerta SEMPRE o alvo selecionado se ele está no alcance do golpe (+folga de rede); fora disso o golpe passa em falso. */
  golpeNoAlvo(id: string, p: Player, t: string, dmg: number, alcance: number): { inimigo: boolean } | null {
    const al = this.resolverAlvoBasico(id, t);
    if (!al) return null;
    const r = al.inimigo ? enemyKind((al.ent as Enemy).kind).radius : PLAYER_RADIUS;
    if (dist(p.x, p.y, al.ent.x, al.ent.y) > alcance + r + MELEE_FOLGA) return null;
    if (al.ent instanceof Player) this.damagePvp(id, al.eid, al.ent, dmg);
    else this.damageEnemy(id, al.eid, al.ent as Enemy, dmg);
    return { inimigo: al.inimigo };
  }

  /** Projétil TELEGUIADO do auto-ataque: a cada tick vira para o alvo selecionado e o acerta sempre (ignora cenário e outros inimigos no caminho).
   *  Alvo morto, fora da zona, invulnerável/fora das regras de PvP ou dono que saiu/morreu: o projétil é descartado sem dano (ProjEnd hit:false). */
  private passoTeleguiado(pr: Proj, i: number, dt: number) {
    const dono = this.state.players.get(pr.owner);
    const al = dono && !dono.dead ? this.resolverAlvoBasico(pr.owner, pr.homing!) : null;
    if (!al) { this.projs.splice(i, 1); this.broadcast(Evt.ProjEnd, { id: pr.id, x: pr.x, y: pr.y, hit: false }); return; }
    const r = pr.radius + (al.inimigo ? enemyKind((al.ent as Enemy).kind).radius : PLAYER_RADIUS);
    const d = dist(pr.x, pr.y, al.ent.x, al.ent.y);
    const step = Math.min(pr.speed * dt, pr.left);
    if (d <= r + step) { // impacto (o servidor decide: sempre acerta)
      this.projs.splice(i, 1);
      pr.x = al.ent.x; pr.y = al.ent.y;
      this.acertoProj(pr, al.eid, al.ent);
      this.broadcast(Evt.ProjEnd, { id: pr.id, x: pr.x, y: pr.y, hit: true });
      return;
    }
    pr.dx = (al.ent.x - pr.x) / d; pr.dy = (al.ent.y - pr.y) / d;
    pr.x += pr.dx * step; pr.y += pr.dy * step; pr.left -= step;
    if (pr.left <= 0.001) { this.projs.splice(i, 1); this.broadcast(Evt.ProjEnd, { id: pr.id, x: pr.x, y: pr.y, hit: false }); }
  }

  /** explosão de um projétil "blast": fere inimigos e (em PvP) jogadores numa área ao redor do ponto final */
  private explodeBlast(pr: Proj) {
    this.hitEnemies(pr.owner, pr.dmg, (e) => {
      const hit = dist(e.x, e.y, pr.x, pr.y) <= pr.blast + enemyKind(e.kind).radius;
      if (hit && pr.burnDmg) this.burnEnemy(e, pr.owner, pr.burnDmg, pr.burnS ?? 0);
      if (hit && pr.slowPct) this.slowEnemy(e, pr.slowPct, pr.slowS ?? 3); // Bola de Fogo: lentidão na área da explosão
      return hit;
    });
    this.hitPlayers(pr.owner, pr.dmg * (pr.pvpMult ?? 1), (o) => dist(o.x, o.y, pr.x, pr.y) <= pr.blast + PLAYER_RADIUS, { slowPct: pr.slowPct, slowS: pr.slowS, shredPct: pr.shredPct, shredS: pr.shredS });
  }

  private removeTrap(tr: Trap, s: "boom" | "gone") {
    this.traps = this.traps.filter((x) => x !== tr);
    this.broadcast(Evt.Trap, { id: tr.id, s, x: tr.x, y: tr.y, r: tr.r });
  }

  private updateTrilhas() {
    if (!this.trilhas.length) return;
    this.trilhas = this.trilhas.filter((z) => this.t < z.until);
    for (const z of this.trilhas) {
      this.state.enemies.forEach((e) => { if (e.st !== "dead" && dist(e.x, e.y, z.x, z.y) <= z.r + enemyKind(e.kind).radius) this.slowEnemy(e, z.slowPct, z.slowS); });
      this.state.players.forEach((o, oid) => { if (this.canPvpHit(z.owner, o, oid) && !(this.zone.safe && !this.dueling(z.owner, oid)) && dist(o.x, o.y, z.x, z.y) <= z.r + PLAYER_RADIUS) this.slowPlayer(o, z.slowPct, z.slowS); }); // Estrepes/Rastro Gélido também lentificam jogadores
    }
  }

  private updateTraps() {
    for (const tr of [...this.traps]) {
      if (this.t >= tr.expireAt) { this.removeTrap(tr, "gone"); continue; }
      if (this.t < tr.armAt) continue;
      let trigger = false;
      this.state.enemies.forEach((e) => { if (e.st !== "dead" && dist(e.x, e.y, tr.x, tr.y) <= tr.r + enemyKind(e.kind).radius) trigger = true; });
      this.state.players.forEach((o, oid) => { if (this.canPvpHit(tr.owner, o, oid) && dist(o.x, o.y, tr.x, tr.y) <= tr.r + PLAYER_RADIUS) trigger = true; });
      if (!trigger) continue;
      this.removeTrap(tr, "boom");
      let pegou = false;
      this.hitEnemies(tr.owner, tr.dmg, (e) => {
        const hit = dist(e.x, e.y, tr.x, tr.y) <= tr.r + enemyKind(e.kind).radius;
        if (hit && tr.slowPct) this.slowEnemy(e, tr.slowPct, tr.slowS ?? 4);
        if (hit) pegou = true;
        return hit;
      });
      this.hitPlayers(tr.owner, tr.dmg, (o) => { const hit = dist(o.x, o.y, tr.x, tr.y) <= tr.r + PLAYER_RADIUS; if (hit) pegou = true; return hit; }, { slowPct: tr.slowPct, slowS: tr.slowS ?? 4 });
      const dono = this.state.players.get(tr.owner);
      if (pegou && tr.stealPct && dono && !dono.dead) { // Cilada: rouba velocidade (o dono corre mais rápido por um tempo)
        dono.moveHastePct = this.t < dono.moveHasteUntil ? Math.max(dono.moveHastePct, tr.stealPct) : tr.stealPct;
        dono.moveHasteUntil = Math.max(dono.moveHasteUntil, this.t + (tr.stealS ?? 3));
      }
    }
  }

  // ------------------------------------------------------------------ dano e recompensas
  /** Devolve o dano EFETIVO causado: a vida que o alvo realmente perdeu (o excedente de um golpe que abate não conta; no boneco de treino, o dano inteiro). O Martelo Sagrado cura por ele. */
  private damageEnemy(by: string, eid: string, e: Enemy, baseDmg: number, refl = false, forceCrit = false): number {
    if (e.st === "dead") return 0;
    const training=BRASALUME_DUMMIES.find(d=>d.id===eid);
    if(training?.heal)return 0;
    if (this.t < e.shredUntil) baseDmg *= 1 + e.shredPct; // armadura quebrada: toda fonte de dano ganha o bônus
    // afixos de quem bate (o reflexo e o dano de inimigos não usam os afixos de quem está por perto)
    const attG = refl ? undefined : this.state.players.get(by)?.gear;
    if (attG) {
      if (attG.af.execute > 0 && e.hp < e.maxHp * 0.25) baseDmg *= 1 + attG.af.execute / 100; // Execução: inimigo com pouca vida
      if (attG.af.bossPct > 0 && enemyKind(e.kind).boss) baseDmg *= 1 + attG.af.bossPct / 100; // Caçador de Chefes
    }
    if (e.kind === "bone_king" && this.temServo(eid)) baseDmg *= fracaoPerfurada(CHEFES.protecaoRei, attG?.af.pierce ?? 0); // Perfuração (afixo): ignora parte da proteção // protegido pelos servos
    const fixo = danoFixo();
    const crit = forceCrit || (!refl && !fixo && Math.random() < this.critChance(by));
    const variance = fixo ? 1 : 1 + (Math.random() * 2 - 1) * DAMAGE_VARIANCE;
    const dmg = Math.max(1, Math.round(baseDmg * variance * (crit ? CRIT.mult + (attG?.af.critDmg ?? 0) / 100 : 1)));
    if(training) {
      e.hp=Math.max(Math.ceil(e.maxHp*TRAINING_HP_FLOOR),e.hp-dmg);
      e.trainingTotal+=dmg;e.lastHurt=this.t;
      this.broadcast(Evt.Hit,{k:"e",id:eid,dmg,crit,x:e.x,y:e.y,by});return dmg;
    }
    const shown = Math.min(dmg, e.hp);
    e.hp = Math.max(0, e.hp - dmg);
    e.contrib.set(by, (e.contrib.get(by) ?? 0) + shown); // o dano real define a elegibilidade a XP e loot
    e.lastHurt = this.t; // o dano recebido SEMPRE conta: nada de regenerar enquanto apanha
    if (!e.fightStart) { e.fightStart = this.t; e.nextPulse = this.t + (enemyKind(e.kind).boss?.pulseEveryS ?? 0); }
    const att = this.state.players.get(by);
    if (att) { this.iniciarBarreira(att); att.combatAt = this.t; this.breakShield(att); }
    if (attG && att && shown > 0 && attG.af.lifesteal > 0) this.healPlayer(by, att, Math.max(1, Math.round(shown * attG.af.lifesteal / 100))); // Roubo de Vida (proc de afixo)
    if (attG && e.hp > 0 && attG.af.burnChance > 0 && Math.random() * 100 < attG.af.burnChance) this.burnEnemy(e, by, Math.max(1, Math.round(dmg * 0.2)), 3); // Queimadura ao Acertar (proc de afixo)
    if (!e.targetId && e.st !== "evade") e.targetId = by; // quem bate chama a atenção (inimigo voltando para casa ignora)
    if (att && !(process.env.COMBATE_CLASSICO_TEST === "1" && process.env.NODE_ENV !== "production")) this.state.enemies.forEach((v: Enemy, vid) => { // os vizinhos parados vêm ajudar
      if (v !== e && v.st === "idle" && !v.targetId && !vid.startsWith("training_") && !enemyKind(v.kind).boss && dist(v.x, v.y, e.x, e.y) <= MOB_BASICO.ajudaRaio) { v.targetId = by; v.st = "chase"; }
    });
    this.broadcast(Evt.Hit, { k: "e", id: eid, dmg, crit, x: e.x, y: e.y, by, refl: refl || undefined });
    if (e.hp > 0) return shown;
    e.st = "dead";
    // RESPAWN_TEST_S (só testes): suíte de combate mata vários esqueletos seguidos e não pode esperar o tempo do jogo
    const respawnTeste = process.env.NODE_ENV !== "production" ? Number(process.env.RESPAWN_TEST_S) || 0 : 0;
    // monstro comum volta cada um no seu tempo (±35%): um grupo limpo de uma vez não renasce todo junto
    const variacao = enemyKind(e.kind).boss ? 1 : 0.65 + Math.random() * 0.7;
    e.respawnAt = this.t + (respawnTeste && !enemyKind(e.kind).boss ? respawnTeste : enemyKind(e.kind).respawnS * variacao);
    e.targetId = "";
    this.broadcast(Evt.Died, { k: "e", id: eid });
    if (e.dono) { e.contrib.clear(); return shown; } // servo invocado: sem XP nem saque (não vira fazenda de chefe)
    const K = enemyKind(e.kind);
    if (K.boss) this.limparChefe(eid, e);
    if (e.tier && eid !== "boss") { // sub-chefe sorteado: o corpo some e a vaga é sorteada de novo mais tarde
      e.respawnAt = Infinity;
      this.pending.push({ at: this.t + 4, run: () => { this.state.enemies.delete(eid); this.agendarVaga(eid); } });
    }
    const els = this.eligible(e);
    this.rewardKill(e, K.boss ? K.name : "", els);
    e.contrib.clear();
    e.fightStart = 0;
    return shown;
  }

  /** há jogador vivo (visível) a até `raio` tiles do ponto? */
  private alguemPerto(x: number, y: number, raio: number): boolean {
    for (const p of this.state.players.values() as Iterable<Player>) if (!p.dead && !p.traveling && !(p.gm && p.gmInvis) && dist(p.x, p.y, x, y) <= raio) return true;
    return false;
  }

  /**
   * Quem é ELEGÍVEL a XP e loot de um abate (nunca "todo mundo por perto"):
   *  1) quem causou pelo menos ELIGIBLE_DMG_PCT da vida máxima do alvo (vivo, a até 2x SHARE_RADIUS);
   *  2) os colegas de grupo (vivos, a até 1,5x SHARE_RADIUS do alvo) de qualquer elegível do passo 1.
   * Passante sem grupo e sem dano relevante não recebe nada. Ordem estável (por sessão) para o rodízio.
   */
  private eligible(e: Enemy, pct = ELIGIBLE_DMG_PCT): [string, Player][] {
    const min = Math.max(1, e.maxHp * pct);
    const out = new Map<string, Player>();
    const parties = new Set<string>();
    e.contrib.forEach((dmg, sid) => {
      const pl = this.state.players.get(sid);
      if (!pl || pl.dead || pl.traveling || dmg < min || dist(pl.x, pl.y, e.x, e.y) > SHARE_RADIUS * 2) return;
      out.set(sid, pl);
      if (pl.party) parties.add(pl.party);
    });
    if (parties.size) this.state.players.forEach((pl, sid) => {
      if (!out.has(sid) && pl.party && parties.has(pl.party) && !pl.dead && !pl.traveling && dist(pl.x, pl.y, e.x, e.y) <= SHARE_RADIUS * 1.5) out.set(sid, pl);
    });
    return [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }

  private lootRr = 0; // rodízio dos itens entre os elegíveis (um item por vez, em ordem)

  /**
   * XP, tostões e itens de um abate. Cada GRUPO elegível divide o XP (pool = base x partyXpMult(membros), em partes iguais) e os tostões;
   * quem está fora de grupo recebe o valor cheio. Os itens saem por rodízio entre todos os elegíveis, com dono exclusivo durante a reserva
   * (depois, qualquer um pega). No chefe, cada elegível tem a SUA rolagem do baú.
   */
  private rewardKill(e: Enemy, bossName: string, els: [string, Player][]) {
    const K = enemyKind(e.kind);
    const units = new Map<string, [string, Player][]>(); // grupo (ou a sessão, se solo) -> membros elegíveis
    for (const m of els) { const k = m[1].party || `solo:${m[0]}`; units.set(k, [...(units.get(k) ?? []), m]); }
    const premio = e.tier ? tierDe(e.tier).premio : 1;
    const baseXp = enemyXp(e.level) * (K.boss?.xpMul ?? 1) * mulXp(e.kind) * premio; // balanceamento: XP do tipo x geral (1 = padrão)
    for (const members of units.values()) {
      const n = members.length;
      const xpEach = Math.round((baseXp * partyXpMult(n)) / n);
      const ironEach = Math.max(1, Math.round(((K.boss ? bossIron(e.level) : mobIron(e.level)) * mulTostoes(e.kind) * premio) / n));
      for (const [pid, pl] of members) {
        const xpMine = Math.round(xpEach * (1 + pl.gear.af.xpPct / 100)); // Sabedoria (afixo)
        const ironMine = Math.max(1, Math.round(ironEach * (1 + pl.gear.af.goldPct / 100))); // Mão Gananciosa (afixo)
        this.addXp(pid, pl, xpMine);
        this.darXpProficiencia(pid, pl, e.level, !!K.boss);
        if (pl.gear.af.hpOnKill > 0) this.healPlayer(pid, pl, pl.gear.af.hpOnKill); // Colheita de Almas (afixo)
        if (pl.gear.af.manaOnKill > 0) pl.manaF = Math.min(pl.maxMana, pl.manaF + pl.gear.af.manaOnKill); // Essência Drenada (afixo)
        if (!this.abatesRegistrados.has(pl.charId)) {
          this.abatesRegistrados.add(pl.charId);
          void registrarEvento(this.repo.db, "primeiro_abate", { contaId: this.userIds.get(pid), personagemId: pl.charId, dados: { nivel: pl.level, zona: this.zone.id } });
        }
        this.questAbate(pid, pl, e.kind, this.zone.id); // quests: conta o abate (só para quem é elegível, como o XP)
        this.clients.getById(pid)?.send(Evt.Xp, { amount: xpMine, x: e.x, y: e.y });
        const iron = addCoins(pl.inv, "iron", ironMine);
        if (iron > 0) { pl.invDirty = true; this.sendInv(pid, pl); this.clients.getById(pid)?.send(Evt.Coins, { iron, obols: 0, x: e.x, y: e.y }); }
      }
    }
    if (K.boss) return this.openBossChest(e, bossName, els);
    const sorte = els.reduce((m, [, pl]) => Math.max(m, pl.gear.af.lootPct), 0); // Sorte do Saque (afixo): vale o melhor entre os elegíveis (e o teto é global)
    const drops = rollMobLoot(this.zone, Math.random, (els[0]?.[1].cls ?? "warrior") as CharClass, e.level, e.kind, sorte);
    if (!els.length) { this.spawnGround(drops, e.x, e.y, "", 0); return; } // ninguém elegível (ex.: dano de quem já saiu): fica livre
    const per = new Map<string, Drop[]>();
    for (const d of drops) { const [sid] = els[this.lootRr++ % els.length]; per.set(sid, [...(per.get(sid) ?? []), d]); }
    for (const [sid, ds] of per) this.spawnGround(ds, e.x, e.y, sid, this.lockSeconds(LOOT_LOCK_S), false);
  }

  /** O baú do chefe: cada elegível tem a SUA rolagem, reservada a ele; o centro da tela mostra a animação da melhor raridade. */
  private openBossChest(e: Enemy, name: string, els: [string, Player][]) {
    this.broadcast(Evt.Notice, { text: `${name} foi derrotado!` });
    let best: Rarity = "common";
    for (const [pid, pl] of els) {
      const drops = rollChestLoot(this.zone, Math.random, pl.cls as CharClass, e.tier || 3, pl.gear.af.lootPct); // Sorte do Saque (afixo): chance de item extra
      for (const d of drops) if (ITEMS[d.id] && rarityIndex(ITEMS[d.id].rarity) > rarityIndex(best)) best = ITEMS[d.id].rarity;
      this.spawnGround(drops, e.x, e.y, pid, this.lockSeconds(CHEST_LOCK_S), false);
    }
    this.broadcast(Evt.Chest, { x: e.x, y: e.y, rarity: best, boss: name });
  }

  /** Acerta os inimigos da área. Devolve quantos foram atingidos (o golpe que acerta pode curar o dono: hitHeal). */
  private hitEnemies(by: string, baseDmg: number, inArea: (e: Enemy, eid: string) => boolean, forceCrit = false, acc?: { dano: number }): number {
    let n = 0;
    this.state.enemies.forEach((e, eid) => {
      if (e.st === "dead" || !inArea(e, eid)) return;
      n++;
      const feito = this.damageEnemy(by, eid, e, baseDmg, false, forceCrit);
      if (acc) acc.dano += feito; // acumula o dano EFETIVO (o Martelo Sagrado cura por ele)
    });
    return n;
  }

  /** Queimadura (Mago): o inimigo recebe `dmg` por segundo por `s` segundos (chefes resistem como nos outros CCs). Renova a duração; não acumula: só vale o maior dano por segundo. */
  private burnEnemy(e: Enemy, by: string, dmg: number, s: number) {
    if (e.st === "dead" || s <= 0) return;
    const boss = !!enemyKind(e.kind).boss;
    const active = this.t < e.burnUntil;
    e.burnDmg = Math.max(active ? e.burnDmg : 0, dmg);
    e.burnBy = by;
    e.burnUntil = this.t + s * (boss ? BOSS_CC_RESIST : 1);
    if (!active) e.nextBurn = this.t + 1; // o primeiro tick vem 1 s depois de acender
  }

  /** Dano da queimadura: um tick por segundo enquanto houver. Conta como dano normal (XP, loot, regeneração e crítico). */
  private tickBurn(eid: string, e: Enemy) {
    if (this.t < e.burnUntil && this.t >= e.nextBurn) {
      e.nextBurn = this.t + 1;
      this.damageEnemy(e.burnBy, eid, e, e.burnDmg);
    }
    e.burning = this.t < e.burnUntil && e.st !== "dead";
  }

  /** Acúmulos de Cura Focada: cada uso no aliado soma 1 (até max), e cada acúmulo aumenta as curas do Clérigo nele. Some sozinho depois de `s` sem novo uso. */
  private healStackMult(o: Player): number {
    if (this.t >= o.healStackUntil) { o.healStacks = 0; o.healStackPct = 0; }
    return 1 + (o.healStacks * o.healStackPct) / 100;
  }

  private addHealStack(o: Player, max: number, pct: number, s: number) {
    if (this.t >= o.healStackUntil) o.healStacks = 0;
    o.healStacks = Math.min(max, o.healStacks + 1);
    o.healStackPct = pct;
    o.healStackUntil = this.t + s;
  }

  /** Cura todos os aliados vivos num círculo (cura de habilidade; `by` = quem curou, para o medidor). */
  private healAlliesNear(id: string, p: Player, x: number, y: number, r: number, amount: number) {
    if (amount <= 0) return;
    this.state.players.forEach((o, oid) => {
      if (o.dead || o.traveling || (oid !== id && ((this.duelFor(oid)?.[1].active) || this.hostile(id, p, oid, o))) || dist(o.x, o.y, x, y) > r + PLAYER_RADIUS) return;
      this.healPlayer(oid, o, amount, undefined, true, id);
    });
  }

  /** Bônus de dano de grupo (Brado de Guerra, Aura de Coragem): usa o MAIOR valor ativo, sem soma entre fontes. */
  private grantEmber(o: Player, pct: number, s: number) {
    const r = combinarMaior({ pct: o.emberPct, ate: o.emberUntil }, { pct, ate: this.t + s }, this.t);
    o.emberPct = r.pct; o.emberUntil = r.ate; o.ember = true;
  }

  /** Escudo leve de cura (Cura em Área / Luz Divina): -pct% de dano por s. Usa o maior valor ativo (não soma com o Refletor do Guerreiro). */
  private grantGuard(o: Player, pct: number, s: number) {
    const r = combinarMaior({ pct: o.buffRed, ate: o.buffUntil }, { pct: pct / 100, ate: this.t + s }, this.t); // maior proteção ativa, sem soma
    o.buffRed = r.pct;
    o.buffUntil = r.ate;
    o.guardUntil = Math.max(o.guardUntil, this.t + s); // só para a UI de buffs
  }

  /** Buffs positivos ativos deste jogador (para o próprio dono ver os ícones). Escudo da chegada e esquiva ficam de fora (já têm seus próprios avisos). */
  private buffList(p: Player): ActiveBuff[] {
    const out: ActiveBuff[] = [];
    const left = (u: number) => Math.round((u - this.t) * 10) / 10;
    if (this.t < p.hasteUntil) out.push({ id: "haste", ate: left(p.hasteUntil) });
    if (this.t < p.critUntil) out.push({ id: "mira", ate: left(p.critUntil) });
    if (this.t < p.healStackUntil && p.healStacks > 0) out.push({ id: "heal_stacks", ate: left(p.healStackUntil), stacks: p.healStacks });
    if (this.t < p.reflectUntil) out.push({ id: "reflect", ate: left(p.reflectUntil) });
    if (this.t < p.guardUntil) out.push({ id: "guard", ate: left(p.guardUntil) });
    if (this.t < p.provokeUntil) out.push({ id: "provoke", ate: left(p.provokeUntil) });
    if (this.t < p.furiaUntil) out.push({ id: "fury", ate: left(p.furiaUntil) });
    if (this.t < p.emberUntil) out.push({ id: "ember", ate: left(p.emberUntil) });
    if (this.t < p.canalUntil) out.push({ id: "canal", ate: left(p.canalUntil) });
    if (this.t < Math.max(p.speedUntil, p.moveHasteUntil)) out.push({ id: "speed", ate: left(Math.max(p.speedUntil, p.moveHasteUntil)) });
    if (this.t < p.ccImmuneUntil) out.push({ id: "anchor", ate: left(p.ccImmuneUntil) });
    return out;
  }

  /** Manda ao dono a lista de buffs quando ela muda (ou de 1 em 1 s enquanto houver algum, para o tempo não desviar). */
  private syncBuffs(id: string, p: Player) {
    const list = this.buffList(p);
    const sig = list.map((b) => `${b.id}:${b.stacks ?? ""}`).join("|");
    if (sig === p.buffSig && (list.length === 0 || this.t - p.buffSentAt < 1)) return;
    p.buffSig = sig;
    p.buffSentAt = this.t;
    this.clients.getById(id)?.send(Evt.Buffs, { list } satisfies BuffsEvent);
  }

  // ------------------------------------------------------------------ IA do esqueleto
  private nearestPlayer(e: Enemy, maxDist: number, leash: number): [string, Player] | null {
    let best: [string, Player] | null = null;
    let bestD = maxDist;
    this.state.players.forEach((p, id) => {
      if (p.dead || p.traveling || p.shield || (p.gm && p.gmInvis) || dist(p.x, p.y, e.sx, e.sy) > leash) return; // além da coleira ou invisível (Modo Deus): não vira alvo
      const d = dist(e.x, e.y, p.x, p.y);
      if (d < bestD) { bestD = d; best = [id, p]; }
    });
    return best;
  }

  /** Coleira do inimigo (tiles do ponto de origem). ENEMY_LEASH_TEST=n (só fora de produção) a fixa em n: o teste do evade precisa de uma coleira curta. */
  private leashOf(K: ReturnType<typeof enemyKind>): number {
    const o = Number(process.env.ENEMY_LEASH_TEST);
    return process.env.NODE_ENV !== "production" && Number.isFinite(o) && o > 0 ? o : K.leash;
  }

  private agendarVaga(id: string) {
    const espera = (this.zone.boss?.respawnS ?? 300) * (0.5 + Math.random());
    this.pending.push({ at: this.t + espera, run: () => this.sortearVaga(id) });
  }

  /** Uma vaga de sub-chefe: pode ficar vazia (e tentar de novo depois) ou ganhar um chefe de tier sorteado, num canto sorteado. */
  private sortearVaga(id: string) {
    const b = this.zone.boss;
    if (!b) return;
    const tier = sortearTier();
    if (!tier) return this.agendarVaga(id);
    const e = new Enemy();
    const [x, y] = tileLivrePerto(this.mapaCidade, b.x, b.y); // reserva, caso o mapa não tenha outro lugar
    e.kind = b.kind; e.level = b.level; e.tier = tier; e.nextSlam = this.t + 6;
    e.x = e.sx = x; e.y = e.sy = y;
    e.maxHp = e.hp = Math.round(enemyHp(b.level, b.kind) * tierDe(tier).vida);
    this.mudarDeLugar(e);
    this.state.enemies.set(id, e);
    if (tier >= 3 && this.t > 0) this.broadcast(Evt.Notice, { text: `${enemyKind(b.kind).name} despertou!` });
  }

  /** Sorteia um novo canto do mapa para o sub-chefe (longe da chegada, dos portais e dos outros sub-chefes). */
  private mudarDeLugar(e: Enemy) {
    const mapa = this.mapaCidade;
    if (!mapa) return;
    const evitar = [{ ...this.zone.spawn, r: TIER_LOCAL.daChegada }, ...this.zone.portals.map((p) => ({ x: p.x, y: p.y, r: TIER_LOCAL.dePortal }))];
    this.state.enemies.forEach((o: Enemy) => { if (o.tier && o !== e) evitar.push({ x: o.sx, y: o.sy, r: TIER_LOCAL.entreChefes }); });
    const local = sortearLocal(mapa.largura, mapa.altura, (x, y) => isTileBloqueado(mapa, x, y), this.zone.spawn, evitar);
    if (local) { [e.x, e.y] = local; [e.sx, e.sy] = local; }
  }

  /** Regeneração do inimigo: só sem apanhar há ENEMY_REGEN.delayS (o chefe é mais lento). Ao encher, esquece quem lutou. */
  private regenEnemy(e: Enemy, boss: boolean, dt: number) {
    if (e.hp >= e.maxHp) return;
    if (this.t - e.lastHurt < (boss ? ENEMY_REGEN.bossDelayS : ENEMY_REGEN.delayS)) return;
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (boss ? ENEMY_REGEN.bossPctS : ENEMY_REGEN.pctS) * dt);
    if (e.hp >= e.maxHp) { e.contrib.clear(); e.fightStart = 0; }
  }

  /** Chefe em luta sem nenhum alvo vivo por BOSS_RESET_GRACE_S: volta à vida cheia e esquece a luta. Devolve true quando resetou. */
  private bossResetCheck(e: Enemy, hasTarget: boolean): boolean {
    if (hasTarget) { e.noTargetSince = -1; return false; }
    if (e.noTargetSince < 0) { e.noTargetSince = this.t; return false; }
    if (this.t - e.noTargetSince < BOSS_RESET_GRACE_S) return false;
    e.hp = e.maxHp; e.contrib.clear(); e.fightStart = 0; e.noTargetSince = -1; e.nextSlam = this.t + 6; e.slam = false;
    this.state.enemies.forEach((v: Enemy, vid) => { if (v === e) this.limparChefe(vid, e); });
    if (e.st !== "idle" && e.st !== "evade") this.startEvade(e);
    return true;
  }

  /** "Evade": o inimigo desiste da luta e volta para casa SEM voltar a perseguir ninguém (nem provocação) até chegar. Dano recebido continua contando. */
  private startEvade(e: Enemy) {
    e.st = "evade";
    e.targetId = "";
    e.tauntUntil = 0;
    e.slam = false;
  }

  /** Jogadores elegíveis vivos perto do chefe (define o multiplicador de dano: solo e dupla apanham muito mais). */
  private bossGroupSize(e: Enemy): number {
    return this.eligible(e, 0.02).filter(([, p]) => dist(p.x, p.y, e.x, e.y) <= BOSS_COUNT_RADIUS).length;
  }

  /** multiplicador total do dano do chefe agora: tamanho do grupo x fúria por tempo de luta */
  private bossMult(e: Enemy): number {
    const T = tierDe(e.tier);
    return T.dano * bossDmgMult(this.bossGroupSize(e), T.grupo) * bossEnrageMult(e.fightStart ? this.t - e.fightStart : 0);
  }

  /** Pulso Sombrio do chefe: telégrafo de 1,5 s e depois dano a todos no raio (ignora esquiva): sem curandeiro e tanque não se sobrevive. */
  private temServo(chefe: string): boolean {
    let ha = false;
    this.state.enemies.forEach((v: Enemy) => { if (v.dono === chefe && v.st !== "dead") ha = true; });
    return ha;
  }

  /** fim da luta (morte ou reinício): servos e sombras somem e as fases recomeçam */
  private limparChefe(id: string, e: Enemy) {
    e.fase = 0; e.nextMecanica = 0; e.passoMecanica = 0;
    this.sombras = this.sombras.filter((s) => s.dono !== id);
    const servos: string[] = [];
    this.state.enemies.forEach((v: Enemy, vid) => { if (v.dono === id) servos.push(vid); });
    for (const vid of servos) this.state.enemies.delete(vid);
  }

  private invocar(chefe: string, e: Enemy, kind: string) {
    for (let i = 0; i < CHEFES.invocados; i++) {
      const a = (i / CHEFES.invocados) * Math.PI * 2;
      const [x, y] = tileLivrePerto(this.mapaCidade, e.x + Math.cos(a) * 3, e.y + Math.sin(a) * 3);
      const s = new Enemy();
      s.kind = kind; s.x = s.sx = x; s.y = s.sy = y; s.level = Math.max(1, e.level - 1);
      s.maxHp = s.hp = enemyHp(s.level, s.kind);
      s.dono = chefe; s.targetId = e.targetId; s.st = "chase";
      this.state.enemies.set(`inv_${++this.invocados}`, s);
    }
  }

  private alvosDoChefe(e: Enemy): [string, Player][] {
    const out: [string, Player][] = [];
    this.state.players.forEach((p, pid) => { if (!p.dead && !p.traveling && !p.shield && !(p.gm && p.gmInvis) && dist(p.x, p.y, e.x, e.y) <= 14) out.push([pid, p]); });
    return out;
  }

  private mecanicaDoChefe(id: string, e: Enemy) {
    const fase = CHEFES.fases.filter((f) => e.hp <= e.maxHp * f).length;
    const mudou = fase > e.fase;
    if (mudou) e.fase = fase;
    const alvos = this.alvosDoChefe(e);
    if (!alvos.length) return;
    const nome = enemyKind(e.kind).name;
    const sorteado = () => alvos[Math.floor(Math.random() * alvos.length)];

    if (e.kind === "bone_king" && mudou) {
      this.invocar(id, e, "skeleton");
      this.broadcast(Evt.Notice, { text: `${nome} ergue seus servos. Derrube-os: eles protegem o rei!` });
    }
    if (e.kind === "frost_alpha") {
      if (mudou) { this.invocar(id, e, "wolf"); e.furiaUntil = this.t + UIVO.duracaoS; this.broadcast(Evt.Notice, { text: `${nome} chama a matilha!` }); }
      if (!e.nextMecanica) e.nextMecanica = this.t + 6;
      if (this.t >= e.nextMecanica && e.st === "chase") {
        e.nextMecanica = this.t + CHEFES.cacadaEveryS;
        const [pid, p] = sorteado();
        this.broadcast(Evt.Notice, { text: `${nome} marcou ${p.name}!` });
        e.st = "recover"; e.recoverEnd = this.t + 3.6; // parado entre os saltos
        for (let i = 0; i < 3; i++) this.pending.push({ at: this.t + i * 1.1, run: () => {
          const alvo = this.state.players.get(pid);
          if (e.st === "dead" || e.st === "evade" || !alvo || alvo.dead) return;
          const x = alvo.x, y = alvo.y;
          this.broadcast(Evt.Telegraph, { id: `${id}-salto`, x, y, r: 1.4, ms: 800 });
          this.pending.push({ at: this.t + 0.8, run: () => {
            if (e.st === "dead" || e.st === "evade") return;
            [e.x, e.y] = tileLivrePerto(this.mapaCidade, x, y);
            this.state.players.forEach((v, vid) => { if (!v.dead && this.t >= v.invulnUntil && dist(v.x, v.y, x, y) <= 1.4 + PLAYER_RADIUS) this.damagePlayer(vid, v, enemyDmg(e.level, e.kind) * 1.3 * this.bossMult(e)); });
          } });
        } });
      }
    }
    if (e.kind === "crypt_lord") {
      if (mudou) for (const [, p] of alvos) this.criarSombra(id, e, p.x, p.y);
      if (!e.nextMecanica) e.nextMecanica = this.t + 5;
      if (this.t < e.nextMecanica) return;
      e.nextMecanica = this.t + CHEFES.soberanoEveryS;
      const [, p] = sorteado();
      if (e.passoMecanica++ % 2 === 0) { this.criarSombra(id, e, p.x, p.y); return; }
      const D = CHEFES.dividido, x = p.x, y = p.y;
      this.broadcast(Evt.Notice, { text: `${nome}: Sentença do Eclipse! Juntem-se no círculo para dividir o golpe.` });
      this.broadcast(Evt.Telegraph, { id: `${id}-sentenca`, x, y, r: D.raio, ms: D.windupS * 1000, forma: "dividido" });
      this.pending.push({ at: this.t + D.windupS, run: () => {
        if (e.st === "dead" || e.st === "evade") return;
        const dentro = this.alvosDoChefe(e).filter(([, v]) => this.t >= v.invulnUntil && dist(v.x, v.y, x, y) <= D.raio + PLAYER_RADIUS);
        for (const [vid, v] of dentro) this.damagePlayer(vid, v, (enemyDmg(e.level, e.kind) * D.mul * this.bossMult(e)) / dentro.length);
      } });
    }
  }

  private criarSombra(id: string, e: Enemy, x: number, y: number) {
    const S = CHEFES.sombra;
    this.sombras.push({ x, y, r: S.raio, until: this.t + S.duracaoS, next: this.t + S.tiqueS, dono: id, dano: enemyDmg(e.level, e.kind) * S.mul });
    this.broadcast(Evt.Telegraph, { id: `${id}-sombra`, x, y, r: S.raio, ms: S.duracaoS * 1000, forma: "sombra" });
  }

  /** zonas de sombra no chão: ferem a cada tique quem ficar em cima */
  private tickSombras() {
    if (!this.sombras.length) return;
    this.sombras = this.sombras.filter((s) => this.t < s.until);
    for (const s of this.sombras) {
      if (this.t < s.next) continue;
      s.next = this.t + CHEFES.sombra.tiqueS;
      this.state.players.forEach((p, pid) => { if (!p.dead && this.t >= p.invulnUntil && dist(p.x, p.y, s.x, s.y) <= s.r) this.damagePlayer(pid, p, s.dano); });
    }
  }

  private bossPulse(id: string, e: Enemy, B: NonNullable<ReturnType<typeof enemyKind>["boss"]>) {
    e.nextPulse = this.t + B.pulseEveryS;
    this.broadcast(Evt.Telegraph, { id: `${id}-pulso`, x: e.x, y: e.y, r: B.pulseRadius, ms: 1500 });
    this.pending.push({ at: this.t + 1.5, run: () => {
      if (e.st === "dead" || e.st === "evade") return;
      const mult = this.bossMult(e);
      this.state.players.forEach((p, pid) => {
        if (p.dead || p.traveling || dist(p.x, p.y, e.x, e.y) > B.pulseRadius) return;
        this.damagePlayer(pid, p, p.maxHp * B.pulsePct * mult);
      });
    } });
  }

  private updateEnemy(_id: string, e: Enemy, dt: number) {
    if(_id.startsWith("training_")) {
      this.tickBurn(_id,e);
      e.st="idle";e.stunUntil=e.rootUntil=e.slowUntil=0;e.x=e.sx;e.y=e.sy;
      if(this.t-e.lastHurt>=TRAINING_RESET_S) {
        const heal=BRASALUME_DUMMIES.find(d=>d.id===_id)?.heal;
        e.hp=heal?Math.ceil(e.maxHp*TRAINING_HP_FLOOR):e.maxHp;
        e.trainingTotal=0;e.burnUntil=0;e.burning=false;
      }
      return;
    }
    if (e.st === "dead") {
      if (e.dono) { this.state.enemies.delete(_id); return; } // servo invocado não renasce
      e.burning = false; // morto: a queimadura apaga (ela não renova depois da morte)
      e.burnUntil = 0;
      if (this.t >= e.respawnAt) {
        // não brota em cima de ninguém: com jogador perto do ponto, espera ele sair
        if (!enemyKind(e.kind).boss && this.alguemPerto(e.sx, e.sy, RESPAWN_FOLGA)) { e.respawnAt = this.t + 3 + Math.random() * 3; return; }
        e.hp = e.maxHp;
        e.x = e.sx;
        e.y = e.sy;
        e.st = "idle";
        e.contrib.clear();
        e.fightStart = 0;
        e.lastHurt = -1e9;
        const KB = enemyKind(e.kind);
        if (KB.boss) { e.nextSlam = this.t + KB.boss.slamEveryS; this.broadcast(Evt.Notice, { text: `${KB.name} despertou!` }); }
      }
      return;
    }

    e.stunned = this.t < e.stunUntil;
    e.rooted = this.t < e.rootUntil;
    e.shredded = this.t < e.shredUntil;
    e.slowed = this.t < e.slowUntil;
    this.tickBurn(_id, e); // queimadura corre mesmo atordoado
    if (e.hp <= 0) return; // a queimadura pode ter matado o inimigo neste tick (morte zera a vida)
    if (e.stunned) return; // atordoado: congelado (depois segue o estado em que estava)

    if (this.t < e.pullUntil) { // puxado para o centro: não age até terminar (depois fica atordoado em "recover")
      const d = dist(e.x, e.y, e.pullX, e.pullY);
      if (d > 0.5) this.moveToward(e, e.pullX, e.pullY, Math.max(d, 0.5) / Math.max(0.05, e.pullUntil - this.t), dt);
      return;
    }

    const K = enemyKind(e.kind);

    if (e.st === "evade") { // voltando para casa: sem alvo, sem provocação; só regenera se ninguém o feriu há alguns segundos
      if (K.boss && e.fightStart && this.bossResetCheck(e, !!this.nearestPlayer(e, K.aggro, this.leashOf(K)))) return; // evadindo e ninguém por perto: reseta
      this.moveToward(e, e.sx, e.sy, K.speed * 1.4, dt);
      this.regenEnemy(e, !!K.boss, dt);
      if (dist(e.x, e.y, e.sx, e.sy) < 0.2) { e.x = e.sx; e.y = e.sy; e.st = "idle"; }
      return;
    }

    // alvo: provocação ativa > quem já está em combate > mais próximo no raio de aggro (e dentro da coleira: quem está além dela não "puxa" o inimigo)
    let target: [string, Player] | null = null;
    const taunter = this.t < e.tauntUntil ? this.state.players.get(e.tauntId) : undefined;
    if (taunter && !taunter.dead && !taunter.traveling && !taunter.shield && !(taunter.gm && taunter.gmInvis)) target = [e.tauntId, taunter];
    else {
      const current = e.targetId ? this.state.players.get(e.targetId) : undefined;
      // Modo Deus invisível: monstro nenhum mantém, mira ou persegue o GM (a escolha de alvo ignora ele)
      if (current && !current.dead && !current.traveling && !current.shield && !(current.gm && current.gmInvis) && dist(e.x, e.y, current.x, current.y) <= K.aggro * 1.5) target = [e.targetId, current];
      else target = this.nearestPlayer(e, K.aggro, this.leashOf(K));
    }
    e.targetId = target ? target[0] : "";
    if (K.boss && e.fightStart && this.bossResetCheck(e, !!target)) return;

    const away = dist(e.x, e.y, e.sx, e.sy) > this.leashOf(K);
    // histerese: passou da coleira OU perdeu o alvo no meio da luta -> evade (volta inteiro para casa antes de agir de novo)
    if ((away || (!target && (e.st === "chase" || e.st === "recover"))) && e.st !== "windup") return this.startEvade(e);

    if (K.boss && tierDe(e.tier).mecanicas && e.fightStart && this.t >= e.nextPulse && e.st !== "idle") this.bossPulse(_id, e, K.boss);
    if (K.boss && tierDe(e.tier).mecanicas && e.fightStart && e.st !== "idle" && !(process.env.COMBATE_CLASSICO_TEST === "1" && process.env.NODE_ENV !== "production")) this.mecanicaDoChefe(_id, e);

    switch (e.st) {
      case "idle":
        if (target) e.st = "chase";
        else if (dist(e.x, e.y, e.sx, e.sy) > 0.5) this.startEvade(e);
        else this.regenEnemy(e, !!K.boss, dt);
        break;

      case "chase": {
        const p = target![1];
        const d = dist(e.x, e.y, p.x, p.y);
        const enraged = !!K.boss && e.hp < e.maxHp * K.boss.enrageAt;
        const furia = this.t < e.furiaUntil;
        if (d > K.engage * 0.85) this.moveToward(e, p.x, p.y, K.speed * (enraged ? K.boss!.enrageSpeed : 1) * (furia ? UIVO.velocidade : 1), dt);
        if (K.boss && this.t >= e.nextSlam && d <= K.boss.slamRadius + 1.5) { // pancada em área: telégrafo grande em volta do chefe
          e.slam = true;
          e.strikeX = e.x;
          e.strikeY = e.y;
          e.windupEnd = this.t + K.boss.slamWindupS;
          e.nextSlam = this.t + K.boss.slamEveryS * (enraged ? 0.6 : 1);
          e.st = "windup";
          this.broadcast(Evt.Telegraph, { id: _id, x: e.x, y: e.y, r: K.boss.slamRadius, ms: K.boss.slamWindupS * 1000 });
          break;
        }
        // COMBATE_CLASSICO_TEST (só fora de produção): sem básico nem golpes novos, para suítes que testam as habilidades de classe
        const classico = process.env.COMBATE_CLASSICO_TEST === "1" && process.env.NODE_ENV !== "production";
        // básico: quem está ao alcance apanha, sem área no chão e sem esquiva
        if (!classico && d <= K.engage && this.t >= e.nextBasic) {
          e.nextBasic = this.t + MOB_BASICO.everyS * (furia ? UIVO.intervalo : 1);
          this.broadcast(Evt.Basico, { id: _id, x: e.x, y: e.y, tx: p.x, ty: p.y });
          e.face = Math.atan2(p.y - e.y, p.x - e.x);
          if (this.t >= p.invulnUntil || this.t < p.dodgeUntil) // só a esquiva é ignorada; o respiro de chegar/levantar continua valendo
            this.damagePlayer(target![0], p, enemyDmg(e.level, e.kind) * MOB_BASICO.mul * (K.boss ? this.bossMult(e) : 1) * bonusPorNivel(e.level, p.level), undefined, false, { id: _id, e });
        }
        // golpes próprios do tipo (cone, investida, bote...): o chefe segue com os dele
        if (!classico && this.t >= e.nextEspecial && this.t >= e.rootUntil) {
          const escolha = escolherGolpe(e.kind, d, e.golpeIdx);
          if (escolha) { this.prepararGolpe(_id, e, escolha.golpe, p); e.golpeIdx = escolha.prox; break; }
        }
        if (classico && d <= K.engage) {
          e.nextEspecial = this.t + MOB_BASICO.especialEveryS;
          e.slam = false;
          // telégrafo: a área é travada agora; quem sair dela antes do golpe não leva dano
          const dir = Math.atan2(p.y - e.y, p.x - e.x);
          e.face = dir;
          e.strikeX = e.x + Math.cos(dir) * K.strikeOffset;
          e.strikeY = e.y + Math.sin(dir) * K.strikeOffset;
          e.windupEnd = this.t + K.windupS;
          e.st = "windup";
          this.broadcast(Evt.Telegraph, { id: _id, x: e.strikeX, y: e.strikeY, r: K.strikeRadius, ms: K.windupS * 1000 });
        }
        break;
      }

      case "windup":
        if (this.t >= e.windupEnd && e.golpe) {
          this.aplicarGolpe(_id, e, e.golpe);
          e.golpe = null;
          e.recoverEnd = this.t + K.recoverS;
          e.st = "recover";
          break;
        }
        if (this.t >= e.windupEnd) {
          const mult = K.boss ? this.bossMult(e) : 1;
          this.state.players.forEach((p, pid) => {
            if (p.dead || this.t < p.invulnUntil) return; // esquiva (i-frames)
            const rad = e.slam && K.boss ? K.boss.slamRadius : K.strikeRadius;
            if (dist(p.x, p.y, e.strikeX, e.strikeY) <= rad + PLAYER_RADIUS) this.damagePlayer(pid, p, enemyDmg(e.level, e.kind) * (e.slam && K.boss ? K.boss.slamMul : 1) * mult, undefined, false, { id: _id, e });
          });
          e.slam = false;
          e.recoverEnd = this.t + K.recoverS;
          e.st = "recover";
        }
        break;

      case "recover":
        if (this.t >= e.recoverEnd) e.st = "chase";
        break;
    }
  }

  private prepararGolpe(id: string, e: Enemy, g: Golpe, p: Player) {
    const dir = Math.atan2(p.y - e.y, p.x - e.x);
    e.face = dir;
    e.golpe = g;
    e.slam = false;
    const noAlvo = g.forma === "circulo";
    e.strikeX = noAlvo ? p.x : e.x;
    e.strikeY = noAlvo ? p.y : e.y;
    e.windupEnd = this.t + g.windupS;
    e.nextEspecial = this.t + MOB_BASICO.especialEveryS;
    e.st = "windup";
    this.broadcast(Evt.Telegraph, { id, x: e.strikeX, y: e.strikeY, r: g.alcance, ms: g.windupS * 1000, forma: g.forma === "circulo" ? undefined : g.forma, dir, ang: g.ang, largura: g.largura, golpe: g.id });
  }

  private aplicarGolpe(id: string, e: Enemy, g: Golpe) {
    if (g.forma === "uivo") { // acelera a matilha em volta
      this.state.enemies.forEach((v: Enemy) => { if (v.kind === e.kind && v.st !== "dead" && dist(v.x, v.y, e.x, e.y) <= g.alcance) v.furiaUntil = this.t + UIVO.duracaoS; });
      return;
    }
    const dir = e.face;
    let causou = 0;
    this.state.players.forEach((p, pid) => {
      if (p.dead || this.t < p.invulnUntil || !golpeAcerta(g, e.strikeX, e.strikeY, dir, p.x, p.y, PLAYER_RADIUS)) return;
      const antes = p.hp;
      this.damagePlayer(pid, p, (enemyKind(e.kind).boss ? this.bossMult(e) : 1) * enemyDmg(e.level, e.kind) * g.mul * bonusPorNivel(e.level, p.level), undefined, false, { id, e });
      causou += Math.max(0, antes - p.hp);
    });
    if (g.drena && causou > 0 && e.hp > 0) e.hp = Math.min(e.maxHp, e.hp + Math.round(causou * g.drena));
    if (g.avanca) { // salta ou investe até o fim, parando antes de parede
      const destino = g.forma === "linha" ? { x: e.x + Math.cos(dir) * g.alcance, y: e.y + Math.sin(dir) * g.alcance } : { x: e.strikeX, y: e.strikeY };
      const total = dist(e.x, e.y, destino.x, destino.y);
      for (let andado = 0; andado < total; andado += 0.25) {
        const x = e.x + ((destino.x - e.x) / (total - andado)) * 0.25, y = e.y + ((destino.y - e.y) / (total - andado)) * 0.25;
        if (this.mapaCidade && !passoLivre(this.mapaCidade, e.x, e.y, x, y)) break;
        e.x = x; e.y = y;
      }
    }
  }

  private moveToward(e: Enemy, x: number, y: number, speed: number, dt: number) {
    if (this.t < e.rootUntil) return; // enraizado
    const dx = x - e.x, dy = y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.01) return;
    const step = Math.min(d, speed * (this.t < e.slowUntil ? 1 - e.slowPct : 1) * dt);
    let nx = e.x + (dx / d) * step, ny = e.y + (dy / d) * step;
    const m = this.mapaCidade; // mapas .tmj: inimigo não atravessa árvore, água nem parede (desliza pelo eixo livre; sem eixo livre, para)
    if (m && !passoLivre(m, e.x, e.y, nx, ny)) {
      if (passoLivre(m, e.x, e.y, nx, e.y)) ny = e.y;
      else if (passoLivre(m, e.x, e.y, e.x, ny)) nx = e.x;
      else { e.face = Math.atan2(dy, dx); return; }
    }
    e.x = nx;
    e.y = ny;
    e.face = Math.atan2(dy, dx);
  }

  /** Barreira Inicial (afixo): ao ENTRAR em combate (parado há PLAYER_REGEN_DELAY_S) nasce o escudo; recarrega só depois da pausa. Chamar ANTES de atualizar combatAt. */
  private iniciarBarreira(p: Player) {
    const v = barreiraAoEntrarEmCombate(p.gear.af.barrier, this.t, p.combatAt, p.barrierReadyAt, PLAYER_REGEN_DELAY_S);
    if (v <= 0 || p.dead) return;
    p.barrierHp = v; p.barrierUntil = this.t + BARREIRA_DURACAO_S; p.barrierReadyAt = this.t + BARREIRA_RECARGA_S;
  }

  private damagePlayer(id: string, p: Player, baseDmg: number, by?: string, crit = false, src?: { id: string; e: Enemy }, refletidoDe?: string) {
    if (this.zone.safe && (!by||!this.dueling(by,id))) return; // cidade segura: NINGUÉM leva dano, venha de onde vier (área, armadilha, projétil)
    if (p.dead) return; // morto não apanha de novo (a morte, e a queda da mochila, acontecem uma vez só)
    if (p.shield) return; // bolha de chegada: imune a inimigos, chefes e PvP (também durante o load)
    if (p.gmInvuln || (p.gm && p.gmInvis)) return; // Modo Deus: invulnerável, e invisível não é alvo de nada
    if (p.gear.af.dodge > 0 && Math.random() * 100 < p.gear.af.dodge) return; // Passo Fantasma (afixo): esquivou o golpe
    this.iniciarBarreira(p);
    p.combatAt = this.t; // em combate: a regeneração de vida recomeça só depois de um tempo
    p.regenAcc = 0;
    if (by) { const a = this.state.players.get(by); if (a) { this.iniciarBarreira(a); a.combatAt = this.t; } }
    p.hurtAt = this.t;
    this.interruptPvp(id, p, "damage"); // qualquer dano (inimigo, projétil, habilidade, área) cancela a canalização do PvP
    this.cancelarRetorno(id, p, "damage");
    const reduction = Math.min(0.8, (this.t < p.buffUntil ? p.buffRed : 0) + p.gear.dr / 100);
    if (src && this.t < p.reflectUntil && p.reflectPct > 0) this.damageEnemy(id, src.id, src.e, Math.max(1, baseDmg * p.reflectPct), true); // Escudo Refletor: parte do golpe volta ao atacante
    if (src && p.gear.af.reflect > 0) this.damageEnemy(id, src.id, src.e, Math.max(1, baseDmg * p.gear.af.reflect / 100), true); // afixo Espinhos: devolve parte do golpe
    // Escudo Refletor no PvP: parte do golpe volta ao jogador que atacou (sem "by" na chamada: o reflexo não reflete de novo)
    const attacker = by ? this.state.players.get(by) : undefined;
    if (by && attacker && by !== id && this.t < p.reflectUntil && p.reflectPct > 0 && !attacker.dead) this.damagePlayer(by, attacker, Math.max(1, baseDmg * p.reflectPct), undefined, false, undefined, id);
    if (by && attacker && by !== id && p.gear.af.reflect > 0 && !attacker.dead) this.damagePlayer(by, attacker, Math.max(1, baseDmg * p.gear.af.reflect / 100), undefined, false, undefined, id); // Espinhos no PvP
    if (this.t < p.shredUntil) baseDmg *= 1 + p.shredPct; // armadura quebrada (PvP): toda fonte de dano ganha o bônus (como nos monstros)
    const passa = fracaoPerfurada((1 - reduction) / defenseMult(p.level), by && by !== id ? attacker?.gear.af.pierce ?? 0 : 0); // Perfuração (afixo): só no PvP, ignora parte da redução do alvo
    let dmg = Math.max(1, Math.round(baseDmg * passa)); // defesa por nível: quem está mais alto leva menos de cada golpe
    if (this.t < p.barrierUntil && p.barrierHp > 0) { // Barreira Inicial (afixo): absorve antes de tudo
      const abs = Math.min(p.barrierHp, dmg);
      p.barrierHp -= abs; dmg -= abs;
      if (p.barrierHp <= 0) p.barrierUntil = 0;
      if (dmg <= 0) return;
    }
    if (this.t < p.absorbUntil && p.absorb > 0) { // Escudo de Gelo: absorve o golpe (e lentifica o inimigo que bateu)
      const abs = Math.min(p.absorb, dmg);
      p.absorb -= abs; dmg -= abs;
      if (p.absorbSlowPct > 0 && src) this.slowEnemy(src.e, p.absorbSlowPct, 3);
      if (p.absorb <= 0) p.absorbUntil = 0;
      if (dmg <= 0) return;
    }
    p.hp = Math.max(0, p.hp - dmg);
    this.broadcast(Evt.Hit, { k: "p", id, dmg, crit, x: p.x, y: p.y, by });
    if(p.hp<=0&&this.duelFor(id)?.[1].active) {
      p.hp=1;const duel=this.duelFor(id)!;
      this.endDuel(duel[0],`${this.state.players.get(by!)?.name??"Adversário"} venceu o duelo!`,by);return;
    }
    if (p.hp <= 0) {
      p.dead = true;
      p.stunUntil = p.rootUntil = p.pullUntil = 0; // morto: os controles acabam
      p.barrierHp = p.barrierUntil = 0;
      p.deadUntil = this.t + (this.corpos.has(id) ? CORPO_MORTO_S : RESPAWN_S);
      p.queda = 0;
      p.quedaPve = !this.zone.safe && !this.zone.pvp && !this.corpos.has(id) && !(by && by !== id && this.state.players.has(by)) && !(refletidoDe && this.state.players.has(refletidoDe));
      p.rise = p.quedaPve ? 0 : -1;
      if (p.quedaPve) this.aoCair(id, p);
      p.tx = p.x;
      p.ty = p.y;
      this.broadcast(Evt.Died, { k: "p", id });
      if (this.perdeMochila(id, p, by ?? refletidoDe)) this.derrubarMochila(id, p);
    }
  }
}
