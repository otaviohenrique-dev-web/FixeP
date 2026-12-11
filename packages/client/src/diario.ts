import {
  ITEMS, nomeRecompensaDeClasse, ENEMY_KINDS, COIN_IRON, ZONE_NPCS, nomeNpcPorId, formatarProgresso, agruparDiario,
  type Objetivo, type QuestDef, type QuestEstado, type QuestEvent, type QuestDefsEvent, type EntradaDiario,
} from "@frixep/shared";
import { isTypingTarget } from "./keys";
import { icon } from "./inventory";

/**
 * Diário e rastreador de quests (C1.3). Só mostra o que o servidor mandou (quest_estado e quest_defs);
 * as regras (progresso, quest do rastreador, seções) estão em packages/shared/src/diario.ts e são testadas no servidor.
 * - Rastreador: uma linha no canto (sob a carteira), com a quest ativa mais recente ou "Pronta: entregar a Garrick". Clique abre o diário.
 * - Diário: painel com as seções Ativas, Prontas para entregar e Entregues. Tecla J (PC) e botão "Diário" abrem e fecham.
 * Usa as classes .qst-* da caixa de NPC (quests.ts), que precisa estar montada antes (mountQuests injeta o CSS).
 */

export interface DiarioUi {
  setQuests(ev: QuestEvent): void;
  setDefs(ev: QuestDefsEvent): void;
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
}

const PAPEL = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .36  0 0 0 0 .24  0 0 0 0 .1  0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
const CSS = `
.dv-book{position:relative;display:flex;width:min(880px,100%);height:min(560px,calc(var(--vh,100dvh) - 24px));padding:14px 14px 18px;box-sizing:border-box;border-radius:12px;
  background:linear-gradient(160deg,#4a2c17,#2c1a0e);border:3px solid #1a0e06;box-shadow:0 18px 50px rgba(0,0,0,.75),inset 0 0 0 2px #6b4524;color:#3a2614}
.dv-pg{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;padding:16px 18px;overflow:hidden;background-color:#dcc79c;background-image:${PAPEL};box-shadow:inset 0 0 26px rgba(107,70,30,.5)}
.dv-l{border-radius:6px 0 0 6px;border-right:1px solid #8a6a3e;box-shadow:inset -14px 0 18px -10px rgba(60,35,10,.55),inset 0 0 26px rgba(107,70,30,.5)}
.dv-r{border-radius:0 6px 6px 0;box-shadow:inset 14px 0 18px -10px rgba(60,35,10,.55),inset 0 0 26px rgba(107,70,30,.5)}
.dv-tit{margin:0 0 8px;font:700 13px/1 "Cinzel",Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#7a2a18}
.dv-list{flex:1;min-height:0;overflow:auto;margin:0;padding:0 4px 0 0;list-style:none}
.dv-sec{margin:10px 0 4px;font:700 10px/1 "Cinzel",Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#6b5a40;border-bottom:1px dashed #8a6a3e;padding-bottom:3px}
.dv-it{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;margin:2px 0;padding:6px 8px;border-radius:4px;cursor:pointer;text-align:left;font:400 14px/1.25 Georgia,serif;color:#2a170a;background:none;border:1px solid transparent;touch-action:manipulation}
.dv-it:hover{background:rgba(122,90,54,.16)}
.dv-it.on{background:rgba(122,42,24,.12);border-color:#8f2a1c}
.dv-it:focus-visible{outline:2px solid #8f2a1c}
.dv-it svg{flex:none;width:16px;height:16px;color:#8f2a1c}
.dv-it.ok{text-decoration:line-through;text-decoration-color:rgba(143,42,28,.6);color:#6b5a40}
.dv-vazio{margin:12px 0;font:italic 400 13px/1.4 Georgia,serif;color:#6b5a40}
.dv-nome{margin:0 0 2px;padding-right:44px;font:italic 700 24px/1.15 "Cinzel",Georgia,serif;color:#2a170a}
.dv-sub{margin:0 0 10px;font:italic 400 13px/1.35 Georgia,serif;color:#5b4128}
.dv-obj{list-style:none;margin:0 0 12px;padding:0}
.dv-obj li{position:relative;padding:4px 0 6px 26px;font:400 14px/1.3 Georgia,serif}
.dv-obj li::before{content:"";position:absolute;left:2px;top:6px;width:13px;height:13px;border:2px solid #6b4a2a;border-radius:2px;transform:rotate(-3deg)}
.dv-obj li.f::before{background:linear-gradient(135deg,transparent 42%,#2f6b1f 44% 58%,transparent 60%),linear-gradient(45deg,transparent 42%,#2f6b1f 44% 58%,transparent 60%);border-color:#2f6b1f}
.dv-obj li.f span{text-decoration:line-through;text-decoration-color:rgba(47,107,31,.7);color:#5b4128}
.dv-obj i{display:block;height:5px;margin-top:4px;border-radius:3px;background:#b79c6c;border:1px solid #6b4a2a;overflow:hidden}
.dv-obj i b{display:block;height:100%;background:#4f7a35}
.dv-rew{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 0}
.dv-rw{display:flex;align-items:center;gap:6px;padding:3px 8px 3px 4px;border-radius:6px;background:rgba(27,24,18,.85);color:#f0e2bd;font:700 12px/1 "Cinzel",Georgia,serif}
.dv-rw .iv-ic{width:28px;height:28px}
.dv-rw svg{width:22px;height:22px;color:#e6c46a}
.dv-det{flex:1;min-height:0;overflow:auto}
.dv-selo{display:inline-block;margin:0 0 10px;padding:5px 10px;transform:rotate(-3deg);border:3px double #8f2a1c;border-radius:4px;color:#8f2a1c;font:700 11px/1.1 "Cinzel",Georgia,serif;letter-spacing:.1em;text-transform:uppercase;text-align:center;opacity:.9;pointer-events:none}
.dv-selo.ok{color:#2f6b1f;border-color:#2f6b1f}
.dv-ent{margin:8px 0 0;font:700 13px/1.3 Georgia,serif;color:#8f2a1c}
.dv-fita{position:absolute;right:-2px;display:flex;flex-direction:column;z-index:2}
.dv-fita{top:46px;gap:8px}
.dv-ab{position:relative;min-width:104px;height:40px;padding:0 12px 0 10px;cursor:pointer;text-align:left;font:700 10px/1 "Cinzel",Georgia,serif;letter-spacing:.1em;text-transform:uppercase;color:#e8d9b8;background:#6e1f14;border:1px solid #2a0c07;border-radius:4px 0 0 4px;box-shadow:0 2px 4px rgba(0,0,0,.5);transform:translateX(34px);transition:transform .15s;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,8px 50%)}
.dv-ab{border-radius:0;padding-left:16px}
.dv-ab.on,.dv-ab:hover{transform:translateX(26px);background:#8f2a1c}
.dv-ab:focus-visible{outline:2px solid #ffd2a3}
.dv-ab b{margin-left:6px;padding:1px 5px;border-radius:8px;background:#1b1812;color:#e6c46a;font-size:9px}
.dv-ab b:empty{display:none}
.dv-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;cursor:pointer;color:#3a2614;background:#cdb283;border:2px solid #7a5a36;font:700 16px/1 Georgia,serif;z-index:3}
.dv-x:hover,.dv-x:focus-visible{border-color:#8f2a1c;outline:none}
.dv-nav{display:none}
.dv-back.open{display:flex}
@media (max-width:720px){
  .dv-book{height:calc(var(--vh,100dvh) - 12px);padding:8px 8px 10px;flex-direction:column}
  .dv-pg{border-radius:6px;padding:12px}
  .dv-l,.dv-r{box-shadow:inset 0 0 26px rgba(107,70,30,.5);border-right:0}
  .dv-book[data-p="i"] .dv-r,.dv-book[data-p="d"] .dv-l{display:none}
  .dv-nav{display:flex;gap:6px;margin:0 0 8px}
  .dv-nav button{flex:1;min-height:40px;cursor:pointer;font:700 10px/1 "Cinzel",Georgia,serif;letter-spacing:.1em;text-transform:uppercase;color:#2a170a;background:#c4a572;border:2px solid #6b4a2a;border-radius:5px;touch-action:manipulation}
  .dv-nav button.on{background:#8f2a1c;color:#f0e2bd}
  .dv-fita{position:static;flex-direction:row;gap:6px;margin:0 44px 8px 0}
  .dv-x{top:8px;right:8px}
  .dv-ab{flex:1;min-width:0;transform:none;clip-path:none;padding:0 8px;border-radius:5px}
  .dv-ab.on,.dv-ab:hover{transform:none}
  .dv-nome{font-size:20px}
}
`;

const I_MARC = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>`;
const I_XP = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.6 6.4 6.9.6-5.2 4.5 1.6 6.8L12 16.7 6.1 20.3l1.6-6.8L2.5 9l6.9-.6z"/></svg>`;
const I_MOEDA = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#1b1812" stroke-width="1.5"/></svg>`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** todos os NPCs do jogo (para o nome aparecer em "Entregar a Garrick" mesmo fora da zona) */
const NPCS_TODOS = Object.values(ZONE_NPCS).flat();
const nomeNpc = (id: string) => nomeNpcPorId(id, NPCS_TODOS);

/** texto de um objetivo com o progresso atual, ex.: "Derrotar Esqueleto na Orla de Cinzas: 1/3" */
function linhaObjetivo(o: Objetivo, valor: number): string {
  if (o.tipo === "abater") {
    const nome = ENEMY_KINDS[o.kind as keyof typeof ENEMY_KINDS]?.name ?? o.kind;
    return `Derrotar ${nome}${o.zona !== undefined ? ` na zona ${o.zona}` : ""}: ${formatarProgresso(o, valor)}`;
  }
  if (o.tipo === "coletar") return `Ter ${ITEMS[o.itemId]?.name ?? o.itemId}: ${formatarProgresso(o, valor)}`;
  if (o.tipo === "falar") return `Conversar com ${nomeNpc(o.npc)}: ${formatarProgresso(o, valor)}`;
  if (o.tipo === "usar") return `Usar a habilidade ${TECLA_HABILIDADE[o.acao]}: ${formatarProgresso(o, valor)}`;
  if (o.tipo === "equipar") return `Equipar ${o.slot === "armor" ? "uma armadura" : o.slot}: ${formatarProgresso(o, valor)}`;
  return `Chegar ao ponto (zona ${o.zona}): ${formatarProgresso(o, valor)}`;
}

const TECLA_HABILIDADE: Record<string, string> = { skill1: "1 (Q)", skill2: "2 (W)", skill3: "3 (E)", ultimate: "final (R)" };

export function mountDiario(): DiarioUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  // o rastreador de missões fica à esquerda (rastreador.ts); o diário abre pelo menu, pela tecla J ou clicando numa missão de lá

  // painel do diário: livro aberto (índice à esquerda, missão à direita)
  const back = el("div", "qst-back dv-back");
  const card = el("div", "dv-book");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Diário de missões");
  back.append(card);
  document.body.append(back);

  let estados: QuestEstado[] = [];
  let defs: QuestDef[] = [];
  let isOpenFlag = false;
  let aba: "andamento" | "concluidas" = "andamento";
  let sel: string | null = null;
  let pagina: "i" | "d" = "i"; // celular: uma página por vez

  const fechar = () => {
    if (!isOpenFlag) return;
    isOpenFlag = false;
    back.classList.remove("open");
  };
  const abrir = () => {
    if (isOpenFlag) return;
    isOpenFlag = true;
    aba = "andamento"; // abre sempre no que está em andamento
    sel = null;
    pagina = "i";
    back.classList.add("open");
    renderDiario();
    (card.querySelector(".dv-x") as HTMLElement | null)?.focus({ preventScroll: true });
  };

  const recompensa = (d: QuestDef) => {
    const r = d.recompensa;
    const w = el("div", "dv-rew");
    const chip = (html: string, txt: string, tit: string) => {
      const c = el("span", "dv-rw");
      c.innerHTML = html;
      c.append(txt);
      c.title = tit;
      w.append(c);
    };
    if (r.xp) chip(I_XP, `${r.xp}`, "Experiência");
    if (r.ferro) chip(I_MOEDA, `${r.ferro}`, COIN_IRON.name);
    for (const it of r.itens) {
      const def = ITEMS[it.id];
      const nome = nomeRecompensaDeClasse(it.id) ?? def?.name ?? it.id;
      chip(def ? icon(def) : "", `×${it.qtd}`, nome);
    }
    return w;
  };

  const alvo = (o: Objetivo): number => ("qtd" in o ? o.qtd : 1);

  function detalhe(e: EntradaDiario): HTMLElement {
    const { def: d, est: q } = e;
    const w = el("div", "dv-det");
    const pronta = q.estado === "pronta", feita = q.estado === "entregue";
    w.append(el("h3", "dv-nome", d.nome));
    if (pronta || feita) w.append(el("div", "dv-selo" + (feita ? " ok" : ""), feita ? "Entregue" : "Pronta para entregar"));
    w.append(el("p", "dv-sub", d.texto));
    const ul = el("ul", "dv-obj");
    d.objetivos.forEach((o, i) => {
      const v = q.progresso[i] ?? 0;
      const li = el("li", pronta || feita || v >= (alvo(o)) ? "f" : "");
      li.append(el("span", "", linhaObjetivo(o, v)));
      if ((alvo(o)) > 1) {
        const bar = el("i");
        const fill = el("b");
        fill.style.width = `${Math.min(100, Math.round((v / (alvo(o))) * 100))}%`;
        bar.append(fill);
        li.append(bar);
      }
      ul.append(li);
    });
    w.append(ul);
    const quem = d.npcEntrega ?? d.npc;
    if (pronta && quem) w.append(el("p", "dv-ent", `Entregar a ${nomeNpc(quem)}`));
    if (!feita) w.append(el("h4", "dv-sec", "Recompensa"), recompensa(d));
    return w;
  }

  function renderDiario() {
    if (!isOpenFlag) return;
    card.replaceChildren();
    card.dataset.p = pagina;
    const d = agruparDiario(defs, estados);
    const lista = aba === "andamento" ? [...d.prontas, ...d.ativas] : d.entregues;
    if (!sel || !lista.some((e) => e.def.id === sel)) sel = lista[0]?.def.id ?? null;

    const x = el("button", "dv-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Fechar");
    x.onclick = fechar;

    // fitas por seção (marcadores)
    const fita = el("div", "dv-fita");
    fita.setAttribute("role", "tablist");
    const marca = (id: typeof aba, rotulo: string, qtd: number) => {
      const b = el("button", "dv-ab" + (aba === id ? " on" : ""), rotulo);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(aba === id));
      b.append(el("b", "", qtd ? String(qtd) : ""));
      b.onclick = () => { if (aba !== id) { aba = id; sel = null; pagina = "i"; renderDiario(); } };
      fita.append(b);
    };
    marca("andamento", "Missões", d.ativas.length + d.prontas.length);
    marca("concluidas", "Conquistas", d.entregues.length);

    // página esquerda: índice
    const L = el("section", "dv-pg dv-l");
    L.append(el("h2", "dv-tit", aba === "andamento" ? "Missões" : "Conquistas"));
    const ul = el("ul", "dv-list");
    const item = (e: EntradaDiario) => {
      const li = el("li");
      const b = el("button", "dv-it" + (e.def.id === sel ? " on" : "") + (e.est.estado === "entregue" ? " ok" : ""));
      b.type = "button";
      b.innerHTML = I_MARC;
      b.append(el("span", "", e.def.nome));
      b.onclick = () => { sel = e.def.id; pagina = "d"; renderDiario(); };
      li.append(b);
      ul.append(li);
    };
    if (aba === "andamento") {
      if (d.prontas.length) { ul.append(el("li", "dv-sec", "Para entregar")); d.prontas.forEach(item); }
      if (d.ativas.length) { ul.append(el("li", "dv-sec", "Em andamento")); d.ativas.forEach(item); }
    } else d.entregues.forEach(item);
    if (!lista.length) ul.append(el("li", "dv-vazio", aba === "andamento" ? "Nada por ora. Fale com os NPCs." : "Nenhuma conquista ainda."));
    L.append(ul);

    // página direita: missão selecionada
    const R = el("section", "dv-pg dv-r");
    const ent = lista.find((e) => e.def.id === sel);
    if (ent) R.append(detalhe(ent));
    else R.append(el("p", "dv-vazio", "Escolha uma página do índice."));

    // celular: navegação Índice / Página
    const nav = el("div", "dv-nav");
    for (const [id, rot] of [["i", "Índice"], ["d", "Página"]] as const) {
      const b = el("button", pagina === id ? "on" : "", rot);
      b.type = "button";
      b.onclick = () => { pagina = id; renderDiario(); };
      nav.append(b);
    }
    card.append(x, fita, nav, L, R);
  }

  back.onclick = (e) => { if (e.target === back) fechar(); };

  // J abre e fecha; Esc fecha o diário antes de outras janelas (captura, como na caixa do NPC)
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && isOpenFlag) { e.stopImmediatePropagation(); e.preventDefault(); fechar(); return; }
    if (e.code !== "KeyJ" || e.repeat || isTypingTarget()) return;
    if (isOpenFlag) { e.preventDefault(); fechar(); return; }
    // não abre por cima de outra janela (inventário, comércio, grupo, caixa de NPC, menu)
    if (document.querySelector(".gm-back.open, .iv-back.open, .ec-back.open, .qst-back.open")) return;
    e.preventDefault();
    abrir();
  }, true);

  return {
    setQuests(ev) {
      estados = ev?.quests ?? [];
      renderDiario();
    },
    setDefs(ev) {
      defs = ev?.defs ?? [];
      renderDiario();
    },
    open: abrir,
    close: fechar,
    toggle: () => (isOpenFlag ? fechar() : abrir()),
    isOpen: () => isOpenFlag,
  };
}
