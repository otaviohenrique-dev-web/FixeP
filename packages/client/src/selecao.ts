import { CLASS_DEFS, type CharacterInfo } from "@frixep/shared";
import { apiUrl } from "./auth";
import { mountBackdrop } from "./login";
import { DESTAQUE_CSS, iconeClasse, mountPersonagemDestaque } from "./personagem-destaque";

/** Seleção de personagens: faixa lateral (gaveta no celular), personagem em destaque no palco, "Entrar no mundo" embaixo. */
export interface SelecaoOpts {
  lista: CharacterInfo[];
  max: number;
  onPlay(c: CharacterInfo): void;
  onAdd(): void;
  onDelete(): void;
  onLogout(): void;
}

const CSS = `${DESTAQUE_CSS}
.sl{position:absolute;inset:0;overflow:hidden}
.sl-panel{position:absolute;top:max(12px,env(safe-area-inset-top));bottom:max(12px,env(safe-area-inset-bottom));left:max(12px,env(safe-area-inset-left));width:min(290px,42vw);box-sizing:border-box;display:flex;flex-direction:column;
  background:linear-gradient(180deg,#e2d1a2,#d9c593 40%,#cdb785);border:2px solid #5b3b1e;border-top:0;border-radius:0 0 8px 8px;box-shadow:inset 0 0 0 1px rgba(255,240,200,.45),inset 0 0 30px rgba(91,59,30,.28),0 12px 36px rgba(0,0,0,.65)}
.sl-panel::before{content:"";position:absolute;left:-2px;right:-2px;top:0;height:6px;background:#8e2a1c;border:2px solid #5b3b1e;border-bottom-color:#c9962b;box-sizing:border-box}
.sl-top{padding:16px 12px 8px;text-align:center;background:linear-gradient(180deg,#3a2614,#4a3019);border-bottom:2px solid #c9962b}
.sl-logo{margin:0;font:900 30px/1 "Cinzel",Georgia,serif;letter-spacing:.07em;text-indent:.07em;color:#f3e3b8;text-shadow:0 2px 0 #1e1209}
.sl-logo b{color:#e0a63a}
.sl-title{margin:5px 0 0;font:700 12px/1 "Cinzel",Georgia,serif;letter-spacing:.3em;text-indent:.3em;text-transform:uppercase;color:#e8c878}
.sl-list{flex:1;min-height:0;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
.sl-item{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:5px;cursor:pointer;text-align:left;width:100%;font-family:inherit;color:#3a2614;background:#f1e6c4;border:1.5px solid #8a6b3a;box-shadow:inset 0 1px 0 rgba(255,250,225,.7);transition:filter .15s}
.sl-item:hover{filter:brightness(1.05)}
.sl-item[aria-checked=true]{background:#f7ecc8;border-color:#8e2a1c;box-shadow:0 0 0 2px #c9962b,inset 0 1px 0 rgba(255,250,225,.7)}
.sl-item:focus-visible,.sl-act:focus-visible,.sl-enter:focus-visible,.sl-ico:focus-visible{outline:2px solid #c9962b;outline-offset:2px}
.sl-info{min-width:0;display:flex;flex-direction:column;gap:3px}
.sl-info b{font:700 14px/1.1 "Cinzel",Georgia,serif;letter-spacing:.05em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sl-info span{font:400 12px/1.1 Georgia,serif;color:#6b5434}
.sl-add{justify-content:center;gap:8px;min-height:44px;font:700 12px/1 "Cinzel",Georgia,serif;letter-spacing:.1em;text-transform:uppercase;border-style:dashed;background:transparent;box-shadow:none}
.sl-add i{font:700 20px/1 Georgia,serif;font-style:normal}
.sl-foot{display:flex;justify-content:space-between;gap:6px;padding:8px 10px 10px;border-top:1px solid rgba(91,59,30,.4)}
.sl-act{background:none;border:0;cursor:pointer;color:#5b3b1e;font:400 12px/1 Georgia,serif;letter-spacing:.06em;text-decoration:underline;padding:8px 4px}
.sl-stage{position:absolute;top:0;bottom:calc(max(24px,env(safe-area-inset-bottom)) + 74px);left:calc(min(290px,42vw) + 24px);right:0}
.sl-name{position:absolute;left:50%;transform:translateX(-50%);top:6%;text-align:center;white-space:nowrap;color:#f3e3b8;text-shadow:0 2px 12px #000,0 0 2px #000}
.sl-name b{display:block;font:900 clamp(20px,3.4vw,36px)/1.1 "Cinzel",Georgia,serif;letter-spacing:.1em}
.sl-name span{font:400 clamp(12px,1.6vw,16px)/1.4 Georgia,serif;letter-spacing:.08em;color:#d9c593}
.sl-enter{position:absolute;left:calc(50% + (min(290px,42vw) + 24px)/2);transform:translateX(-50%);bottom:max(24px,env(safe-area-inset-bottom));min-width:min(300px,60vw);min-height:54px;padding:0 28px;cursor:pointer;border-radius:6px;
  font:900 18px/1 "Cinzel",Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#fbeed0;background:linear-gradient(180deg,#a8382a,#8e2a1c 60%,#6f1f14);border:3px solid #c9962b;box-shadow:inset 0 1px 0 rgba(255,200,170,.35),0 0 0 2px #3a1209,0 8px 24px rgba(0,0,0,.6);transition:filter .15s,transform .15s}
.sl-enter:hover{filter:brightness(1.12);transform:translateX(-50%) translateY(-2px)}
.sl-enter:disabled{opacity:.5;cursor:not-allowed}
.sl-tr{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;align-items:center;gap:10px}
.sl-ping{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:14px;background:rgba(20,12,6,.7);border:1px solid #5b3b1e;font:400 12px/1 Georgia,serif;color:#d9c593}
.sl-ping i{width:9px;height:9px;border-radius:50%;background:#777}
.sl-ping[data-q=ok] i{background:#6fbf5f}.sl-ping[data-q=mid] i{background:#d9b13f}.sl-ping[data-q=bad] i,.sl-ping[data-q=off] i{background:#c94a3a}
.sl-ico{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#d9c593;background:rgba(20,12,6,.7);border:1px solid #5b3b1e}
.sl-ico svg{width:20px;height:20px}
/* celular em pé: o painel vira uma faixa no topo (lista rolando na horizontal) e o personagem fica livre no centro */
@media (max-width:600px) and (orientation:portrait){
  .sl-panel{top:max(8px,env(safe-area-inset-top));bottom:auto;left:8px;right:8px;width:auto}
  .sl-top{display:flex;align-items:baseline;justify-content:space-between;padding:8px 12px 6px}
  .sl-logo{font-size:22px}.sl-title{margin:0;font-size:11px}
  .sl-list{flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:8px}
  .sl-item{width:auto;flex:none;min-width:150px}
  .sl-add{min-width:120px;min-height:0;padding:6px 10px}
  .sl-foot{padding:2px 10px 6px}
  .sl-tr{top:calc(max(8px,env(safe-area-inset-top)) + 150px);right:10px;gap:6px}.sl-ico{width:34px;height:34px}
  .sl-stage{left:0;top:150px;bottom:calc(max(24px,env(safe-area-inset-bottom)) + 76px)}
  .sl-name{top:2%}
  .sl-enter{left:50%;bottom:max(24px,env(safe-area-inset-bottom));min-width:min(260px,80vw);font-size:16px;letter-spacing:.1em;white-space:nowrap}
}
@media (max-height:420px) and (orientation:landscape){
  .sl-top{padding:10px 8px 4px}.sl-logo{font-size:20px}.sl-title{font-size:10px;margin-top:3px}.sl-list{padding:6px;gap:5px}.sl-item{padding:3px 6px}.sl-foot{padding:4px 8px}
  .sl-enter{min-height:44px;font-size:15px;bottom:12px}.sl-stage{bottom:62px}.sl-name{top:3%}
}
`;

const ICON_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/></svg>`;
const ICON_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;

export function mountSelecao(o: SelecaoOpts): { destroy(): void } {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  const back = mountBackdrop(`
    <div class="sl">
      <aside class="sl-panel" aria-label="Personagens">
        <div class="sl-top"><h1 class="sl-logo" aria-label="FrixeP">Frixe<b>P</b></h1><p class="sl-title">Personagens</p></div>
        <div class="sl-list" role="radiogroup" aria-label="Personagens da conta"></div>
        <div class="sl-foot"><button type="button" class="sl-act" data-a="del">Excluir personagem</button><button type="button" class="sl-act" data-a="out">Trocar conta</button></div>
      </aside>
      <div class="sl-stage"><div class="sl-name"><b></b><span></span></div></div>
      <button type="button" class="sl-enter">Entrar no mundo</button>
      <div class="sl-tr"><div class="sl-ping" data-q="off" title="Latência do servidor"><i></i><span>...</span></div><button type="button" class="sl-ico" aria-label="Alternar som"></button></div>
    </div>`);
  const root = back.root;
  const list = root.querySelector<HTMLElement>(".sl-list")!;
  const stage = root.querySelector<HTMLElement>(".sl-stage")!;
  const nameB = root.querySelector<HTMLElement>(".sl-name b")!;
  const nameS = root.querySelector<HTMLElement>(".sl-name span")!;
  const enter = root.querySelector<HTMLButtonElement>(".sl-enter")!;
  const destaque = mountPersonagemDestaque(stage);

  let sel: CharacterInfo | null = null;
  const items = new Map<string, HTMLElement>();
  const choose = (c: CharacterInfo) => {
    sel = c;
    items.forEach((el, id) => el.setAttribute("aria-checked", String(id === c.id)));
    destaque.set(c.class);
    nameB.textContent = c.name;
    nameS.textContent = `${CLASS_DEFS[c.class]?.name ?? c.class} · nível ${c.level}`;
  };
  for (const c of o.lista) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sl-item";
    b.setAttribute("role", "radio");
    b.append(iconeClasse(c.class));
    const info = document.createElement("span");
    info.className = "sl-info";
    info.innerHTML = "<b></b><span></span>";
    info.querySelector("b")!.textContent = c.name;
    info.querySelector("span")!.textContent = `${CLASS_DEFS[c.class]?.name ?? c.class} · nível ${c.level}`;
    b.append(info);
    b.onclick = () => choose(c);
    b.ondblclick = () => o.onPlay(c);
    list.append(b);
    items.set(c.id, b);
  }
  if (o.lista.length < o.max) {
    const add = document.createElement("button");
    add.type = "button";
    add.className = "sl-item sl-add";
    add.innerHTML = "<i>+</i><span>Adicionar personagem</span>";
    add.onclick = () => o.onAdd();
    list.append(add);
  }
  if (o.lista.length) choose(o.lista[0]);
  else { enter.disabled = true; destaque.set(null); }
  enter.onclick = () => { if (sel) o.onPlay(sel); };
  root.querySelector<HTMLElement>('[data-a="del"]')!.onclick = () => o.onDelete();
  root.querySelector<HTMLElement>('[data-a="out"]')!.onclick = () => o.onLogout();

  // som (a mesma chave que o restante do jogo lê) e latência
  const snd = root.querySelector<HTMLButtonElement>(".sl-ico")!;
  let on = true;
  try { on = localStorage.getItem("frixep_sound") !== "off"; } catch { /* ignore */ }
  const paint = () => { snd.innerHTML = on ? ICON_ON : ICON_OFF; snd.setAttribute("aria-pressed", String(on)); };
  paint();
  snd.onclick = () => { on = !on; try { localStorage.setItem("frixep_sound", on ? "on" : "off"); } catch { /* ignore */ } paint(); };

  const ping = root.querySelector<HTMLElement>(".sl-ping")!;
  const medir = async () => {
    const t = performance.now();
    try {
      await fetch(`${apiUrl}/auth/providers`, { cache: "no-store" });
      const ms = Math.round(performance.now() - t);
      ping.dataset.q = ms < 120 ? "ok" : ms < 300 ? "mid" : "bad";
      ping.querySelector("span")!.textContent = `${ms} ms`;
    } catch {
      ping.dataset.q = "off";
      ping.querySelector("span")!.textContent = "sem conexão";
    }
  };
  void medir();
  const timer = window.setInterval(() => void medir(), 8000);

  return { destroy() { window.clearInterval(timer); destaque.destroy(); back.destroy(); style.remove(); } };
}
