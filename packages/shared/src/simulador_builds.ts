import { CLASS_DEFS, CRIT, DAMAGE_VARIANCE, BOSS_CC_RESIST, bossDmgMult, bossEnrageMult, defenseMult, dmgMult, enemyDmg, enemyHp, enemyKind, maxHpFor, type ActionDef, type CharClass, type SkillKey } from "./index";
import { effectiveAction, gearBonuses, idPecaSet, ITEMS, type EquipSlot, type GearBonuses, type SetKey } from "./items";
import { slotAction, SLOT_IDS, opcoesDoSet, type EscolhasPeca, type SlotId, type SlotPeca } from "./slots";
import { modificadoresDaEscolha, type EscolhasVariacao } from "./variacoes";
import { aplicarResistenciaCc, combinarMaior, multCuraPropria, historicoCcVazio, lentidaoEfetiva, quebraEfetiva, raizEmJogador, LENTIDAO_TETO_PCT, QUEBRA_TETO_PCT, type EfeitoTemp, type HistoricoCc, type TipoCc } from "./efeitos";
import { hitsFor } from "./balance";
import { DUPLO_COPIA_PVP } from "./skills-mago";
import { CANAL_TICK_S } from "./skills-peca";

/**
 * SIMULADOR DE BUILDS V2 (balanceamento). Puro e DETERMINÍSTICO (PRNG com semente). Não inventa loadout paralelo: cada build é resolvida
 * pelo modelo real de slots (`slotAction` com arma equipada, escolhas OPCOES_PECA de D/R/F, Q alternativo e variações → `modificadoresDaEscolha`),
 * com o equipamento passando por `gearBonuses` (kit da arma, conjunto, mão secundária) e `effectiveAction`. As regras de controle são as reais
 * de efeitos.ts (resistência progressiva por alvo em PvP, raiz máxima, tetos de lentidão/quebra, maior valor sem soma, BOSS_CC_RESIST).
 *
 * Abstração (tudo documentado em docs/SIMULACAO_BUILDS_V2.md): sem posição; o "acerto" é uma probabilidade por tipo de habilidade e alvo;
 * lutadores seguem uma IA gananciosa por prioridade de slot; mobilidade pura (blink, corrida, rastro) não é medida.
 */
export const SIM_NIVEL = 30;
export const SIM_RARIDADE = "epic";
export const SIM_SET = "s1"; // padrão das builds neutras; as recomendadas declaram o conjunto situacional
export const DT = 0.1;
export const GCD_S = 0.6; // intervalo humano entre habilidades (o básico tem recarga própria)
export const PVE_ARMADURA = 0.2; // mesma premissa de loadout_sim
const AREA_ALIADOS = 3; // aliados dentro do raio de curas e auras (incluindo o próprio)

export type Cenario = "pve_solo" | "chefe" | "pvp_1x1" | "pvp_5x5";
export const CENARIOS: readonly Cenario[] = ["pve_solo", "chefe", "pvp_1x1", "pvp_5x5"];
export const CLASSES: readonly CharClass[] = ["warrior", "archer", "cleric", "mage"];

// ------------------------------------------------------------------------------------------------ PRNG
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------------------------------------------ builds
export interface BuildSim {
  id: string;
  cls: CharClass;
  nome: string;
  arma: string; // tipo de arma (WEAPON_TYPES)
  offhand?: string; // família da mão secundária (OFFHANDS)
  set?: SetKey; // conjunto das três peças; ausente mantém o conjunto de comparação padrão
  d: SkillKey; r: SkillKey; f: SkillKey; // a skill escolhida em cada peça (resolvida para o índice de OPCOES_PECA)
  qMode?: 0 | 1;
  variacoes?: EscolhasVariacao;
}

export interface Ficha {
  build: BuildSim;
  g: GearBonuses;
  slots: Record<SlotId, { key: SkillKey; def: ActionDef } | null>;
  hpMax: number; resMax: number; regen: number; poder: number; cura: number; critBase: number;
}

const idx = (cls: CharClass, slot: SlotPeca, k: SkillKey, set: SetKey): number => {
  const i = opcoesDoSet(cls, slot, set).findIndex((o) => o.skill === k);
  if (i < 0) throw new Error(`skill ${k} não é opção de ${cls}/${slot}`);
  return i;
};


/** Resolve a build com o modelo real de slots. Lança se algum slot ficar vazio (bug de dados). */
export function resolverBuild(b: BuildSim, nivel = SIM_NIVEL): Ficha {
  const key = b.set ?? SIM_SET;
  const e = (peca: "armor" | "helmet" | "boots") => idPecaSet(b.cls, key, peca, SIM_RARIDADE);
  const equip: Record<EquipSlot, string | null> = { weapon: `${b.arma}_${SIM_RARIDADE}`, offhand: b.offhand ? `${b.offhand}_${SIM_RARIDADE}` : null, helmet: e("helmet"), armor: e("armor"), boots: e("boots"), cape: null };
  for (const id of Object.values(equip)) if (id && !ITEMS[id]) throw new Error(`item inexistente: ${id}`);
  const g = gearBonuses(equip, b.cls);
  const esc: EscolhasPeca = { d: idx(b.cls, "d", b.d, key), r: idx(b.cls, "r", b.r, key), f: idx(b.cls, "f", b.f, key) };
  const mods = modificadoresDaEscolha(b.variacoes ?? {});
  const slots = {} as Ficha["slots"];
  for (const s of SLOT_IDS) {
    const sa = slotAction(b.cls, s, equip, esc, b.qMode ?? 0, mods);
    if (!sa) throw new Error(`slot ${s} vazio na build ${b.id}`);
    slots[s] = { key: sa.key, def: effectiveAction(sa.def, sa.key, g.kit, g.cdr) };
  }
  const c = CLASS_DEFS[b.cls];
  return { build: b, g, slots, hpMax: maxHpFor(b.cls, nivel, g.hp), resMax: c.resource.max + c.resource.perLevel * (nivel - 1) + g.mana, regen: c.resource.regen + g.regen, poder: dmgMult(nivel, g.dmgPct), cura: dmgMult(nivel, g.dmgPct) * (1 + g.af.healPct / 100), critBase: CRIT.chance + (g.crit + (g.kit.crit ?? 0)) / 100 };
}

// ------------------------------------------------------------------------------------------------ probabilidades de acerto (premissas)
const ACERTO_PVE: Record<string, number> = { melee: 0.95, ring: 1, dashHit: 0.9, projectile: 0.85, blast: 0.85, rain: 0.8, trap: 0.75, chain: 0.95, pull: 0.9, nova: 1 };
const ACERTO_PVP: Record<string, number> = { melee: 0.7, ring: 0.8, dashHit: 0.65, projectile: 0.6, blast: 0.5, rain: 0.45, trap: 0.4, chain: 0.85, pull: 0.55, nova: 0.8 };
/** Premissas ajustáveis para a análise de sensibilidade (valor padrão = 1). */
export const PREMISSAS = { acertoPvp: 1, deslocSemente: 0 };
/** Exposição a golpes de monstros por classe (quem kita leva menos). */
const EXPOSICAO: Record<CharClass, number> = { warrior: 0.9, cleric: 0.75, archer: 0.45, mage: 0.5 };

// ------------------------------------------------------------------------------------------------ agentes
export interface Est { dano: number; curaEf: number; curaBruta: number; ccEf: number; ccNominal: number; ccSofrido: number; ccLento: number; casts: number; castsAcerto: number; custo: number; semRecursoT: number; vivoT: number; mortes: number; recebido: number; ps: Record<string, { dano: number; cura: number; cc: number; casts: number }>; tmorte: number | null; basicoCasts: number; basicoAcerto: number }
const estVazia = (): Est => ({ dano: 0, curaEf: 0, curaBruta: 0, ccEf: 0, ccNominal: 0, ccSofrido: 0, ccLento: 0, casts: 0, castsAcerto: 0, custo: 0, semRecursoT: 0, vivoT: 0, mortes: 0, recebido: 0, ps: {}, tmorte: null, basicoCasts: 0, basicoAcerto: 0 });

interface Dot { slot: string; por: Ag; perTick: number; ate: number; prox: number }
interface MobDef { kind: string; boss: boolean; hp: number; dano: number; ciclo: number; windup: number }
export interface Ag {
  id: number; time: number; nome: string; ficha: Ficha | null; mob: MobDef | null; dummy: boolean; pvp: boolean;
  hp: number; maxHp: number; res: number; resMax: number; regen: number; dr: number; expo: number; vivo: boolean;
  pronto: Record<string, number>; gcd: number;
  stunAte: number; rootAte: number; slowAte: number; slowPct: number; shredPct: number; shredAte: number;
  redAte: number; redPct: number; guard: EfeitoTemp; ember: EfeitoTemp; absorb: number; absorbAte: number; invulnAte: number; imuneAte: number;
  danoBuf: EfeitoTemp; criBuf: EfeitoTemp; hasteAtk: EfeitoTemp; cdrBuf: EfeitoTemp; regenBuf: EfeitoTemp; dobroAte: number;
  canalAte: number; canalProx: number; canalTick: number; stacks: number; stacksAte: number;
  hist: HistoricoCc; dots: Dot[]; mobProx: number; mobGolpe: number; slamProx: number; est: Est; usouCcEm: number; cur: string;
}
const nada = (): EfeitoTemp => ({ pct: 0, ate: 0 });

function novoAg(p: Partial<Ag> & { id: number; time: number; nome: string }): Ag {
  return { ficha: null, mob: null, dummy: false, pvp: true, hp: 1, maxHp: 1, res: 0, resMax: 0, regen: 0, dr: 0, expo: 1, vivo: true, pronto: {}, gcd: 0,
    stunAte: 0, rootAte: 0, slowAte: 0, slowPct: 0, shredPct: 0, shredAte: 0, redAte: 0, redPct: 0, guard: nada(), ember: nada(), absorb: 0, absorbAte: 0, invulnAte: 0, imuneAte: 0,
    danoBuf: nada(), criBuf: nada(), hasteAtk: nada(), cdrBuf: nada(), regenBuf: nada(), dobroAte: 0, canalAte: 0, canalProx: 0, canalTick: 0, stacks: 0, stacksAte: 0,
    hist: historicoCcVazio(), dots: [], mobProx: 0, mobGolpe: -1, slamProx: 0, est: estVazia(), usouCcEm: -99, cur: "attack", ...p };
}
function agDeFicha(id: number, time: number, f: Ficha, pvp: boolean): Ag {
  return novoAg({ id, time, nome: f.build.nome, ficha: f, pvp, hp: f.hpMax, maxHp: f.hpMax, res: f.resMax, resMax: f.resMax, regen: f.regen, dr: Math.min(0.8, f.g.dr / 100), expo: EXPOSICAO[f.build.cls] });
}
function agDeMob(id: number, time: number, kind: string, nivel: number, passivo: boolean, pvpAlvo = false): Ag {
  const K = enemyKind(kind), boss = !!K.boss, hp = enemyHp(nivel, kind);
  return novoAg({ id, time, nome: K.name, mob: { kind, boss, hp, dano: passivo ? 0 : enemyDmg(nivel, kind), ciclo: K.windupS + K.recoverS, windup: K.windupS }, pvp: pvpAlvo, hp, maxHp: hp, slamProx: 5 });
}

// ------------------------------------------------------------------------------------------------ mundo
export interface Mundo { t: number; ags: Ag[]; rng: () => number; modo: "pve" | "pvp"; boss: boolean; focoPve: Ag | null; fim: number; renasce: { kind: string; n: number } | null; proxId: number; abates: number; healRef: number; ressurge: boolean }
const vivos = (m: Mundo, time: number) => m.ags.filter((a) => a.time === time && a.vivo);
const inimigosDe = (m: Mundo, a: Ag) => m.ags.filter((x) => x.time !== a.time && x.vivo);
const aliadosDe = (m: Mundo, a: Ag) => m.ags.filter((x) => x.time === a.time && x.vivo && !x.mob);
const ratio = (a: Ag) => a.hp / a.maxHp;
const ativo = (e: EfeitoTemp, t: number) => (t < e.ate ? e.pct : 0);

const slotEst = (a: Ag, slot = a.cur) => (a.est.ps[slot] ??= { dano: 0, cura: 0, cc: 0, casts: 0 });

function tentarCc(m: Mundo, por: Ag, alvo: Ag, tipo: TipoCc, nominal: number): number {
  if (nominal <= 0) return 0;
  por.est.ccNominal += nominal;
  if (alvo.mob) { // monstros: sem resistência progressiva; chefes só têm BOSS_CC_RESIST
    const s = nominal * (alvo.mob.boss ? BOSS_CC_RESIST : 1);
    por.est.ccEf += s; slotEst(por).cc += s; return s;
  }
  if (m.t < alvo.imuneAte || m.t < alvo.invulnAte && tipo !== "push") return 0;
  const mult = aplicarResistenciaCc(alvo.hist, tipo, m.t);
  const s = nominal * mult;
  if (s > 0) { por.est.ccEf += s; slotEst(por).cc += s; alvo.est.ccSofrido += s; }
  return s;
}

/** Dano a um alvo (jogador ou monstro): aplica todos os redutores reais. Devolve o dano EFETIVO. */
function ferir(m: Mundo, por: Ag | null, alvo: Ag, base: number, opt: { crit?: boolean; semPoder?: boolean } = {}, dotSlot?: string): number {
  if (!alvo.vivo || m.t < alvo.invulnAte) return 0;
  let d = base;
  if (por?.ficha) {
    const chance = Math.min(1, por.ficha.critBase + ativo(por.criBuf, m.t) / 100);
    const crit = opt.crit ?? m.rng() < chance;
    d *= (opt.semPoder ? 1 : por.ficha.poder) * (1 + (m.rng() * 2 - 1) * DAMAGE_VARIANCE) * (crit ? CRIT.mult : 1) * (1 + ativo(por.danoBuf, m.t) / 100) * (1 + ativo(por.ember, m.t) / 100);
  }
  const shred = m.t < alvo.shredAte ? alvo.shredPct : 0;
  d *= 1 + shred / 100;
  if (alvo.mob) d *= 1 - PVE_ARMADURA;
  else {
    const red = Math.min(0.8, alvo.dr + Math.max(m.t < alvo.redAte ? alvo.redPct : 0, ativo(alvo.guard, m.t) / 100));
    d *= (1 - red) / defenseMult(SIM_NIVEL);
  }
  if (alvo.absorb > 0 && m.t < alvo.absorbAte) { const u = Math.min(alvo.absorb, d); alvo.absorb -= u; d -= u; }
  const antes = alvo.hp;
  alvo.hp = Math.max(0, alvo.hp - d);
  const ef = antes - alvo.hp;
  if (por) { por.est.dano += ef; slotEst(por, dotSlot ?? por.cur).dano += ef; }
  alvo.est.recebido += ef;
  if (alvo.hp <= 0) { alvo.vivo = false; alvo.est.tmorte = m.t; }
  return ef;
}

function curar(m: Mundo, por: Ag, alvo: Ag, quant: number): number {
  if (!alvo.vivo) return 0;
  const ef = Math.min(quant, alvo.maxHp - alvo.hp);
  alvo.hp += ef; por.est.curaEf += ef; por.est.curaBruta += quant; slotEst(por).cura += ef;
  return ef;
}

function acerto(m: Mundo, def: ActionDef, alvo: Ag): number {
  if (m.t < alvo.invulnAte) return 0;
  const tab = alvo.mob ? ACERTO_PVE : ACERTO_PVP;
  const esc = alvo.mob ? 1 : PREMISSAS.acertoPvp;
  let p = (def.pierce && def.kind === "projectile" ? tab.projectile + 0.05 : tab[def.kind]) ?? (alvo.mob ? 0.9 : 0.6);
  if (m.t < alvo.stunAte) p = 1; else { if (m.t < alvo.rootAte) p *= 1.25; if (m.t < alvo.slowAte) p *= 1 + Math.min(0.2, alvo.slowPct / 250); }
  return Math.min(0.98, p * esc);
}

function aplicarSlow(m: Mundo, alvo: Ag, pct: number, s: number, depois = 0) {
  const boss = alvo.mob?.boss;
  const efetivo = (boss ? BOSS_CC_RESIST : 1) * Math.min(pct, LENTIDAO_TETO_PCT);
  const ativoPct = m.t < alvo.slowAte ? alvo.slowPct : 0;
  alvo.slowPct = lentidaoEfetiva(ativoPct, efetivo); alvo.slowAte = Math.max(alvo.slowAte, m.t + depois + s * (boss ? BOSS_CC_RESIST : 1));
}

const efeitoAlvos = (def: ActionDef, vivosInim: Ag[]): Ag[] => {
  const n = def.kind === "chain" ? Math.min(def.chainJumps ?? 3, vivosInim.length) : Math.min(vivosInim.length, Math.max(1, Math.round(hitsFor(def, vivosInim.length))));
  return vivosInim.slice(0, n);
};

// ------------------------------------------------------------------------------------------------ conjuração
function conjurar(m: Mundo, a: Ag, slot: SlotId | "attack", key: SkillKey, def: ActionDef): void {
  const f = a.ficha!;
  const ataque = slot === "attack";
  a.cur = String(slot); slotEst(a).casts++;
  const custo = def.cost ?? 0;
  a.res -= custo; a.est.custo += custo;
  if (def.hpCostPct) a.hp -= (a.maxHp * def.hpCostPct) / 100;
  const hasteAtk = ativo(a.hasteAtk, m.t);
  const cd = ataque ? def.cd / (1 + hasteAtk / 100) : def.cd * (1 - ativo(a.cdrBuf, m.t) / 100);
  a.pronto[slot] = m.t + cd;
  if (!ataque) a.gcd = m.t + GCD_S;
  const vezes = !ataque && m.t < a.dobroAte && (def.dmg ?? 0) > 0 ? 2 : 1;
  if (vezes === 2) a.dobroAte = 0;
  const inim = inimigosDe(m, a);
  const alvosOrd = inim.slice().sort((x, y) => x.hp - y.hp || x.id - y.id);
  const aliados = aliadosDe(m, a).sort((x, y) => ratio(x) - ratio(y) || x.id - y.id);
  const area = aliados.slice(0, AREA_ALIADOS);
  if (def.dmg || def.stunS || def.rootS || def.slowPct || def.shredPct || def.pullS || def.knock) {
    // --- dano e controle em inimigos
    const alvos = def.kind === "pull" || def.kind === "nova" ? alvosOrd.slice(0, AREA_ALIADOS + 2) : efeitoAlvos(def, alvosOrd);
    let acertou = 0, causado = 0;
    alvos.forEach((al, i) => {
      const sorte = m.rng(); // o auto-ataque NUNCA erra (projétil teleguiado / golpe garantido): só a invulnerabilidade o anula; o sorteio é consumido para manter a sequência estável
      if (ataque ? m.t < al.invulnAte : sorte >= acerto(m, def, al)) return;
      acertou++;
      for (let v = 0; v < vezes; v++) {
        const salto = def.kind === "chain" && def.chainFalloff ? def.chainFalloff ** i : 1;
        const mult = salto * (v === 1 && !al.mob ? DUPLO_COPIA_PVP : 1); // a cópia do Duplo Arcano vale DUPLO_COPIA_PVP contra jogadores
        if (def.dmg) {
          if (def.twinCrit) { causado += ferir(m, a, al, def.dmg * mult); causado += ferir(m, a, al, def.dmg * mult, { crit: true }); }
          else causado += ferir(m, a, al, def.dmg * mult);
        }
        if (v === 0 || al.mob) { // a cópia não duplica controle nem quebra (regra do Duplo Arcano)
          if (def.zoneDmg && def.zoneS) al.dots.push({ slot: String(slot), por: a, perTick: (def.zoneDmg * f.poder) / def.zoneS * (al.mob ? 1 : 0.7), ate: m.t + (def.delayS ?? 0) + def.zoneS, prox: m.t + 1 });
          if (def.burnPct && def.burnS) al.dots.push({ slot: String(slot), por: a, perTick: (def.dmg ?? 0) * f.poder * def.burnPct / 100, ate: m.t + def.burnS, prox: m.t + 1 });
        }
      }
      if (def.stunS && def.kind !== "pull") { const s = tentarCc(m, a, al, "stun", def.stunS); al.stunAte = Math.max(al.stunAte, m.t + s); }
      if (def.kind === "pull") { const s = tentarCc(m, a, al, "pull", (def.pullS ?? 0.6) + (def.stunS ?? 0)); al.stunAte = Math.max(al.stunAte, m.t + s); }
      if (def.rootS) {
        const nominal = al.mob ? def.rootS : raizEmJogador(Math.min(def.rootS, def.rootPvpS ?? def.rootS));
        const s = tentarCc(m, a, al, "root", nominal); al.rootAte = Math.max(al.rootAte, m.t + s);
      }
      if (def.knock) tentarCc(m, a, al, "push", 0.5);
      if (def.slowPct && def.slowS) { aplicarSlow(m, al, def.slowPct, def.slowS, def.rootS ? Math.min(def.rootS, 2) : 0); a.est.ccLento += def.slowS * (al.mob?.boss ? BOSS_CC_RESIST : 1); slotEst(a).cc += 0.5 * def.slowS * (al.mob?.boss ? BOSS_CC_RESIST : 1); }
      const shred = al.mob ? def.shredPct : def.shredPvpPct ?? def.shredPct;
      if (shred && def.shredS) { al.shredPct = quebraEfetiva(m.t < al.shredAte ? al.shredPct : 0, Math.min(shred, QUEBRA_TETO_PCT)); al.shredAte = Math.max(al.shredAte, m.t + def.shredS); }
    });
    if (def.dmg || def.stunS || def.rootS || def.pullS) { if (ataque) { a.est.basicoCasts++; if (acertou) a.est.basicoAcerto++; } else { a.est.casts++; if (acertou) a.est.castsAcerto++; } }
    if (acertou && def.hasteAtkPct) a.hasteAtk = { pct: def.hasteAtkPct, ate: m.t + (def.hasteS ?? 4) };
    if (acertou && def.hitHeal) curar(m, a, a, def.hitHeal * f.cura);
    if (def.allyHealPct && causado > 0) { const base = (def.dmg ?? 0) * f.poder; for (const al of area) curar(m, a, al, (Math.min(causado, base * (def.allyHealTargets ?? 1e9)) * def.allyHealPct) / 100); }
    if (def.stealSpeedPct) { /* mobilidade: não medida */ }
  }
  // --- suporte, cura e buffs
  if (def.kind === "resourceField" && def.manaGain) { // aproximação sem posição: aliados permanecem dentro da área pelo período
    for (const al of aliadosDe(m, a)) {
      const extraPct = al.regen > 0 ? (def.manaGain / al.regen) * 100 : 0;
      al.regenBuf = combinarMaior(al.regenBuf, { pct: extraPct, ate: m.t + (def.buffS ?? 0) }, m.t);
    }
  }
  if (def.kind === "healAoe" || def.kind === "healFocus" || def.kind === "support" || def.heal || def.guardPct || def.cleanse || def.ccImmuneS) {
    const alvosCura = def.kind === "healFocus" ? aliados.slice(0, 1) : def.kind === "support" && !def.heal && !def.guardPct && !def.cleanse && !def.ccImmuneS ? [] : area;
    for (const al of alvosCura) {
      if (def.heal && def.kind !== "channel") {
        const bonus = m.t < al.stacksAte ? 1 + (al.stacks * (def.stackPct ?? 0)) / 100 : 1;
        const proprio = al === a && (def.kind === "healAoe" || def.kind === "healFocus") ? multCuraPropria(aliados.length - 1, inim.filter((x) => !x.mob).length) : 1; // duelo: a cura sobre si mesmo cai (como no servidor)
        curar(m, a, al, def.heal * f.cura * bonus * proprio);
      }
      if (def.stackMax) { const cont = m.t < al.stacksAte ? al.stacks : 0; al.stacks = Math.min(def.stackMax, cont + 1); al.stacksAte = m.t + (def.stackS ?? 6); }
      if (def.guardPct && def.guardS) al.guard = combinarMaior(al.guard, { pct: def.guardPct, ate: m.t + def.guardS }, m.t);
      if (def.cleanse) { al.stunAte = Math.min(al.stunAte, m.t); al.rootAte = Math.min(al.rootAte, m.t); }
      if (def.ccImmuneS) al.imuneAte = Math.max(al.imuneAte, m.t + def.ccImmuneS);
    }
    if (def.manaGain) a.res = Math.min(a.resMax, a.res + def.manaGain);
  }
  if (def.kind === "channel" && def.heal) { a.canalAte = m.t + (def.buffS ?? 4); a.canalProx = m.t + CANAL_TICK_S; a.canalTick = (def.heal * f.cura) / ((def.buffS ?? 4) / CANAL_TICK_S); }
  if (def.kind === "emberBuff" && def.dmgPct) for (const al of aliadosDe(m, a)) al.ember = combinarMaior(al.ember, { pct: def.dmgPct, ate: m.t + (def.buffS ?? 5) }, m.t);
  if (def.kind === "selfBuff" || def.kind === "tauntBuff" || def.kind === "reflectBuff") {
    if (def.selfDmgPct) a.danoBuf = { pct: def.selfDmgPct, ate: m.t + (def.selfDmgS ?? 5) };
    if (def.critPct) a.criBuf = { pct: def.critPct, ate: m.t + (def.critS ?? 5) };
    if (def.hasteAtkPct && !def.dmg) a.hasteAtk = { pct: def.hasteAtkPct, ate: m.t + (def.hasteS ?? def.buffS ?? 5) };
    if (def.cdrPct) a.cdrBuf = { pct: def.cdrPct, ate: m.t + (def.buffS ?? 5) };
    if (def.manaRegenPct) a.regenBuf = { pct: def.manaRegenPct, ate: m.t + (def.buffS ?? 5) };
    if (def.manaGain) a.res = Math.min(a.resMax, a.res + def.manaGain);
    if (def.doubleS) a.dobroAte = m.t + def.doubleS;
    if (def.absorb) { a.absorb = def.absorb * f.poder; a.absorbAte = m.t + (def.buffS ?? 5); }
    if (def.reduction) { a.redPct = def.reduction; a.redAte = m.t + (def.buffS ?? 5); }
  }
  if (def.invulnS) a.invulnAte = Math.max(a.invulnAte, m.t + def.invulnS);
  if (def.cleanse && def.kind !== "support" && def.kind !== "healAoe") { a.stunAte = Math.min(a.stunAte, m.t); a.rootAte = Math.min(a.rootAte, m.t); } // esquiva/avanço que limpa a raiz de quem usa
  void key;
}

// ------------------------------------------------------------------------------------------------ IA dos lutadores
function querUsar(m: Mundo, a: Ag, def: ActionDef, inim: Ag[], al: Ag[]): boolean {
  if (!inim.length) return false;
  const pior = al.reduce((x, y) => (ratio(y) < ratio(x) ? y : x), al[0]);
  const area = al.slice().sort((x, y) => ratio(x) - ratio(y)).slice(0, AREA_ALIADOS);
  switch (def.kind) {
    case "resourceField": return al.some((x) => x.res < x.resMax * 0.7);
    case "channel": return ratio(a) < 0.5;
    case "healAoe": {
      if (def.heal) return area.some((x) => ratio(x) < (def.cleanse ? 0.65 : 0.75)) || (!!def.cleanse && al.some((x) => m.t < x.stunAte || m.t < x.rootAte));
      return true;
    }
    case "healFocus": return ratio(pior) < 0.8;
    case "support": {
      if (def.cleanse) return al.some((x) => m.t < x.stunAte || m.t < x.rootAte);
      if (def.manaGain) return a.res < a.resMax * 0.6;
      if (def.heal) return ratio(pior) < 0.6;
      if (def.guardPct) return ratio(pior) < (def.guardS && def.guardS >= 5 ? 0.6 : 0.9) || al.length > 1 && m.t > 4;
      if (def.ccImmuneS) return ratio(a) < 0.8 || m.t < a.stunAte;
      if (def.dmgPct) return true;
      return false; // velocidade coletiva etc.: mobilidade, não medida
    }
    case "emberBuff": return true;
    case "selfBuff": {
      if (def.manaGain || def.manaRegenPct) return a.res < a.resMax * 0.6;
      if (def.absorb || def.reduction) return ratio(a) < 0.8;
      if (def.moveHastePct && !def.dmgPct && !def.critPct && !def.hasteAtkPct && !def.selfDmgPct && !def.cdrPct && !def.doubleS) return false;
      if (def.hpCostPct) return ratio(a) > (def.hpKeepPct ?? 1) / 100 + def.hpCostPct / 100 + 0.2;
      return true;
    }
    case "tauntBuff": case "reflectBuff": return ratio(a) < 0.85;
    case "dodge": return ratio(a) < 0.45 && !!def.invulnS;
    case "blink": case "trail": case "dashAlly": case "revive": return false;
    default: return true;
  }
}

function decidir(m: Mundo, a: Ag): void {
  const f = a.ficha!;
  const inim = inimigosDe(m, a), al = aliadosDe(m, a);
  if (!inim.length) return;
  const pvp = inim.some((x) => !x.mob);
  void pvp;
  let semRec = false;
  // Reserva de recurso para a E (um jogador não gasta Q/W/básico quando a E sai logo e falta recurso): só vale se a E for útil agora
  const eSl = f.slots.e;
  const reserva = eSl && (a.pronto.e ?? 0) <= m.t + 2 && a.res < (eSl.def.cost ?? 0) && querUsar(m, a, eSl.def, inim, al) ? (eSl.def.cost ?? 0) : 0;
  if (m.t >= a.gcd) {
    for (const s of ["r", "d", "f", "e", "w", "q"] as const) {
      const sl = f.slots[s]; if (!sl) continue;
      const d = sl.def;
      if (m.t < (a.pronto[s] ?? 0)) continue;
      if (!querUsar(m, a, d, inim, al)) continue;
      if (d.hpCostPct && a.hp - (a.maxHp * d.hpCostPct) / 100 < (a.maxHp * (d.hpKeepPct ?? 1)) / 100) continue;
      if (reserva && (s === "w" || s === "q") && a.res - (d.cost ?? 0) < reserva) continue;
      if (a.res < (d.cost ?? 0)) { semRec = true; continue; }
      conjurar(m, a, s, sl.key, d);
      break;
    }
  }
  if (semRec) a.est.semRecursoT += DT;
  const at = f.slots.attack!;
  if (m.t >= (a.pronto.attack ?? 0) && a.res >= (at.def.cost ?? 0) && m.t >= a.canalAte && !(reserva && (at.def.cost ?? 0) > 0)) conjurar(m, a, "attack", at.key, at.def);
}

// ------------------------------------------------------------------------------------------------ monstros e chefe
function turnoMob(m: Mundo, a: Ag): void {
  const M = a.mob!;
  const players = inimigosDe(m, a);
  if (!players.length) return;
  if (m.t < a.stunAte) { a.mobGolpe = -1; a.mobProx = Math.max(a.mobProx, a.stunAte); return; }
  const lento = m.t < a.slowAte ? 1 - a.slowPct / 100 : 1;
  if (a.mobGolpe < 0 && m.t >= a.mobProx) { a.mobGolpe = m.t + M.windup / Math.max(0.3, lento); }
  if (a.mobGolpe >= 0 && m.t >= a.mobGolpe) {
    a.mobGolpe = -1; a.mobProx = m.t + (M.ciclo - M.windup) / Math.max(0.3, lento);
    if (M.dano <= 0) return;
    const alvo = escolherAlvoMob(m, players);
    const fatorBoss = M.boss ? bossDmgMult(3) * bossEnrageMult(m.t) : 1;
    const bruto = M.dano * fatorBoss * (m.rng() < alvo.expo * (alvo.mob ? 1 : 1) ? 1 : 0);
    if (bruto > 0) ferir(m, null, alvo, bruto);
  }
  if (M.boss && m.t >= a.slamProx) { // pancada de área periódica (pulso de todos os jogadores)
    const K = enemyKind(M.kind).boss!; a.slamProx = m.t + K.slamEveryS;
    for (const p of players) if (m.rng() < p.expo) ferir(m, null, p, M.dano * bossDmgMult(3) * bossEnrageMult(m.t) * K.slamMul);
  }
}
function escolherAlvoMob(m: Mundo, players: Ag[]): Ag {
  if (m.focoPve && m.focoPve.vivo) return m.rng() < 0.75 ? m.focoPve : players.find((p) => p !== m.focoPve) ?? m.focoPve;
  return players[Math.floor(m.rng() * players.length)];
}

// ------------------------------------------------------------------------------------------------ laço principal
export interface Resultado { m: Mundo; ags: Ag[]; vencedor: 0 | 1 | -1; t: number }

function passo(m: Mundo): void {
  const ordem = m.ags.slice(); // ordem de ação sorteada a cada passo (com a semente): sem vantagem de quem age primeiro
  for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(m.rng() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
  for (const a of ordem) {
    if (!a.vivo && !(a.ficha && m.ressurge)) continue;
    if (!a.vivo && a.ficha && m.ressurge) { // PvE solo: o herói "bebe poção": volta com tudo e a contagem de mortes sobe (mede a pressão sem truncar o DPS sustentado)
      a.est.mortes++; a.vivo = true; a.hp = a.maxHp; a.res = a.resMax; a.stunAte = a.rootAte = a.slowAte = 0; a.pronto = {}; a.est.tmorte = null;
    }
    // dots, canalização e regeneração de recurso
    for (const d of a.dots) if (m.t >= d.prox && m.t <= d.ate + 1e-9) { d.prox += 1; ferir(m, d.por, a, d.perTick, { semPoder: true, crit: false }, d.slot); }
    a.dots = a.dots.filter((d) => m.t < d.ate);
    if (!a.vivo) continue;
    if (a.ficha) {
      a.res = Math.min(a.resMax, a.res + a.regen * (1 + ativo(a.regenBuf, m.t) / 100) * DT);
      a.est.vivoT += DT;
      if (m.t < a.canalAte && m.t >= a.canalProx) { curar(m, a, a, a.canalTick); a.canalProx += CANAL_TICK_S; }
      if (m.t >= a.stunAte && a.ficha && !a.dummy) decidir(m, a);
    } else if (a.mob) turnoMob(m, a);
    else if (a.dummy) a.est.vivoT += DT;
  }
  if (m.healRef > 0) { // cura de referência: sobe o aliado mais ferido (não conta para ninguém)
    const alvo = m.ags.filter((x) => x.time === 0 && x.vivo && !x.mob).sort((x, y) => ratio(x) - ratio(y))[0];
    if (alvo) alvo.hp = Math.min(alvo.maxHp, alvo.hp + m.healRef * DT);
  }
  if (m.renasce) { // PvE solo: mantém sempre a matilha completa
    const vivosMob = m.ags.filter((x) => x.mob && x.vivo).length;
    for (let i = vivosMob; i < m.renasce.n; i++) { const mob = agDeMob(m.proxId++, 1, m.renasce.kind, SIM_NIVEL, false); mob.mobProx = m.t + 0.5; m.ags.push(mob); }
    m.abates += m.ags.filter((x) => x.mob && !x.vivo).length;
    m.ags = m.ags.filter((x) => x.vivo || !x.mob);
  }
  m.t += DT;
}

export const CURA_REF_PS = 45; // curandeiro de referência (chefe, quando o herói não é Clérigo): vida/s no aliado mais ferido
export interface OpcoesLuta { pve?: { kind: string; n: number; passivo?: boolean; renasce?: boolean }; tanqueDummy?: boolean; curandeiroRef?: boolean; duracao: number; semente: number }

/** Luta genérica: time 0 (lutadores) contra time 1 (lutadores ou monstros). */
export function lutar(time0: Ficha[], time1: Ficha[], o: OpcoesLuta): Resultado {
  const m: Mundo = { t: 0, ags: [], rng: mulberry32(o.semente), modo: o.pve ? "pve" : "pvp", boss: !!o.pve && !!enemyKind(o.pve.kind).boss, focoPve: null, fim: o.duracao, renasce: null, proxId: 100, abates: 0, healRef: 0, ressurge: false };
  let id = 0;
  for (const f of time0) m.ags.push(agDeFicha(id++, 0, f, false));
  for (const f of time1) m.ags.push(agDeFicha(id++, 1, f, true));
  if (o.pve) {
    for (let i = 0; i < o.pve.n; i++) m.ags.push(agDeMob(id++, 1, o.pve.kind, SIM_NIVEL, !!o.pve.passivo));
    if (o.pve.renasce) { m.renasce = { kind: o.pve.kind, n: o.pve.n }; m.ressurge = true; }
    for (const a of m.ags) if (a.mob) a.mobProx = 0.5;
  }
  if (o.tanqueDummy) { // tanque de referência: segura a atenção do chefe (quando o herói não é o guerreiro)
    const hp = maxHpFor("warrior", SIM_NIVEL, 150);
    const tank = novoAg({ id: id++, time: 0, nome: "tanque_ref", dummy: true, hp, maxHp: hp, dr: 0.13, expo: 1, pvp: true });
    m.ags.push(tank);
    if (time0[0].build.cls !== "warrior") m.focoPve = tank;
  }
  if (o.curandeiroRef && time0[0].build.cls !== "cleric") m.healRef = CURA_REF_PS;
  const mortos = (tm: number) => !m.ags.some((a) => a.time === tm && a.vivo && !a.dummy);
  let guard = 0;
  while (m.t < o.duracao && guard++ < 1e6) {
    passo(m);
    if (!m.renasce && mortos(1)) break;
    if (!m.ressurge && mortos(0)) break;
  }
  const vencedor = mortos(1) && !mortos(0) ? 0 : mortos(0) && !mortos(1) ? 1 : -1;
  return { m, ags: m.ags, vencedor, t: m.t };
}

// ------------------------------------------------------------------------------------------------ métricas agregadas
export interface Metricas {
  dps: number; hps: number; ccEfS: number; lentoS: number; ccEficiencia: number; ccSofridoS: number; acerto: number; acertoBasico: number; custoPs: number; semRecursoPct: number;
  mortesMin: number; recebidoPorAbate: number; sobrevivencia: number; vitoria: number; duracao: number; indice: number; n: number; abatesMin: number; slot: Record<string, { dano: number; cura: number; cc: number; casts: number; valor: number }>;
}
const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function porSlot(rs: { a: Ag; t: number }[]): Metricas["slot"] {
  const out: Metricas["slot"] = {};
  const refHp = enemyHp(SIM_NIVEL);
  for (const k of ["attack", "q", "w", "e", "d", "r", "f"]) {
    const g = (f: (x: { dano: number; cura: number; cc: number; casts: number }) => number) => media(rs.map((r) => f(r.a.est.ps[k] ?? { dano: 0, cura: 0, cc: 0, casts: 0 }) / Math.max(DT, r.a.est.vivoT)));
    const dano = g((x) => x.dano), cura = g((x) => x.cura), cc = g((x) => x.cc), casts = g((x) => x.casts);
    out[k] = { dano, cura, cc, casts, valor: dano + cura + cc * (refHp / 10) };
  }
  return out;
}

function metricasDe(rs: { a: Ag; t: number; vit: number; ab?: number }[]): Metricas {
  const por = (f: (a: Ag, t: number) => number) => media(rs.map((r) => f(r.a, r.t)));
  const vivoT = (a: Ag) => Math.max(DT, a.est.vivoT);
  const dps = por((a) => a.est.dano / vivoT(a)), hps = por((a) => a.est.curaEf / vivoT(a)), ccEfS = por((a) => a.est.ccEf / vivoT(a));
  const nominal = por((a) => a.est.ccNominal);
  const refHp = enemyHp(SIM_NIVEL);
  return {
    slot: porSlot(rs), dps, hps, ccEfS, lentoS: por((a) => a.est.ccLento / vivoT(a)), ccEficiencia: nominal > 0 ? por((a) => a.est.ccEf) / nominal : 1, ccSofridoS: por((a) => a.est.ccSofrido / vivoT(a)),
    acerto: por((a) => (a.est.casts ? a.est.castsAcerto / a.est.casts : 0)), acertoBasico: por((a) => (a.est.basicoCasts ? a.est.basicoAcerto / a.est.basicoCasts : 0)),
    custoPs: por((a) => a.est.custo / vivoT(a)), semRecursoPct: por((a) => (100 * a.est.semRecursoT) / vivoT(a)),
    mortesMin: media(rs.map((r) => (r.a.est.mortes * 60) / Math.max(1, r.t))), recebidoPorAbate: media(rs.map((r) => r.a.est.recebido / Math.max(1, r.ab ?? 1))), sobrevivencia: media(rs.map((r) => (r.a.vivo ? 1 : 0))), vitoria: media(rs.map((r) => r.vit)), duracao: media(rs.map((r) => r.t)),
    // índice de contribuição por segundo: dano + cura efetiva + controle (1 s de controle por segundo = 10% da vida de um alvo de referência por segundo; lentidão pesa 0,5, como em loadout_sim)
    indice: dps + hps + (ccEfS + 0.5 * por((a) => a.est.ccLento / vivoT(a))) * (refHp / 10), n: rs.length, abatesMin: media(rs.map((r) => ((r.ab ?? 0) * 60) / Math.max(1, r.t))),
  };
}

// ------------------------------------------------------------------------------------------------ cenários
export const SEMENTES = 24;
const sem = (base: number, i: number) => base * 1000 + i + 1 + PREMISSAS.deslocSemente;

/** Baselines de aliados/oponentes: a build recomendada de PvP (solo ou 5x5) de cada classe. */
export type Baselines = Record<CharClass, { solo: Ficha; pvp1: Ficha; pvp5: Ficha }>;

export function simular(cenario: Cenario, hero: Ficha, base: Baselines, sementes = SEMENTES): Metricas {
  const rs: { a: Ag; t: number; vit: number; ab?: number }[] = [];
  const cls = hero.build.cls;
  for (let i = 0; i < sementes; i++) {
    if (cenario === "pve_solo") {
      const r = lutar([hero], [], { pve: { kind: "skeleton", n: 2, renasce: true }, duracao: 120, semente: sem(1, i) });
      rs.push({ a: r.ags[0], t: r.t, vit: r.ags[0].vivo ? 1 : 0, ab: r.m.abates });
    } else if (cenario === "chefe") {
      const r = lutar([hero], [], { pve: { kind: "crypt_lord", n: 1 }, tanqueDummy: true, curandeiroRef: true, duracao: 300, semente: sem(2, i) });
      rs.push({ a: r.ags[0], t: r.t, vit: r.vencedor === 0 ? 1 : 0 });
    } else if (cenario === "pvp_1x1") {
      for (const oc of CLASSES) { // o herói enfrenta a build de PvP solo de cada classe (inclui o espelho)
        const r = lutar([hero], [base[oc].pvp1], { duracao: 120, semente: sem(3, i * 4 + CLASSES.indexOf(oc)) });
        rs.push({ a: r.ags[0], t: r.t, vit: r.vencedor === 0 ? 1 : r.vencedor === -1 ? 0.5 : 0 });
      }
    } else {
      const comp: CharClass[] = ["warrior", "cleric", "archer", "archer", "mage"];
      const mk = (heroSlot: boolean) => comp.map((c, k) => (heroSlot && c === cls && comp.indexOf(c) === k ? hero : base[c].pvp5));
      // se a classe do herói não está na composição, ele substitui o último arqueiro (nunca ocorre com as 4 classes)
      const r = lutar(mk(true), mk(false), { duracao: 150, semente: sem(4, i) });
      const hi = r.ags.find((a) => a.ficha === hero)!;
      rs.push({ a: hi, t: r.t, vit: r.vencedor === 0 ? 1 : r.vencedor === -1 ? 0.5 : 0 });
    }
  }
  return metricasDe(rs);
}

export interface TempoParaMatar { mob: number; matilha: number; chefe: number; pvp: number }
/** Tempo (s) para matar cada alvo de referência, sem retaliação (média das sementes; teto da duração se não mata). */
export function tempoParaMatar(hero: Ficha, base: Baselines, sementes = 6): TempoParaMatar {
  const rodar = (kind: string, n: number, dur: number, tag: number) => media(Array.from({ length: sementes }, (_, i) => lutar([hero], [], { pve: { kind, n, passivo: true }, duracao: dur, semente: sem(10 + tag, i) }).t));
  const pvpRef = base.warrior.pvp5;
  return { mob: rodar("skeleton", 1, 60, 1), matilha: rodar("skeleton", 4, 120, 2), chefe: rodar("crypt_lord", 1, 600, 3), pvp: tempoPvpPassivo(hero, pvpRef, sementes) };
}

function tempoPvpPassivo(hero: Ficha, alvoRef: Ficha, sementes: number): number {
  let soma = 0;
  for (let i = 0; i < sementes; i++) {
    const m: Mundo = { t: 0, ags: [], rng: mulberry32(sem(21, i)), modo: "pvp", boss: false, focoPve: null, fim: 120, renasce: null, proxId: 100, abates: 0, healRef: 0, ressurge: false };
    const a = agDeFicha(0, 0, hero, false);
    const alvo = agDeFicha(1, 1, alvoRef, true); alvo.dummy = true; // sem ações: só recebe
    alvo.ficha = alvoRef; m.ags.push(a, alvo);
    while (m.t < 120 && alvo.vivo) passo(m);
    soma += m.t;
  }
  return soma / sementes;
}

export { CLASS_DEFS };
export type { Ficha as FichaSim, HistoricoCc };
void SEMENTES;
