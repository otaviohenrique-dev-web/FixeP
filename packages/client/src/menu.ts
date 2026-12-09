import { installMode, onInstallChange, runInstall } from "./pwa";
import { isTypingTarget } from "./keys";
import { type AtalhoJogo, ICONES_JOGO } from "./barra-jogo";
import { ABAS, type AbaConfig, type ConfigUi } from "./configuracoes";
/**
 * Menu ☰ do jogo: uma janela só, com as abas Jogo, Gráficos, Interface, Som, Controles e Sair.
 * Tela grande: abas na lateral ("livro do herói"). Tela pequena: tela cheia com as abas embaixo.
 * Jogo: atalhos dos painéis (e Administração, que só aparece para admin, via addAcao). Sair: instalar app e desconectar.
 */

export interface GameMenuOptions {
  playerName: string;
  onLogout(): void | Promise<void>;
  /** atalhos de jogo (mesma lista da barra do computador) */
  jogo: AtalhoJogo[];
  /** conteúdo das abas de configuração */
  config: ConfigUi;
}

const CSS = `
.gm-btn{position:fixed;top:max(14px,env(safe-area-inset-top));right:14px;z-index:20;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#bcd8f5;
  background:rgba(8,16,28,.7);border:1px solid rgba(160,200,240,.3);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:border-color .18s,color .18s,box-shadow .18s}
.gm-btn:hover,.gm-btn:focus-visible{color:#fff;border-color:#ff9a4d;box-shadow:0 0 16px rgba(255,120,40,.35)}
.gm-btn svg{width:22px;height:22px}
.gm-back{position:fixed;inset:0;z-index:21;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,5,11,.66);font-family:Georgia,serif}
.gm-back.open{display:flex;animation:gm-in .18s ease-out}
.mn-win{display:flex;flex-direction:column;width:min(960px,100%);height:min(640px,100%);min-height:0;box-sizing:border-box;overflow:hidden;border:6px solid #4a2e1a;border-radius:6px;background:#4a2e1a;box-shadow:0 0 0 3px #2a1b10,0 20px 60px #000a}
.mn-win *{box-sizing:border-box}
.mn-win button{touch-action:manipulation;cursor:pointer}
.mn-win button:disabled{opacity:.55;cursor:wait}
.gm-btn:focus-visible,.mn-win button:focus-visible{outline:3px solid #fff2c0;outline-offset:-3px}
.mn-hd{flex:none;display:flex;align-items:center;gap:10px;padding:6px 10px;border-bottom:3px solid #c9a45c}
.mn-hd h2{flex:1;min-width:0;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 18px/1.2 "Cinzel",Georgia,serif;letter-spacing:.08em;color:#f4e6b8}
.mn-x{flex:none;width:44px;height:44px;border-radius:4px;border:2px solid #c9a45c;background:#2a1b10;color:#f4e6b8;font-size:22px;line-height:1}
.mn-main{flex:1;min-height:0;display:flex}
.mn-rail{flex:none;width:156px;display:flex;flex-direction:column;gap:3px;padding:4px 0 4px 4px}
.mn-rail button{flex:1;min-height:0;max-height:80px;display:flex;align-items:center;gap:9px;padding:0 10px;border:0;border-radius:4px 0 0 4px;background:#5c3b22;color:#f4e6b8;font:700 13px/1.1 "Cinzel",Georgia,serif;text-align:left}
.mn-rail svg{flex:none;width:22px;height:22px}
.mn-rail button[aria-selected=true]{background:#e8d5ab;color:#2f1f0e;box-shadow:inset 4px 0 0 #8f321a}
.mn-content{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;color:#2f1f0e;background:#e8d5ab radial-gradient(#8a6a3c14 1px,transparent 1.5px) 0 0/7px 7px}
.mn-page{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px}
.mn-page[hidden],.mn-sec[hidden]{display:none}
.mn-page h3{margin:6px 0 10px;font:700 12px/1.2 "Cinzel",Georgia,serif;letter-spacing:.08em;color:#6f5331}
.mn-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.mn-tile{position:relative;min-width:0;min-height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:8px 4px;border:1px solid #8a6a3c;border-radius:4px;background:#f4e6c4;color:#2f1f0e;font:700 13px/1.1 "Cinzel",Georgia,serif;box-shadow:inset 0 0 0 2px #fff6,0 2px 0 #8a6a3c66}
.mn-tile svg{width:34px;height:34px;color:#8f321a}
.mn-tile.gm-on{border:2px solid #8f321a;background:#fff4d6}
.mn-tile kbd{position:absolute;top:4px;right:4px;font:700 10px/1 "Cinzel",Georgia,serif;color:#f4e6b8;padding:3px 5px;border-radius:3px;background:#4a2e1a}
.mn-list{display:flex;flex-direction:column;gap:8px;max-width:360px;margin:0 auto}
.gm-item{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:0 14px;border:1px solid #8a6a3c;border-radius:4px;background:#f4e6c4;color:#2f1f0e;font:700 13px/1.2 "Cinzel",Georgia,serif;text-align:left}
.gm-item[hidden]{display:none}
.gm-item svg{width:20px;height:20px;flex:none}
.gm-item.gm-danger{color:#f8e7bf;background:#8f321a;border:2px solid #c9a45c}
.gm-hint{margin:0;font-size:12px;line-height:1.35;color:#6f5331;text-align:center}
@keyframes gm-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.gm-back.open{animation:none}}
/* tela pequena: tela cheia, abas embaixo (RPG de celular) */
@media (max-width:820px),(max-height:520px){
  .gm-back{padding:0!important}
  .mn-win{width:100%;height:100%;border-width:2px;border-radius:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
  .mn-hd{padding:3px 8px}.mn-hd h2{font-size:14px}.mn-x{width:40px;height:40px}
  .mn-main{flex-direction:column-reverse}
  .mn-rail{width:auto;flex-direction:row;gap:2px;padding:0;border-top:3px solid #c9a45c}
  .mn-rail button{min-width:0;min-height:48px;flex-direction:column;justify-content:center;gap:2px;padding:2px 0;border-radius:0;font-size:9px;text-align:center}
  .mn-rail svg{width:20px;height:20px}
  .mn-rail button[aria-selected=true]{background:#8f321a;color:#f8e7bf;box-shadow:none}
  .mn-page{padding:8px 10px}
  .mn-grid{gap:6px}.mn-tile{min-height:78px;gap:4px;font-size:11px}.mn-tile svg{width:26px;height:26px}.mn-tile kbd{display:none}
}
@media (max-width:420px){.mn-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;

const ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
const svg = (inner: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICONES_ABA: Record<AbaConfig | "jogo" | "sair", string> = {
  jogo: `<path d="M14 4h6v6L9 21l-6-6zM6 12l6 6M3 21l3-3"/>`,
  graficos: `<path d="M3 5h18v12H3zM9 21h6M12 17v4"/>`,
  interface: `<path d="M4 4h16v16H4zM4 9h16M10 9v11"/>`,
  som: `<path d="M4 9v6h4l5 4V5L8 9zM17 9a5 5 0 0 1 0 6"/>`,
  controles: `<path d="M7 8h10a5 5 0 0 1 0 10l-3-3h-4l-3 3A5 5 0 0 1 7 8zM8 11v3M6.500 12.500h3M16 12h.1"/>`,
  sair: `<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>`,
};
const ICONE_INSTALAR = `<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`;
const ICONE_SAIR = `<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>`;
const ICONE_ADMIN = `<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>`;

export function mountGameMenu(opts: GameMenuOptions) {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "gm-btn";
  btn.setAttribute("aria-label", "Abrir menu");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = ICON;

  const cria = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", texto = "") => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto) e.textContent = texto; // textContent: o nome vem de conta externa
    return e;
  };
  const back = cria("div", "gm-back");
  const card = cria("div", "mn-win");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Menu do jogo");
  const cab = cria("header", "mn-hd");
  const fechar = cria("button", "mn-x", "×");
  fechar.type = "button";
  fechar.setAttribute("aria-label", "Fechar menu");
  cab.append(cria("h2", "", opts.playerName), fechar);

  // ---- Jogo ----
  const pagJogo = cria("section", "mn-page");
  const grade = cria("div", "mn-grid");
  const tiles = opts.jogo.map((it) => {
    const b = cria("button", "mn-tile");
    b.type = "button";
    b.setAttribute("aria-keyshortcuts", it.tecla);
    b.innerHTML = svg(it.icone);
    b.append(cria("span", "", it.label), cria("kbd", "", it.tecla));
    b.onclick = () => { close(); it.run(); };
    grade.append(b);
    return { it, b };
  });
  // Administração (só aparece com addAcao, que o painel chama para admin)
  const secAdmin = cria("div", "mn-sec");
  secAdmin.hidden = true;
  const listaAdmin = cria("div", "mn-list");
  secAdmin.append(cria("h3", "", "Administração"), listaAdmin);
  pagJogo.append(grade, secAdmin);

  // ---- Sair ----
  const pagSair = cria("section", "mn-page");
  const lista = cria("div", "mn-list");
  const inst = botao("Instalar app", ICONE_INSTALAR, async () => { if (installMode() === "ios") hint.hidden = !hint.hidden; else await runInstall(); });
  const hint = cria("p", "gm-hint", "No iPhone/iPad: toque em Compartilhar e depois em \"Adicionar à Tela de Início\"."); // a instalação é pelo menu do Safari
  hint.hidden = true;
  const syncInst = () => { const m = installMode(); inst.hidden = m === null; if (m === null) hint.hidden = true; };
  syncInst();
  onInstallChange(syncInst);

  // proteção contra clique acidental: o 1º clique só arma; o 2º (em até 4 s) é que desconecta
  let saidaArmada: number | undefined;
  const logout = botao("Desconectar", ICONE_SAIR, async () => {
    const rotulo = logout.querySelector("span")!;
    if (saidaArmada === undefined) {
      rotulo.textContent = "Clique de novo para sair";
      saidaArmada = window.setTimeout(() => { saidaArmada = undefined; rotulo.textContent = "Desconectar"; }, 4000);
      return;
    }
    window.clearTimeout(saidaArmada);
    saidaArmada = undefined;
    logout.disabled = true;
    rotulo.textContent = "Saindo...";
    await opts.onLogout();
  });
  logout.classList.add("gm-danger");
  lista.append(inst, hint, logout);
  pagSair.append(lista);

  // ---- abas ----
  type Aba = AbaConfig | "jogo" | "sair";
  const abas: { id: Aba; label: string }[] = [{ id: "jogo", label: "Jogo" }, ...ABAS, { id: "sair", label: "Sair" }];
  const rail = cria("nav", "mn-rail");
  rail.setAttribute("role", "tablist");
  const botoesAba = new Map<Aba, HTMLButtonElement>();
  for (const a of abas) {
    const b = cria("button");
    b.type = "button";
    b.id = `mn-tab-${a.id}`;
    b.setAttribute("role", "tab");
    b.innerHTML = svg(ICONES_ABA[a.id]);
    b.append(cria("span", "", a.label));
    b.onclick = () => trocaAba(a.id);
    botoesAba.set(a.id, b);
    rail.append(b);
  }
  const content = cria("div", "mn-content");
  content.append(pagJogo, pagSair, opts.config.corpo, opts.config.rodape);
  const main = cria("div", "mn-main");
  main.append(rail, content);
  card.append(cab, main);
  back.append(card);
  document.body.append(btn, back);

  function trocaAba(a: Aba) {
    for (const [id, b] of botoesAba) b.setAttribute("aria-selected", String(id === a));
    pagJogo.hidden = a !== "jogo";
    pagSair.hidden = a !== "sair";
    const cfg = a !== "jogo" && a !== "sair";
    opts.config.corpo.hidden = opts.config.rodape.hidden = !cfg;
    if (cfg) opts.config.mostrar(a);
  }

  function botao(label: string, icone: string, run: () => void | Promise<void>) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gm-item";
    b.innerHTML = svg(icone);
    const s = document.createElement("span");
    s.textContent = label;
    b.append(s);
    b.onclick = () => void run();
    return b;
  }

  const open = () => {
    opts.config.preparar();
    trocaAba("jogo");
    back.classList.add("open");
    botoesAba.get("jogo")!.focus();
  };
  const close = () => {
    back.classList.remove("open");
    btn.focus();
  };
  const isOpen = () => back.classList.contains("open");

  /** Painel (admin): entra na seção Administração, sem mexer no resto do menu */
  const addAcao = (label: string, run: () => void | Promise<void>) => {
    const b = botao(label, ICONE_ADMIN, () => { close(); return run(); });
    listaAdmin.append(b);
    secAdmin.hidden = false;
  };

  btn.onclick = () => (isOpen() ? close() : open());
  fechar.onclick = close;
  back.onclick = (e) => {
    if (e.target === back) close(); // clique fora do cartão
  };
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || isTypingTarget()) return;
    // ESC é coringa: se uma janela aberta tratou o ESC (preventDefault), o menu não abre. Decide depois de todos os ouvintes.
    window.setTimeout(() => { if (!e.defaultPrevented) (isOpen() ? close : open)(); }, 0);
  });
  // Atalhos do jogo que o menu mostra com a tecla: o ponto de pendência acompanha os painéis
  window.setInterval(() => {
    for (const { it, b } of tiles) b.classList.toggle("gm-on", !!it.aberto?.());
  }, 700);
  return { addAcao };
}
