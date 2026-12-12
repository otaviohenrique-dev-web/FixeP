import { CRIT, CLASS_DEFS, classAction, defenseMult, dmgMult, enemyHp, maxHpFor, PLAYABLE_CLASSES, type ActionDef, type CharClass, type SkillKey } from "./index";
import { effectiveAction, emptyBonuses, SET_KEYS, WEAPON_TYPES, type GearBonuses } from "./items";
import { hitsFor } from "./balance";
import { ARMA_E, opcoesDoSet } from "./slots";
import { setsDaClasse, type SetBonus, type SetStat } from "./sets";

/**
 * SIMULAÇÃO DE LOADOUT (Fase 4A). Pura e determinística. Mede uma combinação arma (E) + opção de peça (D/R/F) + conjunto (bônus de 2 ou 3 peças)
 * contra um alvo de referência, com a rotação gananciosa de simulacao.ts mais os slots novos. Usa só os dados reais (classAction, kit da arma,
 * SETS, ARMA_E, OPCOES_PECA). Premissas (iguais para todos, então a comparação continua justa): nível 30, alvo com 20% de armadura,
 * alvo único e grupo de 5 inimigos, 3 aliados na área das curas/auras, o dano recebido de referência é 10% da vida máxima por segundo.
 * Buffs são simulados com duração real (dano próprio, ataque rápido, crítico, recarga, dobro, recuperação de recurso).
 */
export const LS_NIVEL = 30;
export const LS_ARMADURA = 0.2;
export const LS_JANELA_S = 60;
export const LS_ALIADOS = 3;
export const LS_DANO_RECEBIDO_PCT = 0.1; // da vida máxima por segundo
export const PESO_SOBREV = 0.7; // 100% de sobrevivência extra vale +70% de poder
const DT = 0.05;
const PRIORIDADE_SLOTS = ["e", "r", "f", "d", "w", "q", "attack"] as const;
type Slot = (typeof PRIORIDADE_SLOTS)[number];

export interface Loadout { cls: CharClass; arma: string; d: number; r: number; f: number; conjunto: number; pecas: 2 | 3 }
export interface MetricaLoadout { dps1: number; dpsA: number; hps: number; mitig: number; util: number; poder: number }

function bonusDoConjunto(cls: CharClass, i: number, n: 2 | 3): SetBonus {
  const s = setsDaClasse(cls)[i];
  return n === 3 ? s.b3 : s.b2;
}

export function loadoutId(l: Loadout): string { return `${l.cls}|${l.arma}|D${l.d}R${l.r}F${l.f}|S${l.conjunto}x${l.pecas}`; }

/** Todas as combinações de uma classe (armas x 3 x 3 x 3 opções x 3 conjuntos x {2,3} peças). */
export function loadoutsDaClasse(cls: CharClass): Loadout[] {
  const out: Loadout[] = [];
  for (const arma of Object.keys(ARMA_E).filter((w) => WEAPON_TYPES[w]?.cls === cls))
    for (let d = 0; d < 3; d++) for (let r = 0; r < 3; r++) for (let f = 0; f < 3; f++)
      for (let conjunto = 0; conjunto < 3; conjunto++) for (const pecas of [2, 3] as const) out.push({ cls, arma, d, r, f, conjunto, pecas });
  return out;
}

function gearDe(l: Loadout, prof = 0): GearBonuses {
  const g = emptyBonuses();
  const b = bonusDoConjunto(l.cls, l.conjunto, l.pecas);
  for (const k of Object.keys(b) as SetStat[]) (g as unknown as Record<string, number>)[k] += b[k] ?? 0;
  g.kit = WEAPON_TYPES[l.arma]?.kit ?? {};
  g.dmgPct += prof;
  return g;
}

/** Simula um loadout. `prof` = pontos de dmgPct vindos da proficiência (para medir o teto de poder). */
export function simularLoadout(l: Loadout, prof = 0): MetricaLoadout {
  const c = CLASS_DEFS[l.cls];
  const gear = gearDe(l, prof);
  const chaves: Record<Slot, SkillKey> = {
    attack: "attack", q: "skill1", w: "skill2", e: ARMA_E[l.arma].skill,
    d: opcoesDoSet(l.cls, "d", SET_KEYS[l.conjunto])[l.d].skill, r: opcoesDoSet(l.cls, "r", SET_KEYS[l.conjunto])[l.r].skill, f: opcoesDoSet(l.cls, "f", SET_KEYS[l.conjunto])[l.f].skill,
  };
  const acoes = {} as Record<Slot, ActionDef>;
  for (const s of PRIORIDADE_SLOTS) acoes[s] = effectiveAction(classAction(l.cls, chaves[s], 0), chaves[s], gear.kit, gear.cdr);
  const poder = dmgMult(LS_NIVEL, gear.dmgPct);
  const hpMax = maxHpFor(l.cls, LS_NIVEL, gear.hp);
  const ref = hpMax * LS_DANO_RECEBIDO_PCT; // dano recebido por segundo
  const alvoHp = enemyHp(LS_NIVEL);

  const rodar = (alvos: number) => {
    let res = c.resource.max + gear.mana;
    const resMax = res;
    const pronto: Partial<Record<Slot, number>> = {};
    let fimDano = 0, pctDano = 0, fimRapido = 0, pctRapido = 0, fimCrit = 0, pctCrit = 0, fimCdr = 0, pctCdr = 0, fimRegen = 0, pctRegen = 0, fimCampo = 0, campoPorSegundo = 0, fimDobro = 0;
    let dano = 0, cura = 0, absorv = 0;
    let redArea = 0, guardArea = 0, ctrl = 0;
    for (let t = 0; t < LS_JANELA_S - 1e-9; t += DT) {
      res = Math.min(resMax, res + ((c.resource.regen + gear.regen) * (t < fimRegen ? 1 + pctRegen / 100 : 1) + (t < fimCampo ? campoPorSegundo : 0)) * DT);
      for (const s of PRIORIDADE_SLOTS) {
        const d = acoes[s];
        if (t < (pronto[s] ?? 0)) continue;
        const util = d.dmg || d.heal || d.stunS || d.rootS || d.slowS || d.reduction || d.guardPct || d.absorb || d.manaGain || d.dmgPct || d.selfDmgPct || d.hasteAtkPct || d.critPct || d.cdrPct || d.speedPct || d.moveHastePct || d.ccImmuneS || d.doubleS || d.tauntS || d.invulnS || d.dash || d.manaRegenPct;
        if (!util) continue;
        const custo = d.cost ?? 0;
        if (res < custo) continue;
        res -= custo;
        const rapido = s === "attack" && t < fimRapido ? 1 + pctRapido / 100 : 1;
        const cd = d.cd * (t < fimCdr && s !== "attack" ? 1 - pctCdr / 100 : 1) / rapido;
        pronto[s] = t + cd;
        if (d.dmg) {
          const chance = Math.min(1, CRIT.chance + (gear.crit + (gear.kit.crit ?? 0) + (t < fimCrit ? pctCrit : 0)) / 100);
          const critMult = 1 + chance * (CRIT.mult - 1);
          const vezes = t < fimDobro && s !== "attack" ? 2 : 1;
          if (vezes === 2) fimDobro = 0;
          const acerto = d.dmg * poder * critMult * (1 - LS_ARMADURA) * (t < fimDano ? 1 + pctDano / 100 : 1) * vezes;
          const n = hitsFor(d, alvos);
          dano += acerto * n * (d.twinCrit ? 1.5 : 1);
          if (d.allyHealPct) cura += (acerto * n * d.allyHealPct) / 100 * Math.min(LS_ALIADOS, 3) / 3;
        }
        const curaMult = poder * (1 + gear.af.healPct / 100);
        if (d.heal) cura += d.heal * curaMult * (d.kind === "healFocus" || d.kind === "channel" ? 1 : LS_ALIADOS) // canalizada (Cura de Emergência): só em si;
        if (d.kind === "resourceField") { fimCampo = t + (d.buffS ?? 0); campoPorSegundo = d.manaGain ?? 0; }
        else if (d.manaGain) res = Math.min(resMax, res + d.manaGain);
        if (d.selfDmgPct && d.selfDmgS) { fimDano = t + d.selfDmgS; pctDano = d.selfDmgPct; }
        if (d.dmgPct && d.buffS) { fimDano = t + d.buffS; pctDano = d.dmgPct; }
        if (d.hasteAtkPct && d.hasteS) { fimRapido = t + d.hasteS; pctRapido = d.hasteAtkPct; }
        else if (d.hasteAtkPct && d.buffS) { fimRapido = t + d.buffS; pctRapido = d.hasteAtkPct; }
        if (d.critPct && d.critS) { fimCrit = t + d.critS; pctCrit = d.critPct; }
        if (d.cdrPct && d.buffS) { fimCdr = t + d.buffS; pctCdr = d.cdrPct; }
        if (d.manaRegenPct && d.buffS) { fimRegen = t + d.buffS; pctRegen = d.manaRegenPct; }
        if (d.doubleS) fimDobro = t + d.doubleS;
        if (d.absorb) absorv += d.absorb;
        if (d.reduction && d.buffS) redArea += d.reduction * d.buffS;
        if (d.guardPct && d.guardS) guardArea += (d.guardPct / 100) * d.guardS * LS_ALIADOS;
        else if (d.guardPct && d.buffS) guardArea += (d.guardPct / 100) * d.buffS * LS_ALIADOS;
        // utilidade: segundos de controle, ritmo e proteção, ponderados (atordoar/enraizar 1, lentidão 0,5, ritmo 0,3)
        const c1 = (d.stunS ?? 0) + (d.rootS ?? 0) + (d.slowPct && d.slowS ? 0.5 * d.slowS : 0) + (d.tauntS ?? 0) * 0.5 + (d.ccImmuneS ?? 0)
          + (d.speedPct && d.speedS ? 0.3 * d.speedS : 0) + (d.moveHastePct && d.buffS ? 0.3 * d.buffS : 0) + (d.invulnS ?? 0) + (d.dash ? 0.3 : 0) * 1 + (d.pullS ? 1 : 0);
        ctrl += c1;
      }
    }
    return { dano, cura, absorv, redArea, guardArea, ctrl };
  };
  const a = rodar(1), b = rodar(5);
  const dps1 = a.dano / LS_JANELA_S;
  const dpsA = b.dano / LS_JANELA_S;
  const hps = a.cura / LS_JANELA_S;
  // mitigação em vida por segundo: redução própria e dos aliados + escudo + redução de equipamento + vida extra (diluída em 20 s)
  // sobrevivência extra (fração): redução própria (equipamento + buffs) + guarda dos aliados (metade do peso) + escudo + vida extra
  const reducaoPropria = Math.min(0.8, gear.dr / 100 + a.redArea / LS_JANELA_S);
  const guardMedia = a.guardArea / LS_JANELA_S / LS_ALIADOS;
  const sobrev = 1 / (1 - Math.min(0.8, reducaoPropria + guardMedia * 0.5)) - 1 + a.absorv / LS_JANELA_S / ref * 0.5 + gear.hp / maxHpFor(l.cls, LS_NIVEL, 0);
  const mitig = sobrev;
  const util = (a.ctrl / LS_JANELA_S) * (alvoHp / 10); // 1 s de controle por segundo vale 10% da vida do alvo por segundo
  const dmgMedio = (dps1 + dpsA) / 2;
  // poder = dano misto (1 alvo 50% + grupo 50%) valorizado pela sobrevivência + cura + utilidade
  const poderTotal = dmgMedio * (1 + PESO_SOBREV * sobrev) + hps + util;
  return { dps1, dpsA, hps, mitig, util, poder: poderTotal };
}

export const mediaDe = (xs: readonly number[]): number => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
export { PLAYABLE_CLASSES };
