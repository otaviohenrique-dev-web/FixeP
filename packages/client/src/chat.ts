import { CHAT_MAX_LEN, lerComandoChat, type CanalChat } from "@frixep/shared";

/**
 * Chat da zona em DOM, no mesmo estilo da HUD (molduras de cantos suaves, ouro velho sobre azul-noite, Cinzel).
 *  - Enter abre o campo (e envia); Esc fecha; fechado, as mensagens aparecem e somem (fade);
 *  - no celular há um botão de balão que abre o painel e o teclado;
 *  - o texto SEMPRE entra por textContent (nunca innerHTML) e o servidor é quem decide nome e conteúdo.
 */
export interface ChatOptions {
  /** manda uma mensagem num canal (o servidor valida e roteia; `para` só no sussurro) */
  send(text: string, canal: CanalChat, para?: string): void;
  /** /pt nome: convite de grupo */
  invite(name: string): void;
  /** nome do meu personagem (para o eco do sussurro) */
  myName(): string;
}
/** nome, cor e prefixo de cada canal (as cores também estão no CSS: .c-<canal>) */
export const CANAL_INFO: Record<CanalChat, { nome: string; tag: string }> = {
  global: { nome: "Global", tag: "G" },
  local: { nome: "Local", tag: "L" },
  grupo: { nome: "Grupo", tag: "P" },
  sussurro: { nome: "Sussurro", tag: "S" },
};
export interface ChatUi {
  add(name: string, text: string, mine: boolean): void;
  /** mensagem do chat de grupo (/g), em outra cor */
  addGroup(name: string, text: string, mine: boolean): void;
  /** mensagem de qualquer canal (sussurro: `para` = destinatário quando eu sou o remetente) */
  addCanal(canal: CanalChat, name: string, text: string, mine: boolean, para?: string): void;
  /** abre o chat já no canal (sussurro com destinatário preenchido) */
  abrirCanal(canal: CanalChat, para?: string): void;
  /** aviso do sistema (ex.: "fale mais devagar") */
  system(text: string): void;
  isTyping(): boolean;
}

const CSS = `
.ch{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(max(10px,env(safe-area-inset-bottom)) + 18px);z-index:16;width:min(380px,calc(100vw - 24px));
  font-family:"Cinzel",Georgia,serif;color:#e6eef9;pointer-events:none;--gold:#c9a45c;--gold-d:#7a5f2e;--ink:#0c121c;--ink2:#161f2e}
.ch-log{max-height:160px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;padding:6px 8px;border-radius:10px;
  background:rgba(8,12,20,0);border:2px solid transparent;scrollbar-width:thin;scrollbar-color:var(--gold-d) transparent;transition:background .15s,border-color .15s}
.ch.open .ch-log{background:rgba(8,12,20,.82);border-color:var(--gold-d);pointer-events:auto;box-shadow:0 0 0 1px #000,inset 0 0 0 1px rgba(255,225,160,.18)}
.ch-line{font:600 12px/1.35 "Cinzel",Georgia,serif;word-break:break-word;text-shadow:0 1px 3px #000,0 0 4px #000;transition:opacity .6s}
.ch:not(.open) .ch-line.old{opacity:0;height:0;overflow:hidden}
.ch-line b{color:#f0dfb8;font-weight:800;margin-right:4px}
.ch-line.me b{color:#9fd0ff}
.ch{--c-global:#ffb347;--c-local:#f1e6cc;--c-grupo:#7db8ff;--c-sussurro:#e08bff}
.ch-line.c-global{color:#ffd9a0}.ch-line.c-global i,.ch-chip.c-global.on{color:var(--c-global)}
.ch-line.c-local{color:#f6efdc}.ch-line.c-local i,.ch-chip.c-local.on{color:var(--c-local)}
.ch-line.c-grupo{color:#bcdcff}.ch-line.c-grupo i,.ch-chip.c-grupo.on{color:var(--c-grupo)}
.ch-line.c-sussurro{color:#f0c8ff}.ch-line.c-sussurro i,.ch-chip.c-sussurro.on{color:var(--c-sussurro)}
.ch-line i{font-style:normal;font-weight:800;margin-right:4px}
.ch-line.c-global b{color:var(--c-global)}.ch-line.c-local b{color:var(--c-local)}.ch-line.c-grupo b{color:var(--c-grupo)}.ch-line.c-sussurro b{color:var(--c-sussurro)}
.ch-chips{display:flex;gap:4px;margin-bottom:5px;flex-wrap:wrap}
.ch-chip{font:700 11px/1 "Cinzel",Georgia,serif;padding:6px 9px;border-radius:8px;border:2px solid var(--gold-d);background:rgba(8,12,20,.85);color:#9aa6ba;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ch-chip.on{background:linear-gradient(180deg,#22304a,#0d1522);border-color:currentColor}
.ch-in.c-global{border-color:var(--c-global)}.ch-in.c-local{border-color:var(--c-local)}.ch-in.c-grupo{border-color:var(--c-grupo)}.ch-in.c-sussurro{border-color:var(--c-sussurro)}
.ch-line.sys{color:#ffb3a6;font-style:italic}
.ch-row{display:none;margin-top:6px;pointer-events:auto}
.ch.open .ch-row{display:block}
.ch-in{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:2px solid var(--gold);background:linear-gradient(180deg,var(--ink2),var(--ink));
  color:#f4ecd8;font:600 13px/1.2 "Cinzel",Georgia,serif;outline:none;box-shadow:0 0 0 1px #000,0 4px 12px rgba(0,0,0,.6)}
.ch-in::placeholder{color:#7d8aa0}
.ch-btn{display:none;position:absolute;left:0;bottom:calc(100% + 8px);width:44px;height:44px;border-radius:10px;border:2px solid var(--gold-d);padding:0;cursor:pointer;pointer-events:auto;
  background:linear-gradient(180deg,#22304a,#0d1522);color:var(--gold);box-shadow:inset 0 0 0 1px rgba(255,225,160,.2),0 2px 6px rgba(0,0,0,.6);touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ch-btn svg{display:block;margin:auto}
@media (min-width:501px) and (max-width:1100px){.ch{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 92px);width:min(380px,calc(100vw - 24px))}} /* abaixo de 1100 px a barra de habilidades ocupa o centro: o chat sobe para ficar acima dela */
/* celular: o chat sobe acima do arco de botões (que ocupa os 250 px de baixo, à direita) e as falas ganham fundo para ler sobre o mapa */
@media (pointer:coarse){.ch-btn{display:block}.ch{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 262px);width:min(380px,calc(100vw - 24px))}
  .ch-log{max-height:120px;padding:4px 6px}
  .ch-line{padding:2px 6px;border-radius:6px;background:rgba(8,12,20,.62);width:fit-content;max-width:100%;font-size:13px}
  .ch:not(.open) .ch-line.old{padding:0}}
@media (pointer:coarse) and (orientation:landscape){.ch{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 70px);width:min(360px,calc(100vw - 300px))}.ch-log{max-height:96px}}
`;

const BUBBLE = `<svg viewBox="0 0 16 16" width="22" height="22" shape-rendering="crispEdges"><path fill="currentColor" d="M2 2h12v1h1v8h-1v1H9v1H8v1H7v-1H6v-1H4v-1H3v-1H2v-1H1V3h1z"/><path fill="#0c121c" d="M4 5h8v1H4zM4 8h5v1H4z"/></svg>`;

const MAX_LINES = 80;
const FADE_AFTER_MS = 8000;

export function mountChat(opts: ChatOptions): ChatUi {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.className = "ch";
  const log = document.createElement("div");
  log.className = "ch-log";
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  const row = document.createElement("div");
  row.className = "ch-row";
  const input = document.createElement("input");
  input.className = "ch-in";
  input.type = "text";
  input.maxLength = CHAT_MAX_LEN;
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("aria-label", "Mensagem de chat");
  const chips = document.createElement("div");
  chips.className = "ch-chips";
  chips.setAttribute("role", "tablist");
  chips.setAttribute("aria-label", "Canal do chat");
  let canal: CanalChat = "global";
  let alvo = ""; // destinatário do sussurro
  const chipEls = new Map<CanalChat, HTMLButtonElement>();
  for (const c of Object.keys(CANAL_INFO) as CanalChat[]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `ch-chip c-${c}`;
    b.textContent = CANAL_INFO[c].nome;
    b.setAttribute("role", "tab");
    b.addEventListener("pointerdown", (e) => e.stopPropagation());
    b.addEventListener("click", () => { setCanal(c, c === "sussurro" ? alvo : ""); input.focus(); });
    chipEls.set(c, b);
    chips.appendChild(b);
  }
  function setCanal(c: CanalChat, para = "") {
    canal = c;
    alvo = para || (c === "sussurro" ? alvo : "");
    for (const [k, b] of chipEls) { b.classList.toggle("on", k === c); b.setAttribute("aria-selected", String(k === c)); }
    input.className = `ch-in c-${c}`;
    input.placeholder = c === "sussurro" ? (alvo ? `Sussurrar para ${alvo}…` : "/w nome mensagem") : c === "global" ? "Global (todos os mapas)… /l local · /p grupo · /w nome" : c === "local" ? "Local (quem está por perto)…" : "Grupo…";
  }
  row.append(chips, input);
  setCanal("global");
  const btn = document.createElement("button");
  btn.className = "ch-btn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Abrir chat");
  btn.innerHTML = BUBBLE; // ícone fixo do próprio código (nenhum dado de jogador)
  root.append(btn, log, row);
  document.body.appendChild(root);

  const isOpen = () => root.classList.contains("open");
  const typing = () => isOpen() && document.activeElement === input;

  const FECHAR = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  /** o botão vira ✕ com o chat aberto (fechar) e volta ao balão fechado */
  const iconeBotao = () => { btn.innerHTML = isOpen() ? FECHAR : BUBBLE; btn.setAttribute("aria-label", isOpen() ? "Fechar chat" : "Abrir chat"); };

  function open() {
    root.classList.add("open");
    iconeBotao();
    for (const l of Array.from(log.children)) l.classList.remove("old");
    log.scrollTop = log.scrollHeight;
    input.focus();
  }
  function close() {
    root.classList.remove("open");
    iconeBotao();
    input.value = "";
    input.blur();
    for (const l of Array.from(log.children)) l.classList.add("old");
  }

  function push(line: HTMLElement) {
    const stick = log.scrollTop + log.clientHeight >= log.scrollHeight - 8;
    log.appendChild(line);
    while (log.children.length > MAX_LINES) log.firstElementChild?.remove();
    if (stick || !isOpen()) log.scrollTop = log.scrollHeight;
    if (!isOpen()) setTimeout(() => { if (!isOpen()) line.classList.add("old"); }, FADE_AFTER_MS);
    else setTimeout(() => line.classList.add("old"), FADE_AFTER_MS); // ao fechar, já está "velha" se passou o tempo
  }

  function enviar(text: string) {
    if (!text) return;
    const cmd = lerComandoChat(text);
    if (!cmd) {
      if (canal === "sussurro" && !alvo) return aviso("Use /w nome mensagem, ou toque em Sussurrar no menu do jogador.");
      return opts.send(text, canal, canal === "sussurro" ? alvo : undefined);
    }
    if (cmd.canal === "convite") return cmd.texto ? opts.invite(cmd.texto) : aviso("Use /pt nome_do_jogador para convidar para o grupo.");
    if (cmd.canal === "sussurro") {
      if (!cmd.para) return aviso("Use /w nome mensagem.");
      setCanal("sussurro", cmd.para); // o destinatário fica guardado: as próximas já vão para ele
      return cmd.texto ? opts.send(cmd.texto, "sussurro", cmd.para) : undefined;
    }
    if (!cmd.texto) return setCanal(cmd.canal); // "/l" sozinho troca o canal
    opts.send(cmd.texto, cmd.canal);
  }
  function aviso(t: string) { const l = document.createElement("div"); l.className = "ch-line sys"; l.textContent = t; push(l); }

  // Capture: roda antes do menu (Esc) e do teclado de combate, e segura as teclas enquanto se digita.
  window.addEventListener("keydown", (e) => {
    if (typing()) {
      e.stopImmediatePropagation(); // nada de combate (Espaço, 1-3, Q, Shift) enquanto digita
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Enter") {
        e.preventDefault();
        enviar(input.value.trim());
        close();
      }
      return;
    }
    if (e.key === "Enter" && !e.repeat && !document.querySelector(".gm-back.open") && !(document.activeElement instanceof HTMLInputElement)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      open();
    }
  }, true);
  window.addEventListener("keyup", (e) => { if (typing()) e.stopImmediatePropagation(); }, true);

  btn.addEventListener("pointerdown", (e) => e.stopPropagation()); // não anda nem ataca ao tocar no botão
  btn.addEventListener("click", () => (isOpen() ? close() : open()));

  return {
    add(name, text, mine) {
      const line = document.createElement("div");
      line.className = "ch-line" + (mine ? " me" : "");
      const who = document.createElement("b");
      who.textContent = `${name}:`;
      const body = document.createElement("span");
      body.textContent = text;
      line.append(who, body);
      push(line);
    },
    addGroup(name, text, mine) { this.addCanal("grupo", name, text, mine); },
    addCanal(c, name, text, mine, para) {
      const line = document.createElement("div");
      line.className = `ch-line c-${c}` + (mine ? " me" : "");
      const tag = document.createElement("i");
      tag.textContent = `[${CANAL_INFO[c].tag}]`;
      tag.title = CANAL_INFO[c].nome;
      const who = document.createElement("b");
      who.textContent = c === "sussurro" ? (mine ? `Para ${para ?? "?"}:` : `${name} sussurra:`) : `${name}:`;
      const body = document.createElement("span");
      body.textContent = text;
      line.append(tag, who, body);
      push(line);
    },
    abrirCanal(c, para) { setCanal(c, para); open(); },
    system(text) {
      const line = document.createElement("div");
      line.className = "ch-line sys";
      line.textContent = text;
      push(line);
    },
    isTyping: typing,
  };
}
