import {
  CLASS_DEFS, ITEMS, classAction, VARIACAO_SLOTS, VARIACAO_NIVEL, VARIACAO_TEXT, variacoesDaClasse, variacaoDesbloqueada, limparEscolhas,
  type CharClass, type VariacaoSlot, type SkillKey,
} from "@frixep/shared";
import { isTypingTarget } from "./keys";
import { iconeVariacao, iconeBase, nomeBase } from "./icones-variacoes";

/**
 * Variações de habilidade (C2.2), em pergaminho (mesmo estilo de Talentos e Builds). Uma seção por slot (Q, W, E) com fita vermelha;
 * cada variação é um quadrado com ícone e nome curto. Tocar SÓ seleciona; o rodapé mostra o efeito completo e o botão "Aplicar"
 * é o único que envia a troca ao servidor (Msg.Variacao, que confere cidade, combate, nível e classe de novo).
 * A seção E mostra só as variações da E da arma equipada (as das outras armas ficam guardadas, sem efeito).
 * Abre pela tecla V (PC) ou pelo item "Variações" do menu. O estado vem do servidor (campo variacoes do jogador).
 */

export interface VariacoesUi {
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  refresh(): void;
  /** o servidor recusou trocar agora (duelo, morte): a pílula mostra o motivo por alguns segundos */
  bloqueio(texto: string): void;
}

interface VariacoesOpts {
  cls: CharClass;
  /** escolhas e nível atuais (null enquanto o jogador ainda não entrou) */
  estado(): { variacoes: string; level: number } | null;
  /** o jogador está numa zona segura (cidade)? */
  cidade(): boolean;
  /** a E da arma equipada: skill que ela dá (null sem arma da classe) e o nome da arma */
  arma(): { acao: SkillKey | null; nome: string };
  /** pede ao servidor a variação (id null = base) */
  escolher(slot: VariacaoSlot, id: string | null): void;
}

const BLOQUEIO_MS = 8000;
const FEEDBACK_MS = 2500;

const CSS = `
.vr-card{position:relative;display:flex;flex-direction:column;width:min(560px,100%);max-height:calc(var(--vh,100dvh) - 24px);border-radius:12px;overflow:hidden;
  background:#d9c593;border:3px solid #5b3b1e;box-shadow:0 18px 50px rgba(0,0,0,.7),inset 0 0 40px rgba(107,70,30,.35);color:#3a2614;font-family:Georgia,serif}
.vr-head{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 16px;background:#3a2614;border-bottom:2px solid #5b3b1e}
.vr-title{margin:0;flex:none;font:700 14px/1 "Cinzel",Georgia,serif;letter-spacing:.2em;text-transform:uppercase;font-variant:small-caps;color:#f1deb0}
.vr-pilula{flex:0 1 auto;min-width:0;margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:62%;padding:5px 12px;border-radius:999px;background:#c9962b;color:#2a170a;font:700 11px/1.1 "Cinzel",Georgia,serif;letter-spacing:.04em;text-align:center}
.vr-pilula.off{background:#8a6a3e;color:#f1deb0}
.vr-x{flex:none;width:40px;height:40px;border-radius:10px;cursor:pointer;background:#5b3b1e;color:#f1deb0;border:2px solid #8a6a3e;font:700 18px/1 Georgia,serif;touch-action:manipulation}
.vr-x:hover,.vr-x:focus-visible{border-color:#ffd27a;outline:none}
.vr-body{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;min-height:0;padding:14px 14px 8px}
.vr-sec{padding:0 0 12px;margin-bottom:12px;border-bottom:2px dashed #b79c6c}
.vr-sec:last-child{border-bottom:0;margin-bottom:0}
.vr-fita{position:relative;display:flex;align-items:center;gap:8px;min-height:38px;margin:0 -8px 10px;padding:0 24px;background:#8e2a1c;color:#f1deb0;clip-path:polygon(0 0,100% 0,calc(100% - 9px) 50%,100% 100%,0 100%,9px 50%);filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
.vr-tec{flex:none;width:24px;height:24px;border-radius:6px;background:#efe0b3;color:#5b3b1e;display:flex;align-items:center;justify-content:center;font:700 14px/1 "Cinzel",Georgia,serif}
.vr-hab{flex:1 1 auto;min-width:0;font:700 13px/1.1 "Cinzel",Georgia,serif;letter-spacing:.06em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vr-sub{margin:-4px 0 8px;font:italic 12px/1.3 Georgia,serif;color:#6b5a40;display:flex;align-items:center;gap:6px}
.vr-sub svg{width:14px;height:14px;flex:none}
.vr-grade{display:flex;flex-wrap:wrap;gap:10px 8px}
.vr-v{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;width:64px;padding:0;background:transparent;border:0;cursor:pointer;font:inherit;color:#3a2614;touch-action:manipulation}
.vr-q{position:relative;width:50px;height:50px;box-sizing:border-box;border-radius:10px;display:flex;align-items:center;justify-content:center;background:#efe0b3;border:2px solid #5b3b1e}
.vr-q svg{width:78%;height:78%}
.vr-q img{width:100%;height:100%;object-fit:contain;border-radius:8px}
.vr-n{font:700 11px/1.15 Georgia,serif;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;max-width:100%}
.vr-dot{position:absolute;right:-4px;top:-4px;width:12px;height:12px;border-radius:50%;background:#e6b422;border:2px solid #5b3b1e;box-sizing:border-box}
.vr-v.sel .vr-q{box-shadow:0 0 0 3px #e6b422}
.vr-v.lock .vr-q{background:#c3b184;opacity:.65}
.vr-v.lock .vr-n{opacity:.65}
.vr-v:hover .vr-q,.vr-v:focus-visible .vr-q{border-color:#8e2a1c}
.vr-v:focus-visible{outline:none}
.vr-rodape{display:flex;align-items:center;gap:12px;padding:9px 14px 11px;border-top:2px solid #5b3b1e;background:#c9b27e;min-height:78px}
.vr-info{flex:1 1 auto;min-width:0}
.vr-info b{display:block;font:700 13px/1.2 "Cinzel",Georgia,serif;color:#3a2614;letter-spacing:.04em}
.vr-info span{display:block;margin-top:3px;font:12px/1.3 Georgia,serif;color:#3a2614;overflow-wrap:anywhere;max-height:6.5em;overflow-y:auto}
.vr-info span.fb{color:#2c5a1f;font-weight:700}
.vr-aplicar{flex:none;min-width:92px;min-height:44px;padding:6px 14px;border-radius:999px;cursor:pointer;background:#8e2a1c;color:#f1deb0;border:2px solid #5b3b1e;font:700 12px/1.1 "Cinzel",Georgia,serif;letter-spacing:.08em;text-transform:uppercase;touch-action:manipulation}
.vr-aplicar:disabled{background:#a89468;color:#6b5a40;cursor:default}
.vr-aplicar:not(:disabled):hover,.vr-aplicar:not(:disabled):focus-visible{border-color:#ffd27a;outline:none}
@media (max-width:700px){.vr-card{max-height:calc(var(--vh,100dvh) - 12px)}.vr-head{gap:6px;padding-left:12px}.vr-title{letter-spacing:.08em;font-size:13px}.vr-pilula{font-size:10px;padding:4px 8px;letter-spacing:0;max-width:none}.vr-body{padding:12px 10px 6px}.vr-v{width:60px}}
@media (max-height:500px){.vr-body{padding-top:8px}.vr-rodape{min-height:0}}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const TECLA: Record<VariacaoSlot, string> = { skill1: "Q", skill2: "W", e: "E" };
const CADEADO = `<svg viewBox="0 0 24 24" fill="none" stroke="#6b5a40" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;

interface Opcao { id: string | null; nome: string; txt: string; icone: string }

export function mountVariacoes(opts: VariacoesOpts): VariacoesUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  const back = el("div", "qst-back vr-back");
  const card = el("div", "vr-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Variações de habilidade");
  back.append(card);
  document.body.append(back);

  let aberto = false;
  let sel: { slot: VariacaoSlot; id: string | null } | null = null;
  let pendente: { slot: VariacaoSlot; id: string | null } | null = null; // pedido enviado, esperando o servidor confirmar
  let feedbackAte = 0;
  let feedbackTxt = "";
  let bloqueioTxt = "";
  let bloqueioAte = 0;
  let timer = 0;

  function opcoesDoSlot(slot: VariacaoSlot, acaoE: SkillKey | null): Opcao[] {
    const base = iconeBase(opts.cls, slot, acaoE);
    const out: Opcao[] = [{ id: null, nome: "Base", txt: "A habilidade como é.", icone: base }];
    if (slot === "e" && !acaoE) return out;
    for (const v of variacoesDaClasse(opts.cls)) {
      if (v.slot !== slot) continue;
      if (slot === "e" && v.acao !== acaoE) continue; // só as da E da arma equipada
      out.push({ id: v.id, nome: v.nome, txt: VARIACAO_TEXT[v.id] ?? "", icone: iconeVariacao(v) });
    }
    return out;
  }

  function render() {
    const st = opts.estado();
    const rolagem = (card.querySelector(".vr-body") as HTMLElement | null)?.scrollTop ?? 0;
    card.replaceChildren();

    const cidade = opts.cidade();
    const bloqueio = Date.now() < bloqueioAte ? bloqueioTxt : "";
    const livre = cidade && !bloqueio;

    const topo = el("div", "vr-head");
    topo.append(el("h2", "vr-title", "Variações"));
    topo.append(el("span", "vr-pilula" + (livre ? "" : " off"), !cidade ? "Fora da cidade: só leitura" : bloqueio || "Cidade: livre para trocar"));
    const x = el("button", "vr-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Fechar");
    x.addEventListener("click", close);
    topo.append(x);

    const corpo = el("div", "vr-body");
    const level = st?.level ?? 1;
    const escolhas = limparEscolhas(st?.variacoes, opts.cls, level);
    const arma = opts.arma();

    // confirmação do servidor: o pedido virou a escolha atual
    if (pendente && (escolhas[pendente.slot] ?? null) === pendente.id) {
      feedbackTxt = "Aplicada!";
      feedbackAte = Date.now() + FEEDBACK_MS;
      pendente = null;
    }

    let selOpt: Opcao | null = null;
    let selLiberada = true;
    let selAtual = false;
    for (const slot of VARIACAO_SLOTS) {
      const liberada = variacaoDesbloqueada(slot, level);
      const nomeHab = nomeBase(opts.cls, slot, arma.acao) ?? "Habilidade da arma";
      const sec = el("section", "vr-sec");
      const fita = el("div", "vr-fita");
      fita.append(el("span", "vr-tec", TECLA[slot]), el("span", "vr-hab", nomeHab));
      sec.append(fita);
      if (slot === "e") {
        const sub = el("div", "vr-sub");
        sub.append(el("span", "", arma.acao ? `Arma: ${arma.nome}` : "Equipe uma arma para ver as variações da E"));
        if (!liberada) { sub.append(el("span", "", `· libera no nível ${VARIACAO_NIVEL.e}`)); sub.insertAdjacentHTML("beforeend", CADEADO); }
        sec.append(sub);
      } else if (!liberada) {
        const sub = el("div", "vr-sub");
        sub.append(el("span", "", `Libera no nível ${VARIACAO_NIVEL[slot]}`));
        sub.insertAdjacentHTML("beforeend", CADEADO);
        sec.append(sub);
      }

      const grade = el("div", "vr-grade");
      for (const o of opcoesDoSlot(slot, arma.acao)) {
        const usada = (escolhas[slot] ?? null) === o.id;
        const marcada = !!sel && sel.slot === slot && sel.id === o.id;
        if (marcada) { selOpt = o; selLiberada = liberada; selAtual = usada; }
        const b = el("button", "vr-v" + (marcada ? " sel" : "") + (liberada ? "" : " lock"));
        b.type = "button";
        b.setAttribute("aria-pressed", String(marcada));
        b.setAttribute("aria-label", `${TECLA[slot]}: ${o.nome}${usada ? " (em uso)" : ""}${liberada ? "" : " (bloqueada)"}`);
        const q = el("span", "vr-q");
        q.innerHTML = o.icone;
        if (usada) q.append(el("i", "vr-dot"));
        b.append(q, el("span", "vr-n", o.nome));
        b.addEventListener("click", () => { sel = { slot, id: o.id }; feedbackAte = 0; render(); });
        grade.append(b);
      }
      sec.append(grade);
      corpo.append(sec);
    }

    // rodapé: leitura do selecionado + único botão que envia a troca
    const rod = el("div", "vr-rodape");
    const info = el("div", "vr-info");
    const aplicar = el("button", "vr-aplicar", "Aplicar");
    aplicar.type = "button";
    if (selOpt) {
      const o = selOpt as Opcao;
      let txt = o.txt;
      if (sel && sel.slot === "e" && o.id && arma.acao) txt = `${classAction(opts.cls, arma.acao).name}: ${txt}`;
      info.append(el("b", "", o.nome), el("span", "", txt));
      let motivo = "";
      if (selAtual) motivo = "Em uso";
      else if (!selLiberada) motivo = "Bloqueada";
      else if (!cidade) motivo = "Só na cidade";
      else if (bloqueio) motivo = "Indisponível";
      aplicar.disabled = !!motivo;
      if (motivo) aplicar.textContent = motivo;
      aplicar.addEventListener("click", () => {
        if (!sel || aplicar.disabled) return;
        pendente = { slot: sel.slot, id: sel.id };
        opts.escolher(sel.slot, sel.id);
        window.setTimeout(() => { if (pendente) { pendente = null; if (aberto) render(); } }, 1500); // o servidor recusou: some a espera
      });
    } else {
      info.append(el("b", "", "Escolha uma variação"), el("span", "", "Toque num quadrado para ler o efeito; depois use Aplicar."));
      aplicar.disabled = true;
    }
    if (Date.now() < feedbackAte) { info.querySelector("span")?.remove(); info.append(el("span", "fb", feedbackTxt)); }
    rod.append(info, aplicar);

    card.append(topo, corpo, rod);
    corpo.scrollTop = rolagem;

    clearTimeout(timer);
    const proximo = Math.max(feedbackAte, bloqueioAte) - Date.now();
    if (aberto && proximo > 0) timer = window.setTimeout(() => { if (aberto) render(); }, proximo + 20);
  }

  function open() {
    if (aberto) return;
    aberto = true;
    back.classList.add("open");
    render();
    (card.querySelector(".vr-x") as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function close() {
    if (!aberto) return;
    aberto = false;
    clearTimeout(timer);
    back.classList.remove("open");
  }

  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && aberto) { e.preventDefault(); return close(); }
    if (e.code !== "KeyV" || e.repeat || isTypingTarget()) return;
    if (aberto) close(); else open();
  });

  return {
    open, close, toggle: () => (aberto ? close() : open()), isOpen: () => aberto,
    refresh: () => { if (aberto) render(); },
    bloqueio: (texto) => { bloqueioTxt = /duelo/i.test(texto) ? "Em duelo: termine" : "Troque na cidade"; bloqueioAte = Date.now() + BLOQUEIO_MS; pendente = null; if (aberto) render(); },
  };
}
