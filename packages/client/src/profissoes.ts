import { GRAUS, GRAUS_LISTA, ITEMS, PROFISSOES, PROFISSOES_LISTA, PROFISSAO_NIVEL_MAX, PROFISSAO_XP_NIVEL, nivelProfissao, tituloProfissao, type ProfissoesEvent, type XpProfissoes, arteDoItem } from "@frixep/shared";
import { isTypingTarget } from "./keys";

/**
 * Painel das profissões de coleta (tecla P e atalho "Ofícios"): nível, título, XP e materiais por grau, e o aviso de nível novo.
 * Só mostra o que o servidor mandou. Usa as classes .qst-* da caixa de NPC (quests.ts), que precisa estar montada antes.
 */
export interface ProfissoesUi {
  onEvent(ev: ProfissoesEvent): void;
  nivel(id: keyof typeof PROFISSOES): number;
  toggle(): void;
  isOpen(): boolean;
}

const CSS = `
.pf-card{width:min(720px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:#d9c593;border:3px solid #5b3b1e;border-radius:10px;color:#3a2614;font:400 13px/1.35 Georgia,serif;overflow:hidden}
.pf-h{background:#3a2614;color:#e8d29a;padding:10px 16px;display:flex;justify-content:space-between;align-items:center}
.pf-h h2{margin:0;font:500 15px "Cinzel",Georgia,serif;letter-spacing:2px;text-transform:uppercase}
.pf-h small{font-size:12px;margin-left:10px;letter-spacing:0;text-transform:none}
.pf-x{background:none;border:0;color:#e8d29a;font-size:22px;cursor:pointer;line-height:1}
.pf-b{display:grid;grid-template-columns:210px minmax(0,1fr);min-height:0;flex:1;overflow:hidden}
.pf-l{border-right:2px solid #5b3b1e;padding:10px;display:flex;flex-direction:column;gap:8px;background:#cdb985;overflow-y:auto}
.pf-i{border:2px solid #5b3b1e;border-radius:8px;padding:8px;background:#e6d6a8;cursor:pointer;display:flex;gap:8px;align-items:center;color:inherit;font:inherit;text-align:left;width:100%}
.pf-i.on{background:#f2e4b8;border-color:#c9962b;box-shadow:0 0 0 2px #c9962b}
.pf-ic{width:34px;height:34px;border-radius:8px;background:#3a2614;display:flex;align-items:center;justify-content:center;flex:none}
.pf-ic img{width:24px;height:24px;image-rendering:pixelated}
.pf-i .t{flex:1;min-width:0}.pf-i .t span{display:block;font-size:13px;line-height:1.2}.pf-i .t em{font-style:normal;font-size:11px}
.pf-bar{height:7px;background:#a98f55;border-radius:4px;margin-top:4px;overflow:hidden}
.pf-bar i{display:block;height:100%;background:#8e2a1c}
.pf-r{padding:14px 16px;overflow-y:auto}
.pf-r h3{margin:0;font:500 17px Georgia,serif}
.pf-sub{font-size:12px}
.pf-big{height:10px;margin-top:8px}
.pf-xp{font-size:12px;margin-top:3px}
.pf-t{display:flex;gap:6px;margin:12px 0}
.pf-tb{flex:1;text-align:center;padding:6px 4px;border:2px solid #5b3b1e;border-radius:8px;font:inherit;font-size:13px;cursor:pointer;background:#e6d6a8;color:inherit}
.pf-tb.on{background:#3a2614;color:#e8d29a}
.pf-tb.lock{opacity:.6}
.pf-gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
.pf-gr.lock{opacity:.55;margin-top:10px}
.pf-c{border:2px solid #5b3b1e;border-radius:8px;background:#f2e4b8;padding:10px 6px;text-align:center;font-size:13px}
.pf-c .pf-ic{margin:0 auto 6px;width:44px;height:44px}.pf-c .pf-ic img{width:32px;height:32px}
.pf-n{background:#e6d6a8;border:2px dashed #5b3b1e;border-radius:8px;padding:10px;font-size:13px;margin-top:10px}
.pf-f{border-top:2px solid #5b3b1e;padding:8px 16px;text-align:right;background:#cdb985}
.pf-btn{background:#8e2a1c;color:#f2e4b8;border:2px solid #5b3b1e;border-radius:8px;padding:6px 18px;font:inherit;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
.pf-up{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;pointer-events:none;text-align:center;padding:10px 22px;border-radius:8px;max-width:calc(100% - 32px);
  background:rgba(10,14,22,.92);border:1px solid #c9a45c;box-shadow:0 0 26px rgba(240,200,120,.4);color:#f4ecd2;font:700 14px/1.4 "Cinzel",Georgia,serif;animation:pf-in .25s ease-out}
.pf-up b{display:block;font-size:20px;color:#ffe3a0}
@keyframes pf-in{from{opacity:0;margin-top:12px}to{opacity:1;margin-top:0}}
@media (max-width:600px){.pf-b{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
 .pf-l{flex-direction:row;border-right:0;border-bottom:2px solid #5b3b1e;overflow-x:auto;overflow-y:hidden}.pf-i{width:auto;min-width:150px;flex:none}}
@media (prefers-reduced-motion:reduce){.pf-up{animation:none}}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export function mountProfissoes(aoSubir?: () => void): ProfissoesUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);
  const back = el("div", "qst-back pf-back");
  const card = el("div", "pf-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Profissões de coleta");
  back.append(card);
  document.body.append(back);

  let xp: XpProfissoes = {};
  let aberto = false;
  let aviso: HTMLElement | null = null;

  const fechar = () => { aberto = false; back.classList.remove("open"); };
  const abrir = () => {
    aberto = true;
    back.classList.add("open");
    render();
    (card.querySelector(".pf-x") as HTMLElement | null)?.focus({ preventScroll: true });
  };

  let sel: keyof typeof PROFISSOES = PROFISSOES_LISTA[0].id;
  let grau = 0; // 0 = Aventureiro (coleta sem ferramenta); 1.. = GRAUS_LISTA[grau-1]

  const icone = (itemId: string, cls = "pf-ic") => {
    const d = el("div", cls), im = el("img");
    im.src = `/assets/items/item_${arteDoItem(itemId)}.png`;
    im.alt = "";
    d.append(im);
    return d;
  };
  const barra = (pct: number, cls = "") => {
    const b = el("div", "pf-bar " + cls), f = el("i");
    f.style.width = `${pct}%`;
    b.append(f);
    return b;
  };
  const prog = (id: keyof typeof PROFISSOES) => {
    const v = xp[id] ?? 0, n = nivelProfissao(v), max = n >= PROFISSAO_NIVEL_MAX;
    const de = PROFISSAO_XP_NIVEL[n - 1], ate = max ? de : PROFISSAO_XP_NIVEL[n];
    return { v, n, max, ate, pct: max ? 100 : Math.round(((v - de) / (ate - de)) * 100) };
  };

  function render() {
    if (!aberto) return;
    const rolagem = card.querySelector(".pf-r")?.scrollTop ?? 0;
    card.replaceChildren();
    const head = el("div", "pf-h");
    const t = el("h2", "", "Profissões");
    t.append(el("small", "", "Coleta"));
    const x = el("button", "pf-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Fechar");
    x.onclick = fechar;
    head.append(t, x);

    const lista = el("div", "pf-l");
    for (const p of PROFISSOES_LISTA) {
      const g = prog(p.id);
      const it = el("button", "pf-i" + (p.id === sel ? " on" : ""));
      it.type = "button";
      it.dataset.prof = p.id;
      it.onclick = () => { sel = p.id; grau = 0; render(); };
      const tx = el("div", "t");
      tx.append(el("span", "", p.nome), el("em", "", `Nível ${g.n}`), barra(g.pct));
      it.append(icone(p.aMao.itemId), tx);
      lista.append(it);
    }

    const p = PROFISSOES[sel], g = prog(sel);
    const det = el("div", "pf-r");
    det.dataset.prof = sel;
    det.append(el("h3", "", p.nome), el("div", "pf-sub", `${tituloProfissao(sel, g.n)} · ${p.area}`), barra(g.pct, "pf-big"),
      el("div", "pf-xp", g.max ? `${g.v} XP · nível máximo` : `${g.v} / ${g.ate} XP para o nível ${g.n + 1} (${tituloProfissao(sel, g.n + 1)})`));
    const abas = el("div", "pf-t");
    const nomes = ["Aventureiro", ...GRAUS_LISTA.map((gr) => gr.nome)];
    nomes.forEach((nome, k) => {
      const need = k === 0 ? 1 : GRAUS_LISTA[k - 1].nivelNecessario;
      const trava = g.n < need;
      const b = el("button", "pf-tb" + (k === grau ? " on" : "") + (trava ? " lock" : ""), (trava ? "🔒 " : "") + nome);
      b.type = "button";
      b.onclick = () => { grau = k; render(); };
      abas.append(b);
    });
    det.append(abas);
    const need = grau === 0 ? 1 : GRAUS_LISTA[grau - 1].nivelNecessario;
    const trava = g.n < need;
    const itens = grau === 0 ? [p.aMao] : p.materiais.filter((m) => m.grau === GRAUS_LISTA[grau - 1].grau);
    if (trava) det.append(el("div", "pf-n", `🔒 Desbloqueia no nível ${need} desta profissão. Você já pode ver o que vai coletar.`));
    const grade = el("div", "pf-gr" + (trava ? " lock" : ""));
    for (const m of itens) {
      const c = el("div", "pf-c");
      c.title = ITEMS[m.itemId].name;
      c.append(icone(m.itemId), el("span", "", m.nome));
      grade.append(c);
    }
    det.append(grade);
    if (!trava) det.append(el("div", "pf-n", grau === 0 ? "Pode ser coletado sem ferramenta." : "Exige a ferramenta da profissão equipada."));

    const corpo = el("div", "pf-b");
    corpo.append(lista, det);
    const foot = el("div", "pf-f");
    const b = el("button", "pf-btn", "Fechar");
    b.type = "button";
    b.onclick = fechar;
    foot.append(b);
    card.append(head, corpo, foot);
    det.scrollTop = rolagem;
  }

  back.onclick = (e) => { if (e.target === back) fechar(); };
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && aberto) { e.stopImmediatePropagation(); e.preventDefault(); fechar(); return; }
    if (e.code !== "KeyP" || e.repeat || e.ctrlKey || e.metaKey || isTypingTarget()) return;
    if (aberto) { e.preventDefault(); fechar(); return; }
    if (document.querySelector(".gm-back.open, .iv-back.open, .ec-back.open, .qst-back.open")) return;
    e.preventDefault();
    abrir();
  }, true);

  return {
    onEvent(ev) {
      xp = ev?.xp ?? {};
      render();
      if (!ev?.subiu) return;
      const { id, nivel } = ev.subiu;
      aviso?.remove();
      const box = (aviso = el("div", "pf-up"));
      box.setAttribute("role", "status");
      box.append(el("b", "", tituloProfissao(id, nivel)), el("span", "", `${PROFISSOES[id].nome}: nível ${nivel} · grau ${GRAUS[nivel].nome} liberado`));
      document.body.append(box);
      window.setTimeout(() => box.remove(), 4500);
      aoSubir?.();
    },
    nivel: (id) => nivelProfissao(xp[id] ?? 0),
    toggle: () => (aberto ? fechar() : abrir()),
    isOpen: () => aberto,
  };
}
