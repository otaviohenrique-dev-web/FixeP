/**
 * Janela da peça equipada (clique numa peça no boneco da Mochila): cabeçalho com ícone, nome e tipo; botão Desequipar;
 * skills da peça como CÍRCULOS (a escolhida acesa, as outras apagadas); atributos em lista curta; durabilidade no rodapé.
 * Nome e descrição das skills só aparecem na dica (passar o mouse ou segurar o dedo), nunca como texto fixo.
 * O servidor valida a troca (fora de combate): aqui só se envia a intenção.
 */
import { ARMA_E, CLASS_DEFS, COR_DU, EQUIP_SLOT_NAME, PECA_SLOT, RARITY_COLOR, RARITY_NAME, SLOT_TECLA, armaDaClasse, classAction, duValido, estadoDu, limparEscolhasPeca,
  opcoesDaPeca, pecaValidaParaSlot, skillTooltip, temDurabilidade, afixoLinha, type CharClass, type EquipSlot, type ItemDef, type SlotPeca } from "@frixep/shared";
import { skillImage } from "./skill-art";

export interface PecaJanelaDados {
  s: EquipSlot;
  def: ItemDef;
  rf?: number;
  af?: string[];
  du?: number;
  gm: boolean;
  /** JSON das escolhas de peça do personagem (ao vivo) */
  esc: string;
  /** html do ícone grande do item */
  iconHtml: string;
  /** linhas de atributo do item */
  stats: string[];
}
export interface PecaJanelaOpts {
  getClass(): CharClass;
  escolher(slot: SlotPeca, i: number): void;
  desequipar(s: EquipSlot): void;
  descartarGm(s: EquipSlot): void;
}
export interface PecaJanela { abrir(get: () => PecaJanelaDados | null): void; atualizar(): void; fechar(): void; aberta(): boolean }

const CSS = `
.pj-back{position:fixed;inset:0;z-index:21;display:none;align-items:center;justify-content:center;background:rgba(2,5,11,.5);padding:12px;font-family:"Cinzel",Georgia,serif}
.pj-back.open{display:flex}
.pj-card{position:relative;width:min(360px,100%);max-height:calc(100dvh - 24px);overflow:auto;padding:14px;border-radius:8px;color:#dbeaff;
  background:linear-gradient(180deg,rgba(20,34,52,.98),rgba(6,12,20,.99));border:1px solid var(--rc,rgba(255,150,70,.5));box-shadow:0 18px 50px rgba(0,0,0,.75),0 0 18px color-mix(in srgb,var(--rc,#ff9a4d) 35%,transparent),inset 0 1px 0 rgba(180,220,255,.12)}
.pj-x{position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;cursor:pointer;color:#bcd8f5;background:transparent;border:1px solid rgba(160,200,240,.3);font:700 16px/1 Georgia,serif}
.pj-x:hover,.pj-x:focus-visible,.pj-circ:focus-visible,.pj-btn:focus-visible{border-color:#ff9a4d;outline:none;color:#fff}
.pj-head{display:flex;gap:12px;align-items:flex-start;padding-right:38px}
.pj-ico{flex:none;width:76px;height:76px;border-radius:9px;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--rc) 30%,#0c1220),#05080e);border:2px solid var(--rc);box-shadow:0 0 10px var(--rc),inset 0 0 10px rgba(0,0,0,.7)}
.pj-ico .iv-ic{width:82%;height:82%;image-rendering:pixelated}
.pj-ico svg{width:60%;height:60%}
.pj-nome{margin:2px 0 3px;font:700 15px/1.2 "Cinzel",Georgia,serif;color:var(--rc)}
.pj-sub{margin:0;font:400 12px/1.35 Georgia,serif;color:#9db6cf}
.pj-btn{margin-top:8px;min-height:34px;padding:0 14px;border-radius:5px;cursor:pointer;font:700 11px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#eaf4ff;background:linear-gradient(180deg,#26384e,#121c2a);border:1px solid rgba(160,200,240,.35)}
.pj-btn:hover{border-color:#ff9a4d}
.pj-btn.perigo{color:#ffb3a6;border-color:rgba(229,48,42,.5)}
.pj-skills{display:flex;gap:10px;align-items:center;justify-content:center;margin:14px 0 4px;padding:10px 6px;border-radius:8px;background:rgba(0,0,0,.28);border:1px solid rgba(160,200,240,.12)}
.pj-circ{position:relative;width:56px;height:56px;border-radius:50%;padding:0;cursor:pointer;display:grid;place-items:center;overflow:hidden;color:#cfe0f2;
  background:radial-gradient(circle at 50% 35%,#223248,#070b12);border:2px solid rgba(160,200,240,.3);opacity:.5;filter:saturate(.6);transition:opacity .15s,transform .12s,box-shadow .15s,border-color .15s}
.pj-circ:hover{opacity:.85;transform:scale(1.06)}
.pj-circ.on{opacity:1;filter:none;border-color:#f0cf86;box-shadow:0 0 0 2px rgba(255,225,160,.3),0 0 14px rgba(255,190,100,.5)}
.pj-circ.fixa{cursor:default}
.pj-circ.fixa:hover{transform:none}
.pj-circ img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;image-rendering:pixelated}
.pj-circ .pj-ini{font:700 22px/1 "Cinzel",Georgia,serif;text-shadow:0 1px 3px #000}
.pj-circ .pj-k{position:absolute;bottom:1px;right:3px;z-index:1;font:700 9px/1 "Cinzel",Georgia,serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}
.pj-attrs{list-style:none;margin:10px 0 0;padding:0;font:400 12px/1.5 Georgia,serif;color:#b9d2ea}
.pj-attrs li{display:flex;gap:6px}
.pj-attrs li::before{content:"•";color:#c9b07a}
.pj-du{margin-top:12px;display:flex;align-items:center;gap:8px;font:400 11px/1 Georgia,serif;color:#9db6cf}
.pj-du i{flex:1;height:6px;border-radius:3px;background:#0a0f17;border:1px solid rgba(160,200,240,.2);overflow:hidden}
.pj-du i b{display:block;height:100%;background:#7dd68a}
.pj-tip{position:fixed;z-index:70;max-width:240px;padding:8px 10px;border-radius:6px;pointer-events:none;color:#dbeaff;font:400 12px/1.4 Georgia,serif;display:none;
  background:linear-gradient(180deg,rgba(14,22,34,.98),rgba(6,10,16,.98));border:1px solid #b89458;box-shadow:0 6px 18px rgba(0,0,0,.6)}
.pj-tip b{display:block;font:700 13px/1.2 "Cinzel",Georgia,serif;color:#ffd9a0}
.pj-tip small{display:block;margin:1px 0 4px;color:#e0742a;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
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
  let confirmaGm = false;

  const esconderTip = () => { tip.style.display = "none"; };
  const mostrarTip = (el: HTMLElement, nome: string, tipo: string, linhas: string[], desc: string) => {
    tip.replaceChildren();
    const b = document.createElement("b"); b.textContent = nome;
    const sm = document.createElement("small"); sm.textContent = tipo;
    tip.append(b, sm);
    for (const l of linhas) { const p = document.createElement("div"); p.textContent = l; p.style.color = "#bcd0e4"; tip.append(p); }
    if (desc) { const p = document.createElement("div"); p.textContent = desc; p.style.cssText = "margin-top:4px;color:#9fd6a8;font-style:italic"; tip.append(p); }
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
    const ini = document.createElement("span"); ini.className = "pj-ini"; ini.textContent = def.name.trim().charAt(0).toUpperCase();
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

  function render() {
    const d = get?.();
    if (!d) { fechar(); return; }
    esconderTip();
    const cls = opts.getClass();
    const { def } = d;
    card.replaceChildren();
    card.style.setProperty("--rc", RARITY_COLOR[def.rarity]);
    card.setAttribute("aria-label", def.name);

    const x = document.createElement("button");
    x.type = "button"; x.className = "pj-x"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = "&times;"; x.onclick = fechar;

    const head = document.createElement("div"); head.className = "pj-head";
    const ico = document.createElement("div"); ico.className = "pj-ico"; ico.innerHTML = d.iconHtml; // html fixo do próprio código (ícone do item)
    const info = document.createElement("div");
    const nome = document.createElement("h3"); nome.className = "pj-nome"; nome.textContent = def.name + (d.rf ? ` +${d.rf}` : "");
    const sub = document.createElement("p"); sub.className = "pj-sub";
    sub.textContent = `${RARITY_NAME[def.rarity]} · ${EQUIP_SLOT_NAME[d.s]}${def.hands ? ` · ${def.hands === 2 ? "duas mãos" : "uma mão"}` : ""}`;
    info.append(nome, sub);
    const des = document.createElement("button"); des.type = "button"; des.className = "pj-btn"; des.textContent = "Desequipar";
    des.onclick = () => { fechar(); opts.desequipar(d.s); };
    info.append(des);
    head.append(ico, info);
    card.append(x, head);

    // skills da peça
    let circs: HTMLElement[] = [];
    if (d.s === "weapon") {
      const w = armaDaClasse(def.id, cls), op = w ? ARMA_E[w] : null;
      if (op) circs = [circulo(cls, op.skill, SLOT_TECLA.e, true, true, !!op.todo2b)];
    } else if (d.s === "helmet" || d.s === "armor" || d.s === "boots") {
      const slot: SlotPeca = PECA_SLOT[d.s];
      if (pecaValidaParaSlot(def.id, cls, slot)) {
        const esc = limparEscolhasPeca(d.esc)[slot] ?? 0;
        circs = opcoesDaPeca(cls, slot).map((o, i) => circulo(cls, o.skill, SLOT_TECLA[slot], i === esc, false, !!o.todo2b, () => opts.escolher(slot, i)));
      }
    }
    if (circs.length) {
      const row = document.createElement("div"); row.className = "pj-skills"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Habilidade da peça");
      row.append(...circs);
      card.append(row);
    }

    const linhas = [...d.stats, ...(d.af ?? []).map((a) => afixoLinha(a, def.rarity))];
    if (linhas.length) {
      const ul = document.createElement("ul"); ul.className = "pj-attrs";
      for (const l of linhas) { const li = document.createElement("li"); li.textContent = l; ul.append(li); }
      card.append(ul);
    }

    if (temDurabilidade(def.kind)) {
      const v = duValido(d.du), e = estadoDu(v);
      const du = document.createElement("div"); du.className = "pj-du";
      const lb = document.createElement("span"); lb.textContent = e === "quebrado" ? "Quebrado" : `Durabilidade: ${v}%`;
      if (e !== "ok") lb.style.color = COR_DU[e];
      const bar = document.createElement("i"), fill = document.createElement("b");
      fill.style.width = `${v}%`; if (e !== "ok") fill.style.background = COR_DU[e];
      bar.append(fill); du.append(lb, bar);
      card.append(du);
    }

    if (d.gm) {
      const g = document.createElement("button"); g.type = "button"; g.className = "pj-btn perigo";
      g.textContent = confirmaGm ? "Confirmar descarte?" : "Descartar item GM";
      g.onclick = () => { if (!confirmaGm) { confirmaGm = true; render(); return; } confirmaGm = false; fechar(); opts.descartarGm(d.s); };
      card.append(g);
    }
  }

  function fechar() { back.classList.remove("open"); esconderTip(); get = null; confirmaGm = false; }
  back.onclick = (e) => { if (e.target === back) fechar(); };
  // captura: ESC fecha só esta janela (a mochila continua aberta)
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && back.classList.contains("open")) { e.stopImmediatePropagation(); e.preventDefault(); fechar(); }
  }, true);

  return {
    abrir(g) { get = g; confirmaGm = false; back.classList.add("open"); render(); card.querySelector<HTMLElement>(".pj-circ.on, .pj-btn")?.focus({ preventScroll: true }); esconderTip(); },
    atualizar() { if (back.classList.contains("open")) render(); },
    fechar,
    aberta: () => back.classList.contains("open"),
  };
}
