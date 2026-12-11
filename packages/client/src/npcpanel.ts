/**
 * Janela de ofício dos NPCs (padrão reaproveitável): cabeçalho com o retrato e a fala do NPC, serviços na coluna da
 * esquerda, escolha no meio e "bancada" (prévia, custo e botão de ação) à direita. Só apresentação: quem usa decide o
 * conteúdo e envia os pedidos ao servidor. Outro NPC troca o retrato, a fala, os serviços e, se quiser, as variáveis de cor.
 */
const CSS = `
.np{--bg:#e8d5ab;--bg2:#dcc491;--card:#f4e6c4;--line:#8a6a3c;--tx:#2f1f0e;--mut:#6f5331;--ac:#8f321a;--ac-tx:#f8e7bf;--ok:#2f6b24;--no:#a32414;--wood:#4a2e1a;--wood2:#2a1b10;--brass:#c9a45c;
  box-sizing:border-box;width:min(900px,100%);height:min(600px,100%);display:flex;flex-direction:column;overflow:hidden;color:var(--tx);font:400 13px/1.35 Georgia,serif;
  background:var(--wood);border:6px solid var(--wood);border-radius:6px;box-shadow:0 0 0 3px var(--wood2),0 20px 60px #000a}
.np *{box-sizing:border-box}
.np img{image-rendering:pixelated;object-fit:contain}
.np button{font-family:inherit;touch-action:manipulation;cursor:pointer}
.np button:disabled{cursor:default}
.np button:focus-visible{outline:3px solid #fff2c0;outline-offset:-3px}
.np-hd{flex:none;display:flex;align-items:center;gap:12px;padding:6px 10px;background:repeating-linear-gradient(0deg,#4a2e1a 0 13px,#432916 13px 14px);border-bottom:3px solid var(--brass)}
.np-face{flex:none;width:76px;height:76px;overflow:hidden;position:relative;background:var(--wood2);border:2px solid var(--brass);border-radius:4px}
.np-face i{position:absolute;left:-12px;top:-16px;width:96px;height:96px;image-rendering:pixelated;background:0 0/960px auto no-repeat;animation:np-idle 1.2s steps(8) infinite}
@keyframes np-idle{to{background-position:-768px 0}}
@media (prefers-reduced-motion:reduce){.np-face i{animation:none}}
.np-who{flex:1;min-width:0}
.np-who h2{margin:0;font:700 18px/1.2 "Cinzel",Georgia,serif;letter-spacing:.08em;color:#f4e6b8;text-shadow:0 2px 0 #000}
.np-say{display:inline-block;margin:4px 0 0;padding:3px 10px;border-radius:3px;border:1px solid var(--line);background:var(--card);font-style:italic}
.np-coins{display:flex;gap:6px}
.np-coins span{display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:3px;border:1px solid var(--brass);background:var(--wood2);color:#f4e6b8;font:700 13px/1 "Cinzel",Georgia,serif}
.np-coins img{width:20px;height:20px}
.np-x{flex:none;width:44px;height:44px;border-radius:4px;border:2px solid var(--brass);background:var(--wood2);color:#f4e6b8;font-size:22px;line-height:1}
.np-main{flex:1;min-height:0;display:flex}
.np-rail{flex:none;width:132px;display:flex;flex-direction:column;gap:3px;padding:6px 0 6px 6px;overflow-y:auto}
.np-rail button{flex:1;min-height:44px;max-height:84px;display:flex;align-items:center;gap:6px;padding:0 6px;border:0;border-radius:4px 0 0 4px;background:#5c3b22;color:#f4e6b8;font:700 12px/1.1 "Cinzel",Georgia,serif;text-align:left}
.np-rail img{flex:none;width:30px;height:30px}
.np-rail button[aria-selected=true]{background:var(--bg);color:var(--tx);box-shadow:inset 4px 0 0 var(--ac)}
.np-body{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) 300px;grid-template-rows:minmax(0,1fr);background:var(--bg) radial-gradient(#8a6a3c14 1px,transparent 1.5px) 0 0/7px 7px}
.np-pick{overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:10px 12px}
.np-side{display:flex;flex-direction:column;min-height:0;border-left:2px solid var(--line);background:var(--bg2) radial-gradient(#8a6a3c14 1px,transparent 1.5px) 0 0/7px 7px}
.np-bench{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px}
.np-act{flex:none;display:flex;flex-direction:column;gap:6px;padding:8px 10px;background:var(--wood);border-top:3px solid var(--brass);color:#e8d5ab}
.np-act p{margin:0;font-size:11.5px;line-height:1.35}
.np-act p.bad{color:#ffb4a4}
.np h3{display:flex;align-items:center;gap:8px;margin:2px 0 8px;font:700 12px/1.3 "Cinzel",Georgia,serif;letter-spacing:.04em;color:var(--mut)}
.np h3:after{content:"";flex:1;min-width:8px;height:2px;background:linear-gradient(90deg,var(--line),transparent)}
.np-bench h3{margin-top:10px}
.np-chips{display:flex;margin-bottom:10px;border-bottom:2px solid var(--line)}
.np-chips button{flex:1;min-width:0;min-height:44px;padding:0 4px;border:0;border-radius:4px 4px 0 0;background:transparent;color:var(--mut);font:700 12px/1.15 "Cinzel",Georgia,serif}
.np-chips button[aria-pressed=true]{background:var(--ac);color:var(--ac-tx)}
.np-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-bottom:12px}
.np-it,.np-rar button,.np-mat{border:1px solid var(--line);border-radius:3px;background:var(--card);color:var(--tx);box-shadow:inset 0 0 0 2px #fff6,0 2px 0 #8a6a3c66}
.np-it{position:relative;min-width:0;min-height:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 4px;font:700 11.5px/1.2 Georgia,serif;text-align:center}
.np-it img{width:56px;height:56px}
.np-it .np-tag{position:absolute;top:3px;right:3px;padding:1px 5px;border-radius:2px;background:var(--wood);color:#f4e6b8;font-size:10px}
.np-it[aria-pressed=true]{border:2px solid var(--ac);background:#fff4d6;box-shadow:0 0 0 2px var(--brass),0 3px 0 #0003}
.np-it:disabled{opacity:.4}
.np-rar{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:5px;margin-bottom:6px}
.np-rar button{min-width:0;min-height:48px;padding:2px 0;font-size:11px}
.np-rar button:before{content:"";display:block;width:12px;height:12px;margin:2px auto 5px;transform:rotate(45deg);background:var(--r);border:2px solid var(--wood2);box-shadow:inset 3px 3px 0 #fff7}
.np-rar button[aria-pressed=true]{border:2px solid var(--ac);background:#fff4d6;font-weight:700;box-shadow:0 0 0 2px var(--brass)}
.np-show{display:flex;gap:10px;align-items:center;padding:8px;border:1px solid var(--line);border-radius:3px;background:var(--card);box-shadow:inset 0 0 0 2px #fff6}
.np-frame{--r:#f2f2f2;flex:none;width:88px;height:88px;display:grid;place-items:center;border:3px solid var(--wood);background:radial-gradient(circle,color-mix(in srgb,var(--r) 40%,#3b2918),#1f140b 75%)}
.np-frame img{width:68px;height:68px}
.np-show b{display:block;font:700 14px/1.25 "Cinzel",Georgia,serif}
.np-show small{display:block;margin-top:2px;font-size:11.5px;color:var(--mut)}
.np-mats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.np-mat{display:flex;align-items:center;gap:7px;min-height:52px;padding:4px 6px;border-left:5px solid var(--ok);text-align:left;font-size:11.5px;line-height:1.2}
.np-mat.no{border-left-color:var(--no);background:#f2d9bd}
.np-mat[aria-pressed=true]{outline:2px solid var(--brass)}
.np-mat img{flex:none;width:32px;height:32px}
.np-mat span{min-width:0}
.np-mat b{display:block;font-size:14px;color:var(--ok)}
.np-mat.no b{color:var(--no)}
.np-box{padding:6px 8px;border:1px solid var(--line);border-radius:3px;background:var(--card)}
.np-box>b{font:700 12px/1.3 "Cinzel",Georgia,serif}
.np-src{display:flex;align-items:center;gap:8px;min-height:36px;margin-top:3px;border-top:1px dotted var(--line)}
.np-src>img{flex:none;width:28px;height:28px;margin:0 8px}
.np-mob{flex:none;position:relative;width:44px;height:44px;overflow:hidden}
.np-mob i{position:absolute;left:-10px;top:-12px;width:64px;height:64px;image-rendering:pixelated;background:0 0 no-repeat}
.np-slots{display:flex;justify-content:center;gap:8px;margin:4px 0 8px}
.np-slot{width:68px;height:68px;display:grid;place-items:center;padding:0;border:2px solid var(--line);border-radius:3px;background:#3b291822;color:var(--mut);box-shadow:inset 0 3px 6px #0003;font-size:11px}
.np-slot img{width:52px;height:52px}
.np-arrow{width:0;height:0;margin:6px auto;border:9px solid transparent;border-top-color:var(--ac);border-bottom:0}
.np-bar{height:14px;margin:6px 0;border-radius:2px;background:#0004;overflow:hidden}
.np-bar i{display:block;height:100%;background:var(--ac)}
.np-go{width:100%;min-height:48px;padding:4px 8px;border:2px solid var(--brass);border-radius:4px;background:var(--ac);color:var(--ac-tx);font:700 15px/1.2 "Cinzel",Georgia,serif;letter-spacing:.08em;box-shadow:inset 0 2px 0 #fff3,0 3px 0 #0007}
.np-go.alt{min-height:44px;font-size:12px;background:#5c3b22}
.np-go:disabled{background:#5c3b22;border-color:var(--line);color:#d9bf8e}
.np-empty{margin:0;padding:18px 8px;text-align:center;color:var(--mut)}
/* lista de linhas (listagens, vendas, missões) */
.np-list{display:flex;flex-direction:column;gap:6px;margin-bottom:10px}
.np-row{flex:none;display:flex;align-items:center;gap:8px;width:100%;min-height:56px;padding:5px 8px;border:1px solid var(--line);border-left:5px solid var(--r,var(--line));border-radius:3px;background:var(--card);color:var(--tx);text-align:left;box-shadow:inset 0 0 0 2px #fff6}
.np-row[aria-pressed=true]{border-color:var(--ac);border-left-color:var(--r,var(--ac));background:#fff4d6;box-shadow:0 0 0 2px var(--brass)}
.np-row>img{flex:none;width:40px;height:40px}
.np-row>span:not(.np-end){flex:1;min-width:0}
.np-row b{display:block;font:700 12.5px/1.25 "Cinzel",Georgia,serif}
.np-row small{display:block;font-size:11px;color:var(--mut)}
.np-end{flex:none;display:flex;align-items:center;gap:4px;font:700 13px/1 "Cinzel",Georgia,serif;white-space:nowrap}
.np-end img{width:18px;height:18px}
.np-end.no{color:var(--no)}
.np input,.np select{min-width:0;min-height:44px;padding:0 8px;border:1px solid var(--line);border-radius:3px;background:#fff8e6;color:var(--tx);font:700 16px/1 Georgia,serif}
.np select{font-size:13px}
.np input:focus-visible,.np select:focus-visible{outline:3px solid var(--brass)}
.np-fields{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.np-fields>*{flex:1 1 110px}
.np-fields label{display:flex;flex-direction:column;gap:2px;font:700 11px/1.2 "Cinzel",Georgia,serif;color:var(--mut)}
.np-text{margin:6px 0;font-size:13px;line-height:1.45}
.np-fala{position:relative;padding:16px 18px 18px;margin-bottom:12px;border:3px solid var(--brass);border-radius:6px;background:#fff4d6;box-shadow:inset 0 0 0 2px var(--line),0 3px 0 #0003;animation:np-fala-in .35s ease-out}
.np-fala>b{display:inline-block;font:700 17px/1.2 "Cinzel",Georgia,serif;letter-spacing:.06em;color:var(--ac)}
.np-fala-n{float:right;padding:2px 10px;border-radius:10px;background:var(--wood);color:#f4e6b8;font:700 12px/1.6 "Cinzel",Georgia,serif;letter-spacing:.05em}
.np-fala .np-text{clear:both;margin:12px 0 0;font:italic 20px/1.55 Georgia,serif;color:var(--tx)}
.np-body:has(.np-conversa){grid-template-columns:minmax(0,.8fr) minmax(0,1.5fr)}
.np-conversa>h3,.np-conversa>.np-box:not(.np-fala),.np-conversa>.np-text{opacity:.7;font-size:12px}
.np-conversa>.np-text{font-size:12px}
@keyframes np-fala-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.np-fala{animation:none}}
@media (max-width:620px){.np-fala{padding:12px 12px 14px}.np-fala .np-text{font-size:18px}.np-fala>b{font-size:15px}}
.np-btns{display:flex;gap:6px}
.np-btns>*{flex:1}
.np-act p.ok{color:#c4f0a8}
.qst-back:has(>.np){padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left));height:var(--vh,100dvh);bottom:auto;box-sizing:border-box}
/* celular deitado: cabeçalho baixo, trilho só com ícone e rótulo curto */
@media (max-height:500px){
  .np{height:100%;border-width:3px}
  .np-hd{padding:2px 8px;gap:8px}
  .np-face{width:46px;height:46px}.np-face i{left:-8px;top:-10px;transform:scale(.6);transform-origin:0 0}
  .np-who h2{font-size:14px}.np-say{display:none}
  .np-rail{width:70px;gap:2px;padding:3px 0 3px 3px}
  .np-rail button{flex-direction:column;justify-content:center;gap:0;padding:0;font-size:8.5px;text-align:center}
  .np-rail img{width:24px;height:24px}
  .np-body{grid-template-columns:minmax(0,1fr) 270px}
  .np-pick{padding:6px 8px}.np-pick h3{margin:0 0 6px}
  .np-chips{margin-bottom:6px}.np-chips button{font-size:10px}
  .np-grid{margin-bottom:6px;gap:6px}.np-it{min-height:84px;font-size:10.5px}.np-it img{width:42px;height:42px}
  .np-rar{gap:3px}.np-rar button{min-height:44px;font-size:9px}
  .np-bench{padding:6px}.np-bench h3{margin:6px 0 4px}
  .np-frame{width:56px;height:56px}.np-frame img{width:44px;height:44px}
  .np-mat{min-height:44px;gap:4px;padding:2px 4px;font-size:10.5px}.np-mat img{width:24px;height:24px}.np-mat b{font-size:12px}
  .np-act{padding:5px 8px;gap:4px}.np-act p{font-size:10.5px}.np-go{min-height:44px;font-size:13px}
}
/* celular em pé: serviços em fileira, escolha e bancada num só rolamento, ação presa embaixo */
@media (max-width:620px){
  .np{height:100%;border-width:3px}
  .np-say{display:none}.np-face{width:46px;height:46px}.np-face i{left:-8px;top:-10px;transform:scale(.6);transform-origin:0 0}
  .np-who h2{font-size:13px}.np-coins{flex-direction:column;gap:2px}.np-coins span{padding:2px 6px;font-size:11px}.np-coins img{width:14px;height:14px}
  .np-main{flex-direction:column}
  .np-rail{width:auto;flex-direction:row;gap:2px;padding:3px 3px 0;overflow:visible}
  .np-rail button{min-width:0;flex-direction:column;justify-content:center;gap:0;padding:2px 0;border-radius:4px 4px 0 0;font-size:8px;text-align:center}
  .np-rail img{width:24px;height:24px}
  .np-body{display:block;min-height:0;overflow-y:auto}
  .np-pick,.np-bench{overflow:visible}
  .np-side{display:contents}
  .np-bench{border-top:2px solid var(--line);background:var(--bg2)}
  .np-act:empty{display:none}
  .np-act{position:sticky;bottom:0}
}
`;

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export function img(src: string): HTMLImageElement {
  const i = el("img");
  i.src = src;
  i.alt = "";
  i.draggable = false;
  i.onerror = () => { i.style.visibility = "hidden"; };
  return i;
}

export function button(cls: string, text: string, onClick: () => void, enabled = true): HTMLButtonElement {
  const b = el("button", cls, text);
  b.type = "button";
  b.disabled = !enabled;
  b.onclick = onClick;
  return b;
}

export const title = (text: string) => el("h3", "", text);
export const empty = (text: string) => el("p", "np-empty", text);

export const num = (n: number) => n.toLocaleString("pt-BR");

/** linha de lista selecionável; `end` é o canto direito (preço, estado) */
export function row(o: { icon?: string; name: string; color?: string; lines?: string[]; end?: HTMLElement; selected?: boolean; onClick: () => void }): HTMLButtonElement {
  const b = button("np-row", "", o.onClick);
  b.setAttribute("aria-pressed", String(!!o.selected));
  if (o.color) b.style.setProperty("--r", o.color);
  const t = el("span");
  t.append(el("b", "", o.name), ...(o.lines ?? []).map((l) => el("small", "", l)));
  if (o.icon) b.append(img(o.icon));
  b.append(t);
  if (o.end) b.append(o.end);
  return b;
}

export const list = (rows: HTMLElement[]) => {
  const w = el("div", "np-list");
  w.append(...rows);
  return w;
};

/** valor com o ícone da moeda */
export function money(icon: string, value: number, missing = false): HTMLElement {
  const s = el("span", "np-end" + (missing ? " no" : ""));
  s.append(img(icon), document.createTextNode(num(value)));
  return s;
}

/** abas pequenas no topo da escolha */
export function chips<T extends string>(options: [T, string][], current: T, pick: (v: T) => void): HTMLElement {
  const w = el("div", "np-chips");
  for (const [v, label] of options) {
    const b = button("", label, () => pick(v));
    b.setAttribute("aria-pressed", String(v === current));
    w.append(b);
  }
  return w;
}

/** cartão de item da grade de escolha */
export function itemCard(o: { icon: string; name: string; color?: string; tag?: string; selected?: boolean; enabled?: boolean; onClick: () => void }): HTMLButtonElement {
  const b = button("np-it", "", o.onClick, o.enabled ?? true);
  b.setAttribute("aria-pressed", String(!!o.selected));
  const name = el("span", "", o.name);
  if (o.color && o.selected) b.style.borderColor = o.color;
  if (o.tag) b.append(el("span", "np-tag", o.tag));
  b.append(img(o.icon), name);
  return b;
}

export const grid = (cards: HTMLElement[]) => {
  const g = el("div", "np-grid");
  g.append(...cards);
  return g;
};

/** prévia grande do item escolhido; `color` é a cor da raridade (moldura) */
export function preview(icon: string, name: string, lines: string[], color: string): HTMLElement {
  const w = el("div", "np-show");
  const frame = el("span", "np-frame");
  frame.style.setProperty("--r", color);
  frame.append(img(icon));
  const t = el("div");
  t.append(el("b", "", name), ...lines.map((l) => el("small", "", l)));
  w.append(frame, t);
  return w;
}

/** bloco de custo/ganho: ícone, nome e quantidade; `missing` pinta de vermelho */
export function matTile(o: { icon: string; name: string; qty: string; missing?: boolean; selected?: boolean; onClick?: () => void }): HTMLElement {
  const w = o.onClick ? button("np-mat", "", o.onClick) : el("div", "np-mat");
  if (o.missing) w.classList.add("no");
  if (o.onClick) w.setAttribute("aria-pressed", String(!!o.selected));
  const t = el("span", "", o.name);
  t.append(el("b", "", o.qty));
  w.append(img(o.icon), t);
  return w;
}

export const mats = (tiles: HTMLElement[]) => {
  const w = el("div", "np-mats");
  w.append(...tiles);
  return w;
};

export interface NpcPanelConfig {
  name: string; // "Brasa, a Ferreira"
  say: string; // fala do serviço atual
  portrait?: string; // atlas do NPC (quadros de 64 px, 10 por linha)
  services: { id: string; label: string; icon: string }[];
  current: string;
  coins: { icon: string; value: string; label: string }[];
  onService(id: string): void;
  onClose(): void;
}

export interface NpcPanel { pick: HTMLElement; bench: HTMLElement; act: HTMLElement; restoreScroll(): void }

let styled = false;

export const ABA_MISSOES = { id: "quest", label: "Missões", icon: "/assets/items/item_mat_essencia_arcana.png" };
const voltaMissoes = new WeakMap<HTMLElement, () => void>();

/** NPC com missão: a loja dele (neste `card`) ganha a aba "Missões" para voltar. Sem `abrir`, a aba some. */
export function setVoltaMissoes(card: HTMLElement, abrir?: () => void) {
  if (abrir) voltaMissoes.set(card, abrir); else voltaMissoes.delete(card);
}

/** Monta a janela dentro de `card` (substitui o conteúdo) e devolve as três áreas. Chame restoreScroll() depois de preencher. */
export function mountNpcPanel(card: HTMLElement, cfg: NpcPanelConfig): NpcPanel {
  if (!styled) {
    const style = el("style");
    style.textContent = CSS;
    document.head.append(style);
    styled = true;
  }
  // refazer a janela a cada clique não pode jogar a rolagem para o topo (só quando muda de serviço)
  const same = card.dataset.service === cfg.current;
  const scrolls = [".np-pick", ".np-bench", ".np-body"].map((s) => [s, same ? card.querySelector(s)?.scrollTop ?? 0 : 0] as const);
  card.dataset.service = cfg.current;
  card.className = "np";
  card.setAttribute("aria-label", cfg.name);

  const hd = el("div", "np-hd");
  const who = el("div", "np-who");
  who.append(el("h2", "", cfg.name), el("p", "np-say", `“${cfg.say}”`));
  const coins = el("div", "np-coins");
  for (const c of cfg.coins) {
    const s = el("span");
    s.title = c.label;
    s.append(img(c.icon), document.createTextNode(c.value));
    coins.append(s);
  }
  const x = button("np-x", "×", cfg.onClose);
  x.setAttribute("aria-label", "Fechar");
  if (cfg.portrait) {
    const face = el("div", "np-face");
    const sprite = el("i");
    sprite.style.backgroundImage = `url(${cfg.portrait})`;
    face.append(sprite);
    hd.append(face);
  }
  hd.append(who, coins, x);

  const main = el("div", "np-main");
  const rail = el("div", "np-rail");
  rail.setAttribute("role", "tablist");
  const volta = voltaMissoes.get(card);
  for (const s of volta ? [ABA_MISSOES, ...cfg.services] : cfg.services) {
    const b = button("", "", () => (volta && s === ABA_MISSOES ? volta() : cfg.onService(s.id)));
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(s.id === cfg.current));
    b.append(img(s.icon), el("span", "", s.label));
    rail.append(b);
  }
  const body = el("div", "np-body");
  const pick = el("div", "np-pick");
  const side = el("div", "np-side");
  const bench = el("div", "np-bench");
  const act = el("div", "np-act");
  side.append(bench, act);
  body.append(pick, side);
  main.append(rail, body);
  card.replaceChildren(hd, main);

  return { pick, bench, act, restoreScroll: () => { for (const [s, top] of scrolls) { const e = card.querySelector(s); if (e) e.scrollTop = top; } } };
}

/** devolve o `card` ao estado comum (outra janela vai usá-lo) */
export function unmountNpcPanel(card: HTMLElement, className: string) {
  card.className = className;
  card.removeAttribute("aria-label");
  delete card.dataset.service;
}
