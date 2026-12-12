/**
 * Janela do item ("pergaminho"): o ÚNICO lugar com as informações de um item da Mochila (equipado ou não, de qualquer classe).
 * Seções curtas: cabeçalho (ícone, nome, raridade/tipo, exclusivo), skills da peça, atributos (com comparação), gemas,
 * conjunto, poder total, durabilidade e os botões de ação (equipar, desequipar, usar, soltar...).
 * Nome e descrição das skills só aparecem na dica (passar o mouse ou segurar o dedo), nunca como texto fixo.
 * O servidor valida a troca (fora de combate): aqui só se envia a intenção.
 */
import { ARMA_E, CLASS_DEFS, COR_DU, EQUIP_SLOT_NAME, PECA_SLOT, RARITY_COLOR, RARITY_NAME, SLOT_TECLA, WEAPON_TYPES, GEMA_BY_ID, armaDaClasse, classAction, duValido, espacosDe, estadoDu, limparEscolhasPeca,
  opcoesDaPeca, pecaValidaParaSlot, setAtivo, setBonusLinhas, setDaPeca, skillTooltip, temDurabilidade, afixoLinha, type CharClass, type EquipSlot, type ItemDef, type SlotPeca } from "@frixep/shared";
import { linhasAtributo } from "./itemtip";
import { skillImage, skillIconeSvg } from "./skill-art";

export interface ItemJanelaAcao { label: string; perigo?: boolean; /** texto do segundo toque (pede confirmação) */ confirmar?: string; fn(): void }
export interface PecaJanelaDados {
  def: ItemDef;
  /** espaço onde a peça está EQUIPADA (ausente = item da mochila ou de outro lugar) */
  s?: EquipSlot;
  qty?: number;
  rf?: number;
  af?: string[];
  du?: number;
  /** gemas engastadas */
  gm?: string[];
  /** JSON das escolhas de peça do personagem (ao vivo) */
  esc: string;
  /** html do ícone grande do item */
  iconHtml: string;
  /** peça equipada no mesmo espaço, para comparar (só itens da mochila) */
  cmp?: ItemDef | null;
  /** prévia do poder total ao equipar */
  poder?: { now: number; delta: number } | null;
  /** peças equipadas agora (conta do conjunto) */
  equip: Partial<Record<EquipSlot, string | null>>;
  acoes: ItemJanelaAcao[];
}
export interface PecaJanelaOpts {
  getClass(): CharClass;
  getLevel(): number;
  escolher(slot: SlotPeca, i: number): void;
}
export interface PecaJanela { abrir(get: () => PecaJanelaDados | null): void; atualizar(): void; fechar(): void; aberta(): boolean }

/** classe dona do item: exclusivo da classe, tipo de arma ou conjunto */
export function classeDoItem(def: ItemDef): CharClass | null {
  return def.cls ?? (def.wtype ? WEAPON_TYPES[def.wtype]?.cls ?? null : null) ?? setDaPeca(def.id)?.classe ?? null;
}

const CSS = `
.pj-back{position:fixed;inset:0;z-index:45;display:none;align-items:center;justify-content:center;background:rgba(2,5,11,.5);padding:12px;font-family:"Cinzel",Georgia,serif}
.pj-back.open{display:flex}
.pj-card{position:relative;width:min(360px,100%);max-height:calc(100dvh - 24px);overflow:auto;padding:16px;border-radius:6px;color:#3a2614;
  background-color:#d9c397;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .36  0 0 0 0 .24  0 0 0 0 .1  0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
  border:3px solid #7a5a36;outline:1px solid #3a2614;outline-offset:-7px;box-shadow:0 14px 40px rgba(0,0,0,.7),inset 0 0 26px rgba(107,70,30,.45)}
.pj-x{position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;cursor:pointer;color:#3a2614;background:#cdb283;border:2px solid #7a5a36;font:700 16px/1 Georgia,serif}
.pj-x:hover,.pj-x:focus-visible,.pj-circ:focus-visible,.pj-btn:focus-visible{border-color:#8f2a1c;outline:none}
.pj-head{display:flex;gap:12px;align-items:flex-start;padding-right:38px}
.pj-ico{flex:none;width:76px;height:76px;border-radius:9px;display:grid;place-items:center;background:#1b1812;border:3px solid var(--rc);box-shadow:inset 0 0 10px rgba(0,0,0,.8)}
.pj-ico .iv-ic{width:82%;height:82%;image-rendering:pixelated}
.pj-ico svg{width:60%;height:60%}
.pj-nome{margin:2px 0 3px;font:700 15px/1.2 "Cinzel",Georgia,serif;color:#2a170a}
.pj-sub{margin:0;font:400 12px/1.35 Georgia,serif;color:#5b4128}
.pj-btn{margin-top:8px;min-height:34px;padding:0 14px;border-radius:5px;cursor:pointer;font:700 11px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#2a170a;background:#c4a572;border:2px solid #6b4a2a}
.pj-btn:hover{background:#cfb280;border-color:#8f2a1c}
.pj-btn.perigo{color:#8f2a1c;border-color:#8f2a1c}
.pj-skills{display:flex;gap:10px;align-items:center;justify-content:center;margin:14px 0 4px;padding:10px 6px;border-radius:4px;background:rgba(107,70,30,.14);border:1px solid rgba(90,60,30,.45)}
.pj-circ{position:relative;width:56px;height:56px;border-radius:10px;padding:0;cursor:pointer;display:grid;place-items:center;overflow:hidden;color:#e8d9b8;
  background:#1d1a15;border:3px solid #6b4a2a;opacity:.55;filter:saturate(.6);transition:opacity .15s,transform .12s,border-color .15s}
.pj-circ:hover{opacity:.9;transform:scale(1.05)}
.pj-circ.on{opacity:1;filter:none;border-color:#c9a227;box-shadow:0 0 0 2px #8f2a1c}
.pj-circ.fixa{cursor:default}
.pj-circ.consulta{opacity:.8;filter:saturate(.75)}
.pj-circ.fixa:hover{transform:none}
.pj-circ img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;image-rendering:pixelated}
.pj-circ .pj-ini{display:grid;place-items:center;width:64%;height:64%;filter:drop-shadow(0 1px 2px #000)}
.pj-circ .pj-ini svg{width:100%;height:100%}
.pj-circ .pj-k{position:absolute;bottom:1px;right:3px;z-index:1;font:700 9px/1 "Cinzel",Georgia,serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}
.pj-attrs{list-style:none;margin:10px 0 0;padding:0;font:400 13px/1.5 Georgia,serif;color:#3a2614}
.pj-attrs li{display:flex;gap:6px}
.pj-attrs li::before{content:"•";color:#8f2a1c}
.pj-du{margin-top:12px;display:flex;align-items:center;gap:8px;font:400 11px/1 Georgia,serif;color:#5b4128}
.pj-du i{flex:1;height:7px;border-radius:3px;background:#b79c6c;border:1px solid #6b4a2a;overflow:hidden}
.pj-du i b{display:block;height:100%;background:#4f7a35}
.pj-tip{position:fixed;z-index:70;max-width:240px;padding:8px 10px;border-radius:6px;pointer-events:none;color:#3a2614;font:400 12px/1.4 Georgia,serif;display:none;
  background:#e3d0a6;border:2px solid #6b4a2a;box-shadow:0 6px 18px rgba(0,0,0,.6)}
.pj-tip b{display:block;font:700 13px/1.2 "Cinzel",Georgia,serif;color:#2a170a}
.pj-tip small{display:block;margin:1px 0 4px;color:#8f2a1c;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.pj-sec{margin-top:10px;padding-top:8px;border-top:1px solid rgba(90,60,30,.4)}
.pj-sec h4{margin:0 0 4px;font:700 10px/1 "Cinzel",Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#7a2a18}
.pj-attrs .pj-d{margin-left:auto;font-weight:700}
.pj-up{color:#2f6b1f}.pj-dn{color:#9a2a1a}.pj-eq{color:#6b5a40}
.pj-af{color:#4a3a8a;font-style:italic}
.pj-gem{font:400 12px/1.5 Georgia,serif}.pj-gem.vazio{color:#7a6448;font-style:italic}
.pj-set{font:400 12px/1.45 Georgia,serif;color:#6b5a40}.pj-set.on{color:#2f6b1f;font-weight:700}
.pj-linha{display:flex;justify-content:space-between;font:400 13px/1.5 Georgia,serif}
.pj-excl{margin:4px 0 0;font:700 11px/1.3 Georgia,serif;color:#9a2a1a}
.pj-nota{margin:3px 0 0;font:italic 400 11px/1.35 Georgia,serif;color:#6b5a40}
.pj-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.pj-acts .pj-btn{margin-top:0;flex:1 1 auto}
.pj-desc{margin:8px 0 0;font:italic 400 12px/1.4 Georgia,serif;color:#5b4128}
@media (pointer:coarse){.pj-circ{width:60px;height:60px}.pj-btn{min-height:44px}.pj-x{width:44px;height:44px}}
@media (prefers-reduced-motion:reduce){.pj-circ{transition:none}}
`;

export function mountPecaJanela(opts: PecaJanelaOpts): PecaJanela {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  const back = document.createElement("div");
  back.className = "pj-back";
  const card = document.createElement("div");
  card.className = "pj-card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  back.append(card);
  const tip = document.createElement("div");
  tip.className = "pj-tip";
  document.body.append(back, tip);

  let get: (() => PecaJanelaDados | null) | null = null;
  let confirma = -1; // índice da ação que espera o segundo toque

  const esconderTip = () => { tip.style.display = "none"; };
  const mostrarTip = (el: HTMLElement, nome: string, tipo: string, linhas: string[], desc: string) => {
    tip.replaceChildren();
    const b = document.createElement("b"); b.textContent = nome;
    const sm = document.createElement("small"); sm.textContent = tipo;
    tip.append(b, sm);
    for (const l of linhas) { const p = document.createElement("div"); p.textContent = l; p.style.color = "#3a2614"; tip.append(p); }
    if (desc) { const p = document.createElement("div"); p.textContent = desc; p.style.cssText = "margin-top:4px;color:#4f5a2a;font-style:italic"; tip.append(p); }
    tip.style.display = "block";
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
    const acima = r.top - h - 8;
    tip.style.top = `${acima >= 6 ? acima : Math.min(innerHeight - h - 6, r.bottom + 8)}px`;
  };

  /** círculo de uma skill: arte da HUD se existir; senão a inicial como placeholder (a arte entra depois sem mexer aqui) */
  function circulo(cls: CharClass, key: string, tecla: string, on: boolean, fixa: boolean, prov: boolean, escolher?: () => void): HTMLButtonElement {
    const def = classAction(cls, key as never);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pj-circ" + (on ? " on" : "") + (fixa ? " fixa" : "");
    b.setAttribute("aria-label", def.name);
    b.setAttribute("aria-pressed", String(on));
    const ini = document.createElement("span"); ini.className = "pj-ini"; ini.innerHTML = skillIconeSvg(def.name); // mesmo ícone da HUD (skill-art.ts); a arte final, se houver, cobre este desenho
    b.append(ini);
    const src = skillImage(def.name);
    if (src) {
      const img = document.createElement("img"); img.src = src; img.alt = ""; img.draggable = false;
      img.onerror = () => img.remove();
      b.append(img);
    }
    const k = document.createElement("span"); k.className = "pj-k"; k.textContent = tecla; b.append(k);
    const t = skillTooltip(def, CLASS_DEFS[cls].resource.name);
    const mostrar = () => mostrarTip(b, def.name + (prov ? " (provisória)" : ""), t.type, t.stats, t.desc);
    b.addEventListener("mouseenter", mostrar);
    b.addEventListener("focus", mostrar);
    b.addEventListener("mouseleave", esconderTip);
    b.addEventListener("blur", esconderTip);
    // toque: segurar (0,4 s) mostra a dica sem trocar a skill; toque curto troca
    let timer = 0, longo = false;
    b.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      longo = false; clearTimeout(timer);
      timer = window.setTimeout(() => { longo = true; mostrar(); }, 400);
    });
    const soltar = () => { clearTimeout(timer); };
    b.addEventListener("pointerup", soltar); b.addEventListener("pointercancel", soltar); b.addEventListener("pointermove", () => { if (!longo) soltar(); });
    b.addEventListener("click", (e) => {
      if (longo) { longo = false; e.preventDefault(); return; }
      if (!fixa && !on) escolher?.();
    });
    return b;
  }

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, txt?: string) => { const n = document.createElement(tag); n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  const secao = (titulo: string) => { const s = el("div", "pj-sec"); s.append(el("h4", "", titulo)); card.append(s); return s; };

  function render() {
    const d = get?.();
    if (!d) { fechar(); return; }
    esconderTip();
    const minha = opts.getClass();
    const { def } = d;
    const dono = classeDoItem(def);
    const outraClasse = !!dono && dono !== minha;
    card.replaceChildren();
    card.style.setProperty("--rc", RARITY_COLOR[def.rarity]);
    card.setAttribute("aria-label", def.name);

    const x = el("button", "pj-x"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = "&times;"; x.onclick = fechar;

    // cabeçalho
    const head = el("div", "pj-head");
    const ico = el("div", "pj-ico"); ico.innerHTML = d.iconHtml; // html fixo do próprio código (ícone do item)
    const info = el("div", "");
    info.append(el("h3", "pj-nome", def.name + (d.rf ? ` +${d.rf}` : "") + ((d.qty ?? 1) > 1 ? ` ×${d.qty}` : "")));
    const tipo = def.tool ? "Ferramenta" : def.kind === "material" ? "Material" : def.kind === "potion" ? "Poção" : EQUIP_SLOT_NAME[def.kind as EquipSlot] ?? "";
    const sub = el("p", "pj-sub", `${RARITY_NAME[def.rarity]}${tipo ? ` · ${tipo}` : ""}${def.hands ? ` · ${def.hands === 2 ? "duas mãos" : "uma mão"}` : ""}${d.s ? " · equipado" : ""}`);
    info.append(sub);
    if (outraClasse) info.append(el("p", "pj-excl", `Exclusivo: ${CLASS_DEFS[dono!].name}`));
    else if (def.minLevel > opts.getLevel() && !d.s) info.append(el("p", "pj-excl", `Requer nível ${def.minLevel}`));
    head.append(ico, info);
    card.append(x, head);

    // skills da peça (de outra classe: só para consulta, sem trocar)
    const cls = dono ?? minha;
    let circs: HTMLElement[] = [];
    if (def.kind === "weapon") {
      const w = armaDaClasse(def.id, cls), op = w ? ARMA_E[w] : null;
      if (op) circs = [circulo(cls, op.skill, SLOT_TECLA.e, !outraClasse, true, !!op.todo2b)];
    } else if (def.kind === "helmet" || def.kind === "armor" || def.kind === "boots") {
      const slot: SlotPeca = PECA_SLOT[def.kind];
      if (pecaValidaParaSlot(def.id, cls, slot)) {
        const esc = limparEscolhasPeca(d.esc)[slot] ?? 0;
        const pode = !!d.s && !outraClasse; // só a peça vestida troca a skill do espaço
        circs = opcoesDaPeca(cls, slot, def.id).map((o, i) => {
          const c = circulo(cls, o.skill, SLOT_TECLA[slot], !outraClasse && i === esc, !pode, !!o.todo2b, () => opts.escolher(slot, i));
          if (outraClasse) c.classList.add("consulta");
          return c;
        });
      }
    }
    if (circs.length) {
      const row = el("div", "pj-skills"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Habilidades da peça");
      row.append(...circs);
      card.append(row);
      if (outraClasse) card.append(el("p", "pj-nota", "Skills de outra classe: só para consulta."));
    }

    // atributos (comparados com o equipado) e afixos
    const linhas = linhasAtributo(def, d.cmp);
    if (linhas.length || d.af?.length || def.heal) {
      const sec = secao(d.cmp && d.cmp.id !== def.id ? `Atributos · vs. ${d.cmp.name}` : "Atributos");
      const ul = el("ul", "pj-attrs");
      for (const l of linhas) {
        const li = el("li", "", l.text);
        if (l.dif) li.append(el("span", `pj-d pj-${l.tom}`, l.dif));
        ul.append(li);
      }
      if (def.heal) ul.append(el("li", "", `Cura ${def.heal} de vida`));
      for (const a of d.af ?? []) ul.append(el("li", "pj-af", afixoLinha(a, def.rarity)));
      sec.append(ul);
    }
    if (def.wtype && WEAPON_TYPES[def.wtype]) card.append(el("p", "pj-nota", `Tipo: ${WEAPON_TYPES[def.wtype].name}`));

    // gemas
    const espacos = espacosDe(def.kind, def.rarity);
    if (espacos > 0) {
      const sec = secao("Gemas");
      for (let i = 0; i < espacos; i++) {
        const g = GEMA_BY_ID[d.gm?.[i] ?? ""];
        sec.append(el("div", g ? "pj-gem" : "pj-gem vazio", g ? `◆ ${g.nome} (+${g.valor}${g.stat === "dmgPct" ? "% de dano" : " de vida"})` : "◇ Espaço vazio"));
      }
    }

    // conjunto
    const sd = setDaPeca(def.id);
    if (sd) {
      const st = setAtivo(d.equip, sd.classe);
      const n = st && st.set.id === sd.id ? st.n : 0;
      const sec = secao(`${sd.nome} (${n}/3)`);
      for (const [k, b] of [[2, sd.b2], [3, sd.b3]] as const) {
        const on = !!st && st.set.id === sd.id && st.bonus === b;
        sec.append(el("div", on ? "pj-set on" : "pj-set", `${on ? "▸ " : ""}${k} peças: ${setBonusLinhas(b).join(", ")}`));
      }
    }

    // poder total e durabilidade
    if (d.poder || temDurabilidade(def.kind)) {
      const sec = el("div", "pj-sec"); card.append(sec);
      if (d.poder) {
        const r = el("div", "pj-linha"); r.append(el("span", "", "Poder total"));
        const v = d.poder.delta;
        r.append(el("b", v > 0 ? "pj-up" : v < 0 ? "pj-dn" : "pj-eq", v ? `${d.poder.now} → ${d.poder.now + v}` : `${d.poder.now} (=)`));
        sec.append(r);
      }
      if (temDurabilidade(def.kind)) {
        const v = duValido(d.du), e = estadoDu(v);
        const du = el("div", "pj-du");
        const lb = el("span", "", e === "quebrado" ? "Quebrado: sem bônus até consertar" : `Durabilidade: ${v}%`);
        if (e !== "ok") lb.style.color = COR_DU[e];
        const bar = el("i", ""), fill = el("b", "");
        fill.style.width = `${v}%`; if (e !== "ok") fill.style.background = COR_DU[e];
        bar.append(fill); du.append(lb, bar);
        sec.append(du);
      }
    }
    if (def.desc && !circs.length && !linhas.length) card.append(el("p", "pj-desc", def.desc));

    // ações
    if (d.acoes.length) {
      const acts = el("div", "pj-acts");
      d.acoes.forEach((a, k) => {
        const b = el("button", "pj-btn" + (a.perigo ? " perigo" : ""), confirma === k && a.confirmar ? a.confirmar : a.label);
        b.type = "button";
        b.onclick = () => {
          if (a.confirmar && confirma !== k) { confirma = k; render(); return; }
          confirma = -1; fechar(); a.fn();
        };
        acts.append(b);
      });
      card.append(acts);
    }
  }

  function fechar() { back.classList.remove("open"); esconderTip(); get = null; confirma = -1; }
  back.onclick = (e) => { if (e.target === back) fechar(); };
  // captura: ESC fecha só esta janela (a mochila continua aberta)
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && back.classList.contains("open")) { e.stopImmediatePropagation(); e.preventDefault(); fechar(); }
  }, true);

  return {
    abrir(g) { get = g; confirma = -1; back.classList.add("open"); render(); card.querySelector<HTMLElement>(".pj-circ.on:not(.fixa), .pj-btn")?.focus({ preventScroll: true }); esconderTip(); },
    atualizar() { if (back.classList.contains("open")) render(); },
    fechar,
    aberta: () => back.classList.contains("open"),
  };
}
