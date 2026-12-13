import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/cinzel/900.css";

/**
 * Telas de entrada do FrixeP (login, seleção e criação de personagem): fundo ilustrado ESTÁTICO + painel pergaminho.
 *
 * ARTE DE FUNDO (único ponto de troca): solte a imagem em `assets/ui/` com um destes nomes, sem mexer em código:
 *   login_bg.webp | login_bg.jpg          (paisagem, PC e celular deitado)
 *   login_bg_mobile.webp | .jpg           (opcional: retrato, usado quando a tela é mais alta que larga)
 * Sem arquivo, aparece o gradiente atmosférico abaixo. Tamanhos e ponto focal: docs/LOGIN_BG.md.
 */
export const LOGIN_BG = {
  /** candidatos em ordem de preferência (mesma pasta das artes de loading) */
  desktop: ["/assets/ui/login_bg.webp", "/assets/ui/login_bg.jpg"],
  mobile: ["/assets/ui/login_bg_mobile.webp", "/assets/ui/login_bg_mobile.jpg"],
  /** ponto focal (object-position): o que fica visível quando a tela corta a imagem. "50% 40%" = centro, um pouco acima */
  focus: "50% 40%",
  focusMobile: "50% 40%",
};

export interface LoginOptions {
  message?: string;
  providers: { google: boolean; discord: boolean; guest: boolean };
  onGoogle(): void;
  onDiscord(): void;
  onGuest(): void | Promise<void>;
}
export interface LoginHandle {
  destroy(): void;
  setMessage(m: string): void;
}
/** Fundo + painel vazio: base para login, seleção e criação de personagem. */
export interface ScreenHandle extends LoginHandle {
  panel: HTMLElement;
  msg: HTMLElement;
  button(label: string, badge: string, main: boolean, fn: () => void | Promise<void>): HTMLButtonElement;
}

export const BACKDROP_CSS = `
@keyframes fx-in{from{opacity:0}to{opacity:1}}
@keyframes fx-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.fx-root{animation:none}}
@media (orientation:portrait){.fx-root{--focus:${LOGIN_BG.focusMobile}}}

.fx-root{position:fixed;inset:0;overflow:hidden;color:#3a2614;font-family:"Cinzel",Georgia,"Times New Roman",serif;z-index:10;animation:fx-in .6s ease-out both;-webkit-tap-highlight-color:transparent;user-select:none;
  --focus:${LOGIN_BG.focus};
  background:radial-gradient(ellipse 90% 70% at 70% 28%,#3a2a3c 0%,transparent 60%),radial-gradient(ellipse 70% 50% at 20% 70%,#2a1a14 0%,transparent 65%),linear-gradient(180deg,#0b0a14 0%,#171220 45%,#241416 78%,#0a0709 100%)}
.fx-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:var(--focus);display:none;pointer-events:none}
.fx-root.has-bg .fx-bg{display:block}
.fx-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 40%,rgba(3,2,5,.6) 85%,rgba(2,1,3,.88) 100%),linear-gradient(180deg,rgba(4,3,7,.55) 0%,rgba(4,3,7,.12) 30%,rgba(4,3,7,.12) 72%,rgba(4,3,7,.5) 100%)}
/* conteúdo rola quando não cabe; o rodapé (~14% da altura) fica livre para a assinatura FrixeP da própria arte */
`;

const CSS = `
.fx-ui{position:absolute;inset:0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2vh,20px);overflow-y:auto;overflow-x:hidden;
  padding:max(clamp(10px,3vh,40px),env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(clamp(10px,14vh,130px),env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left))}
.fx-ui::before,.fx-ui::after{content:"";flex:1 0 0;min-height:0}
.fx-ui > *{flex-shrink:0}
.fx-logo{text-align:center}
.fx-logo h1{margin:0;font-weight:900;font-size:clamp(38px,min(8vw,11vh),96px);line-height:1;letter-spacing:.07em;text-indent:.07em;color:#f3e3b8;
  text-shadow:0 2px 0 #3a2614,0 4px 22px rgba(0,0,0,.85),0 0 28px rgba(201,150,43,.35)}
.fx-logo h1 b{font-weight:900;color:#e0a63a}
.fx-tag{margin:6px 0 0;font-weight:400;font-size:clamp(9px,min(1.6vw,2.4vh),14px);letter-spacing:.3em;text-transform:uppercase;color:#d9c593;text-indent:.3em;text-shadow:0 2px 10px #000}
.fx-panel{width:min(380px,100%);box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch;gap:clamp(6px,1.2vh,10px);padding:clamp(12px,2.4vh,22px) clamp(14px,3vw,22px);border-radius:6px;
  background:linear-gradient(180deg,#e2d1a2,#d9c593 40%,#cdb785);border:2px solid #5b3b1e;box-shadow:inset 0 0 0 1px rgba(255,240,200,.45),inset 0 0 30px rgba(91,59,30,.28),0 12px 36px rgba(0,0,0,.65);animation:fx-rise .7s .15s cubic-bezier(.2,.7,.2,1) both}
.fx-head{margin:calc(-1 * clamp(12px,2.4vh,22px)) calc(-1 * clamp(14px,3vw,22px)) 4px;padding:9px 12px;border-radius:4px 4px 0 0;background:#3a2614;color:#e8c878;text-align:center;font-size:13px;font-weight:700;letter-spacing:.3em;text-transform:uppercase;text-indent:.3em;border-bottom:2px solid #c9962b}
.fx-btn{position:relative;display:flex;align-items:center;justify-content:center;gap:12px;min-height:clamp(40px,6vh,50px);padding:0 16px;border-radius:5px;cursor:pointer;
  font:700 14px/1.15 "Cinzel",Georgia,serif;letter-spacing:.1em;text-transform:uppercase;color:#3a2614;
  background:linear-gradient(180deg,#efe0b4,#d6c18b);border:1.5px solid #5b3b1e;box-shadow:inset 0 1px 0 rgba(255,250,225,.7),0 2px 0 rgba(58,38,20,.5);transition:transform .15s,filter .15s,box-shadow .15s}
.fx-btn:hover,.fx-btn:focus-visible{filter:brightness(1.07);transform:translateY(-1px);box-shadow:inset 0 1px 0 rgba(255,250,225,.7),0 4px 0 rgba(58,38,20,.45),0 0 14px rgba(201,150,43,.5)}
.fx-btn:active{transform:translateY(1px)}
.fx-btn:focus-visible,.fc-link:focus-visible{outline:2px solid #c9962b;outline-offset:2px}
.fx-btn:disabled{opacity:.55;cursor:wait}
.fx-btn.fx-main{background:linear-gradient(180deg,#a8382a,#8e2a1c 60%,#6f1f14);color:#fbeed0;border-color:#3a1209;box-shadow:inset 0 1px 0 rgba(255,200,170,.35),0 2px 0 rgba(58,18,9,.7)}
.fx-ico{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;border:1.5px solid currentColor;font-size:12px;letter-spacing:0;text-indent:0;flex:none}
.fx-msg{min-height:0;margin:0;text-align:center;font:400 13px/1.4 Georgia,serif;letter-spacing:.02em;color:#6b2a1a}
.fx-msg:empty{display:none}
.fx-copy{margin:2px 0 0;text-align:center;font:400 10px/1.3 Georgia,serif;letter-spacing:.06em;color:rgba(58,38,20,.6)}
@media (prefers-reduced-motion:reduce){.fx-panel{animation:none}}
@media (max-width:420px){.fx-btn{letter-spacing:.04em;font-size:13px;gap:8px}}
@media (max-height:620px){.fx-ui{padding-bottom:max(10px,env(safe-area-inset-bottom))}.fx-tag{display:none}.fx-panel{gap:5px}}
@media (max-height:420px){.fx-ui{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center;align-content:center;gap:14px 28px}.fx-ui::before,.fx-ui::after{display:none}.fx-logo h1{font-size:34px}.fx-btn{min-height:34px;font-size:12px}.fx-head{font-size:11px;padding:6px}}
`;
/** Primeira imagem que existe de verdade (o servidor pode devolver index.html em vez de 404, o que não decodifica como imagem). */
export function firstImage(urls: string[]): Promise<string | null> {
  return urls.reduce<Promise<string | null>>(
    (p, u) => p.then((found) => found ?? new Promise((res) => { const i = new Image(); i.onload = () => res(u); i.onerror = () => res(null); i.src = u; })),
    Promise.resolve(null),
  );
}

/** Fundo ilustrado + vinheta (compartilhado por login, seleção e criação). `content` entra por cima. */
export function mountBackdrop(content: string): { root: HTMLElement; destroy(): void } {
  const style = document.createElement("style");
  style.textContent = BACKDROP_CSS + CSS;
  document.head.append(style);
  const root = document.createElement("div");
  root.className = "fx-root";
  root.setAttribute("role", "main");
  root.innerHTML = `<img class="fx-bg" alt="" draggable="false"><div class="fx-vig"></div>${content}`;
  document.body.append(root);
  // retrato usa a versão mobile (se existir); cai para a de paisagem e, sem nenhuma, fica o gradiente
  const bg = root.querySelector<HTMLImageElement>(".fx-bg")!;
  const portrait = window.matchMedia?.("(orientation: portrait)").matches ?? false;
  let alive = true;
  void firstImage(portrait ? [...LOGIN_BG.mobile, ...LOGIN_BG.desktop] : LOGIN_BG.desktop).then((u) => { if (alive && u) { bg.src = u; root.classList.add("has-bg"); } });
  return { root, destroy() { alive = false; root.remove(); style.remove(); } };
}

export function mountLogin(opts: LoginOptions): LoginHandle {
  const s = mountScreen("Entrar no reino", opts.message);
  let n = 0;
  if (opts.providers.google) s.button("Entrar com Google", "G", n++ === 0, opts.onGoogle);
  if (opts.providers.discord) s.button("Entrar com Discord", "D", n++ === 0, opts.onDiscord);
  if (opts.providers.guest) s.button("Jogar como convidado", "&#9733;", n++ === 0, opts.onGuest);
  if (n === 0 && !opts.message) s.setMessage("Nenhum método de login disponível no momento.");
  return s;
}

export function mountScreen(heading: string, message?: string): ScreenHandle {
  const back = mountBackdrop(`
    <div class="fx-ui">
      <header class="fx-logo">
        <h1 aria-label="FrixeP">Frixe<b>P</b></h1>
        <p class="fx-tag">Acenda a Brasa &middot; Desperte o mundo</p>
      </header>
      <section class="fx-panel">
        <div class="fx-head"></div>
        <p class="fx-msg" role="alert"></p>
        <p class="fx-copy">&copy; 2026 FrixeP. Todos os direitos reservados.</p>
      </section>
    </div>`);
  const root = back.root;

  const panel = root.querySelector<HTMLElement>(".fx-panel")!;
  const msg = root.querySelector<HTMLElement>(".fx-msg")!;
  const setMessage = (m: string) => (msg.textContent = m);
  setMessage(message ?? "");
  root.querySelector<HTMLElement>(".fx-head")!.textContent = heading;
  panel.setAttribute("aria-label", heading);

  const mkBtn = (label: string, badge: string, main: boolean, fn: () => void | Promise<void>) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fx-btn" + (main ? " fx-main" : "");
    b.setAttribute("aria-label", label);
    b.innerHTML = `<span class="fx-ico" aria-hidden="true">${badge}</span><span>${label}</span>`;
    b.onclick = async () => {
      b.disabled = true;
      try { await fn(); } finally { b.disabled = false; }
    };
    panel.insertBefore(b, msg);
    return b;
  };

  return {
    setMessage,
    panel,
    msg,
    button: mkBtn,
    destroy: back.destroy,
  };
}
