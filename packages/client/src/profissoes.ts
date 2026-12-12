import { GRAUS, COLETA_MAO, GRAUS_LISTA, ITEMS, PROFISSOES, PROFISSOES_LISTA, PROFISSAO_NIVEL_MAX, PROFISSAO_XP_NIVEL, nivelProfissao, tituloProfissao, type ProfissoesEvent, type XpProfissoes, arteDoItem } from "@frixep/shared";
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
.pf-p{margin:0 0 12px}
.pf-p h3{margin:0}
.pf-sub{margin:2px 0 6px;font:400 12px/1.35 Georgia,serif;color:#9fc0e0}
.pf-bar{height:8px;border-radius:4px;background:#0b111b;border:1px solid rgba(160,200,240,.25);overflow:hidden}
.pf-bar i{display:block;height:100%;background:linear-gradient(90deg,#b8862f,#f0d27a)}
.pf-xp{margin:3px 0 6px;font:400 11px/1.3 Georgia,serif;color:#cfe0f2}
.pf-g{display:flex;align-items:center;gap:6px;margin:3px 0;font:400 12px/1.3 Georgia,serif}
.pf-g img{width:24px;height:24px;image-rendering:pixelated}
.pf-g b{min-width:84px;font-weight:700}
.pf-g.travado{opacity:.45}
.pf-up{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;pointer-events:none;text-align:center;padding:10px 22px;border-radius:8px;max-width:calc(100% - 32px);
  background:rgba(10,14,22,.92);border:1px solid #c9a45c;box-shadow:0 0 26px rgba(240,200,120,.4);color:#f4ecd2;font:700 14px/1.4 "Cinzel",Georgia,serif;animation:pf-in .25s ease-out}
.pf-up b{display:block;font-size:20px;color:#ffe3a0}
@keyframes pf-in{from{opacity:0;margin-top:12px}to{opacity:1;margin-top:0}}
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
  const card = el("div", "qst-card");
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
    (card.querySelector(".qst-x") as HTMLElement | null)?.focus({ preventScroll: true });
  };

  function render() {
    if (!aberto) return;
    const rolagem = card.querySelector(".qst-body")?.scrollTop ?? 0;
    card.replaceChildren();
    const head = el("div", "qst-head");
    const t = el("h2", "qst-title", "Profissões");
    t.append(el("small", "", "Coleta"));
    const x = el("button", "qst-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Fechar");
    x.onclick = fechar;
    head.append(t, x);
    const body = el("div", "qst-body");
    for (const p of PROFISSOES_LISTA) {
      const v = xp[p.id] ?? 0, n = nivelProfissao(v), max = n >= PROFISSAO_NIVEL_MAX;
      const de = PROFISSAO_XP_NIVEL[n - 1], ate = max ? de : PROFISSAO_XP_NIVEL[n];
      const blk = el("div", "qst-q pf-p");
      blk.dataset.prof = p.id;
      blk.append(el("h3", "", p.nome), el("p", "pf-sub", `Nível ${n} · ${tituloProfissao(p.id, n)} · ${p.area}`));
      const bar = el("div", "pf-bar"), fill = el("i");
      fill.style.width = `${max ? 100 : Math.round(((v - de) / (ate - de)) * 100)}%`;
      bar.append(fill);
      blk.append(bar, el("p", "pf-xp", max ? `${v} XP · nível máximo` : `${v} / ${ate} XP para o nível ${n + 1} (${tituloProfissao(p.id, n + 1)})`));
      const mao = el("div", "pf-g");
      const maoNome = el("b", "", COLETA_MAO.nome);
      maoNome.style.color = COLETA_MAO.cor;
      const maoImg = el("img");
      maoImg.src = `/assets/items/item_${arteDoItem(p.aMao.itemId)}.png`;
      maoImg.alt = "";
      mao.append(maoNome, maoImg, el("span", "", `${p.aMao.nome} (sem ferramenta)`));
      blk.append(mao);
      for (const g of GRAUS_LISTA) {
        const livre = n >= g.nivelNecessario;
        const row = el("div", "pf-g" + (livre ? "" : " travado"));
        const nome = el("b", "", g.nome);
        nome.style.color = g.cor;
        row.append(nome);
        const mats = p.materiais.filter((m) => m.grau === g.grau);
        for (const m of mats) {
          const im = el("img");
          im.src = `/assets/items/item_${arteDoItem(m.itemId)}.png`;
          im.alt = "";
          im.title = ITEMS[m.itemId].name;
          row.append(im);
        }
        row.append(el("span", "", mats.map((m) => m.nome).join(", ") + (livre ? "" : ` (nível ${g.nivelNecessario})`)));
        blk.append(row);
      }
      body.append(blk);
    }
    const foot = el("div", "qst-foot");
    const b = el("button", "qst-btn", "Fechar");
    b.type = "button";
    b.onclick = fechar;
    foot.append(b);
    card.append(head, body, foot);
    body.scrollTop = rolagem;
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
