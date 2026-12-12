import {
  LOADOUT_SLOTS, LOADOUT_NOME_MAX, limparLoadouts, validarLoadout, variacaoPorId, VARIACAO_SLOTS, TALENTO_RAMOS, pontosNoRamo, EQUIP_SLOT_NAME, ITEMS,
  type CharClass, type Loadouts, type EquipSlot, type RamoIdx,
} from "@frixep/shared";
import { isTypingTarget } from "./keys";
import { COR_RAMO, TECLA_BUILD, PECAS_FICHA, nomeHabilidadeBuild, iconeHabilidadeBuild, iconePecaBuild, iconePecaVazia } from "./icones-builds";

/**
 * Builds (C2.4), em pergaminho. Até 3 fichas por personagem; cada uma guarda as variações de Q/W/E e os talentos, e
 * (opcional) o equipamento. Dois botões por ficha: Salvar e Aplicar. Uma caixa no rodapé decide se o equipamento vai junto:
 *  - marcada: Salvar também grava as peças vestidas (Msg.LoadoutEquipSalvar) e Aplicar também veste as salvas (Msg.LoadoutEquipAplicar);
 *  - desmarcada: o equipamento não é tocado.
 * Só na cidade e fora de combate: o servidor decide e recusa com o motivo (o painel mostra o último motivo recusado).
 * Abre pela tecla B (PC) ou pelo item "Builds" do menu. Três fichas lado a lado; no celular, uma por vez com rolagem.
 */

export interface BuildsUi {
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  /** o servidor recusou trocar de build agora (combate, duelo, morte): o painel mostra o motivo por alguns segundos */
  bloqueio(texto: string): void;
}

interface BuildsOpts {
  cls: CharClass;
  /** builds guardados e nível atual (null enquanto o jogador ainda não entrou) */
  estado(): { loadouts: string; level: number } | null;
  /** o jogador está numa zona segura (cidade)? */
  cidade(): boolean;
  salvar(slot: number): void;
  aplicar(slot: number): void;
  renomear(slot: number, nome: string): void;
  salvarEquip(slot: number): void;
  aplicarEquip(slot: number): void;
}

interface FichaUi {
  sec: HTMLElement;
  fita: HTMLElement;
  nome: HTMLInputElement;
  selo: HTMLElement;
  corpo: HTMLElement;
  motivo: HTMLElement;
  salvar: HTMLButtonElement;
  aplicar: HTMLButtonElement;
}

const PREF_EQUIP = "frixep.builds.equip";
const BLOQUEIO_MS = 8000;

const CSS = `
.bd-card{position:relative;display:flex;flex-direction:column;width:min(860px,100%);max-height:calc(var(--vh,100dvh) - 24px);border-radius:12px;overflow:hidden;
  background:#d9c593;border:3px solid #5b3b1e;box-shadow:0 18px 50px rgba(0,0,0,.7),inset 0 0 40px rgba(107,70,30,.35);color:#3a2614;font-family:Georgia,serif}
.bd-head{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 16px;background:#3a2614;border-bottom:2px solid #5b3b1e}
.bd-title{margin:0;flex:none;font:700 14px/1 "Cinzel",Georgia,serif;letter-spacing:.2em;text-transform:uppercase;font-variant:small-caps;color:#f1deb0}
.bd-pilula{flex:0 1 auto;min-width:0;margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:60%;padding:5px 12px;border-radius:999px;background:#c9962b;color:#2a170a;font:700 11px/1.1 "Cinzel",Georgia,serif;letter-spacing:.04em;text-align:center}
.bd-pilula.off{background:#8a6a3e;color:#f1deb0}
.bd-x{flex:none;width:40px;height:40px;border-radius:10px;cursor:pointer;background:#5b3b1e;color:#f1deb0;border:2px solid #8a6a3e;font:700 18px/1 Georgia,serif;touch-action:manipulation}
.bd-x:hover,.bd-x:focus-visible{border-color:#ffd27a;outline:none}
.bd-body{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;min-height:0;padding:16px 12px 10px}
.bd-grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.bd-ficha{position:relative;display:flex;flex-direction:column;gap:8px;min-width:0;padding:0 10px 10px;background:#e8d9ab;border:2px solid #5b3b1e;border-radius:10px;box-shadow:inset 0 0 18px rgba(107,70,30,.25)}
.bd-ficha.vazia{background:rgba(232,217,171,.35);border:2px dashed #d3bf8b;border-color:#b79c6c;align-items:center;justify-content:center;text-align:center;gap:4px;padding:22px 10px 12px;min-height:250px}
.bd-fita{position:relative;margin:-2px -12px 2px;height:40px;background:#8e2a1c;clip-path:polygon(0 0,100% 0,calc(100% - 9px) 50%,100% 100%,0 100%,9px 50%);filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
.bd-ficha.guardada .bd-fita{background:#6b5a3a}
.bd-nome{display:block;width:100%;height:100%;padding:0 34px;box-sizing:border-box;border:0;background:transparent;color:#f1deb0;text-align:center;font:700 13px/1 "Cinzel",Georgia,serif;letter-spacing:.06em;text-overflow:ellipsis}
.bd-nome:focus-visible{outline:2px solid #ffd27a;outline-offset:-4px;background:rgba(0,0,0,.2)}
.bd-selo{position:absolute;right:-6px;top:-10px;padding:3px 8px;border-radius:999px;background:#c9962b;color:#2a170a;border:2px solid #5b3b1e;font:700 9px/1 "Cinzel",Georgia,serif;letter-spacing:.08em;text-transform:uppercase;z-index:2}
.bd-selo:empty{display:none}
.bd-fila{display:flex;flex-direction:column;gap:3px}
.bd-rot{font:700 9px/1 "Cinzel",Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#6b5a40}
.bd-linha{display:flex;gap:5px;flex-wrap:wrap}
.bd-q,.bd-r,.bd-p{position:relative;flex:none;width:44px;height:44px;box-sizing:border-box;border-radius:9px;display:flex;align-items:center;justify-content:center;background:#2b1d10;border:2px solid #5b3b1e;color:#f1deb0}
.bd-q svg,.bd-p svg{width:78%;height:78%}
.bd-q img,.bd-p img{width:100%;height:100%;object-fit:contain;border-radius:7px}
.bd-q .bd-tec{position:absolute;left:2px;top:1px;font:700 9px/1 "Cinzel",Georgia,serif;color:#e6c46a;text-shadow:0 1px 2px #000}
.bd-q .bd-dot{position:absolute;right:3px;top:3px;width:8px;height:8px;border-radius:50%;background:#e6b422;border:1px solid #2a170a}
.bd-q.nada{background:transparent;border:2px dashed #b79c6c;color:#8a6a3e}
.bd-r{color:#fff;font:700 16px/1 "Cinzel",Georgia,serif;text-shadow:0 1px 2px rgba(0,0,0,.7);flex-direction:column;gap:1px;border-color:rgba(0,0,0,.35)}
.bd-r small{font:400 8px/1 Georgia,serif;opacity:.85;text-shadow:none}
.bd-r.nada{background:transparent!important;border:2px dashed #b79c6c;color:#8a6a3e;text-shadow:none}
.bd-p{width:34px;height:34px;background:#2b1d10}
.bd-p .iv-ic{width:100%;height:100%;filter:none}
.bd-p.nada{background:transparent;border:2px dashed #b79c6c;opacity:.7}
.bd-p.nada svg{width:70%;height:70%;opacity:.6}
.bd-acoes{display:flex;gap:6px;margin-top:auto}
.bd-btn{flex:1 1 0;min-height:44px;padding:6px 8px;border-radius:8px;cursor:pointer;background:#ead9ae;color:#3a2614;border:2px solid #5b3b1e;font:700 12px/1.2 "Cinzel",Georgia,serif;letter-spacing:.05em;touch-action:manipulation}
.bd-btn.ouro{background:#c9962b;color:#2a170a}
.bd-btn:disabled{opacity:.45;cursor:default;filter:saturate(.6)}
.bd-btn:not(:disabled):hover,.bd-btn:not(:disabled):focus-visible{border-color:#8e2a1c;outline:none}
.bd-motivo{margin:0;min-height:13px;font:italic 11px/1.2 Georgia,serif;color:#8e2a1c;text-align:center}
.bd-mais{font:700 44px/1 "Cinzel",Georgia,serif;color:#b79c6c}
.bd-vnome{font:700 14px/1.2 "Cinzel",Georgia,serif;color:#6b5a40}
.bd-vtag{font:italic 12px/1.2 Georgia,serif;color:#8a6a3e;margin-bottom:8px}
.bd-vazia-btn{flex:none;width:100%;max-width:170px}
.bd-rodape{padding:9px 14px 11px;border-top:2px solid #5b3b1e;background:#cdb283}
.bd-opcao{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;font:700 12px/1.25 Georgia,serif;color:#3a2614}
.bd-opcao input{flex:none;width:22px;height:22px;accent-color:#8e2a1c;cursor:pointer}
@media (max-width:700px){
  .bd-card{max-height:calc(var(--vh,100dvh) - 12px)}
  .bd-pilula{font-size:10px;padding:4px 9px}
  .bd-grade{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;padding:10px 4px 6px;margin:0 -4px;-webkit-overflow-scrolling:touch}
  .bd-ficha{flex:0 0 84%;scroll-snap-align:center}
  .bd-ficha.vazia{min-height:230px}
}
@media (max-height:500px){.bd-body{padding-top:14px}.bd-ficha.vazia{min-height:0}}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export function mountBuilds(opts: BuildsOpts): BuildsUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  const back = el("div", "qst-back bd-back");
  const card = el("div", "bd-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Builds");
  back.append(card);
  document.body.append(back);

  let aberto = false;
  let timer: number | undefined;
  let bloqueioTxt = "";
  let bloqueioAte = 0;
  let incluirEq = true;
  try { incluirEq = localStorage.getItem(PREF_EQUIP) !== "0"; } catch { /* sem armazenamento: usa o padrão */ }

  // cabeçalho: título, estado (cidade/bloqueio) e fechar
  const topo = el("div", "bd-head");
  topo.append(el("h2", "bd-title", "Builds"));
  const pilula = el("span", "bd-pilula");
  topo.append(pilula);
  const x = el("button", "bd-x", "×");
  x.type = "button";
  x.setAttribute("aria-label", "Fechar");
  x.addEventListener("click", close);
  topo.append(x);

  // corpo: três fichas (montadas uma vez; render só atualiza o conteúdo)
  const corpo = el("div", "bd-body");
  const grade = el("div", "bd-grade");
  const fichas: FichaUi[] = [];
  for (let i = 0; i < LOADOUT_SLOTS; i++) {
    const sec = el("section", "bd-ficha");
    sec.setAttribute("aria-label", `Build ${i + 1}`);
    const fita = el("div", "bd-fita");
    const nome = el("input", "bd-nome");
    nome.type = "text";
    nome.maxLength = LOADOUT_NOME_MAX;
    nome.setAttribute("aria-label", `Nome da build ${i + 1} (clique para renomear)`);
    fita.append(nome);
    const selo = el("span", "bd-selo");
    const conteudo = el("div", "bd-fila");
    const motivo = el("p", "bd-motivo");
    const acoes = el("div", "bd-acoes");
    const salvar = el("button", "bd-btn", "Salvar");
    salvar.type = "button";
    const aplicar = el("button", "bd-btn ouro", "Aplicar");
    aplicar.type = "button";
    acoes.append(salvar, aplicar);
    sec.append(selo, fita, conteudo, acoes, motivo);
    grade.append(sec);
    nome.addEventListener("change", () => opts.renomear(i, nome.value.trim()));
    nome.addEventListener("keydown", (e) => { if (e.key === "Enter") nome.blur(); });
    salvar.addEventListener("click", () => {
      opts.salvar(i);
      if (incluirEq) opts.salvarEquip(i); // o servidor ordena as duas mensagens e aplica a mesma regra de cidade/combate
      setTimeout(render, 250);
    });
    aplicar.addEventListener("click", () => {
      const sl = lido().slots[i];
      if (sl.salvo) opts.aplicar(i);
      if (incluirEq && sl.equipSalvo) opts.aplicarEquip(i);
      setTimeout(render, 250);
    });
    fichas.push({ sec, fita, nome, selo, corpo: conteudo, motivo, salvar, aplicar });
  }
  corpo.append(grade);

  // rodapé: opção única do equipamento
  const rodape = el("div", "bd-rodape");
  const opcao = el("label", "bd-opcao");
  const caixa = el("input");
  caixa.type = "checkbox";
  caixa.checked = incluirEq;
  caixa.addEventListener("change", () => {
    incluirEq = caixa.checked;
    try { localStorage.setItem(PREF_EQUIP, incluirEq ? "1" : "0"); } catch { /* ignora */ }
    render();
  });
  opcao.append(caixa, el("span", "", "Incluir equipamento ao salvar e aplicar"));
  rodape.append(opcao);
  card.append(topo, corpo, rodape);

  const lido = (): Loadouts => limparLoadouts(opts.estado()?.loadouts ?? "{}", opts.cls);

  const quadrado = (cls: string, html: string, titulo: string): HTMLElement => {
    const q = el("span", cls);
    q.innerHTML = html; // SVG/IMG fixos do próprio código (icones-builds.ts)
    q.title = titulo;
    return q;
  };
  const fileira = (rotulo: string, itens: HTMLElement[]): HTMLElement => {
    const f = el("div", "bd-fila");
    const l = el("div", "bd-linha");
    l.append(...itens);
    f.append(el("span", "bd-rot", rotulo), l);
    return f;
  };

  function render() {
    const st = opts.estado();
    const level = st?.level ?? 1;
    const lo = lido();
    const cidade = opts.cidade();
    const bloqueio = Date.now() < bloqueioAte ? bloqueioTxt : "";
    const livre = cidade && !bloqueio;
    pilula.textContent = !cidade ? "Fora da cidade: bloqueado" : bloqueio ? bloqueio : "Cidade: livre para aplicar";
    pilula.className = "bd-pilula" + (livre ? "" : " off");
    caixa.checked = incluirEq;
    const motivoGeral = !cidade ? "Só na cidade" : bloqueio ? "Em combate" : "";

    fichas.forEach((f, i) => {
      const sl = lo.slots[i];
      const emUso = lo.ativo === i;
      const preenchida = sl.salvo || !!sl.equipSalvo;
      f.sec.className = "bd-ficha" + (preenchida ? (emUso ? "" : " guardada") : " vazia");
      f.fita.style.display = preenchida ? "" : "none";
      f.selo.textContent = emUso ? "Em uso" : "";
      if (document.activeElement !== f.nome) f.nome.value = sl.nome; // não atropela o que o jogador está digitando
      f.corpo.replaceChildren();
      if (!preenchida) {
        f.corpo.className = "";
        f.corpo.append(el("div", "bd-mais", "+"), el("div", "bd-vnome", `Build ${i + 1}`), el("div", "bd-vtag", "Vazio"));
        f.salvar.textContent = "Salvar aqui";
        f.salvar.className = "bd-btn bd-vazia-btn";
        f.aplicar.style.display = "none";
        f.salvar.disabled = !livre;
        f.salvar.title = livre ? "Grava as habilidades e os talentos de agora nesta build" : motivoGeral;
        f.motivo.textContent = livre ? "" : motivoGeral;
        f.sec.append(f.salvar, f.motivo);
        return;
      }
      f.corpo.className = "bd-fila";
      f.salvar.textContent = "Salvar";
      f.salvar.className = "bd-btn";
      f.aplicar.style.display = "";
      if (f.salvar.parentElement !== f.aplicar.parentElement || !f.salvar.parentElement) {
        const acoes = f.aplicar.parentElement ?? el("div", "bd-acoes");
        if (!acoes.parentElement) { acoes.className = "bd-acoes"; f.sec.append(acoes, f.motivo); }
        acoes.prepend(f.salvar);
      }

      // habilidades Q/W/E (só as variações; D/R/F das peças não são salvas)
      const qs = VARIACAO_SLOTS.map((s) => {
        const id = sl.salvo ? sl.variacoes[s] : undefined;
        const v = id ? variacaoPorId(id) : undefined;
        const nomeHab = nomeHabilidadeBuild(opts.cls, s, id) ?? "Habilidade da arma";
        const q = quadrado(sl.salvo ? "bd-q" : "bd-q nada", sl.salvo ? iconeHabilidadeBuild(opts.cls, s, id) : "", sl.salvo ? `${TECLA_BUILD[s]}: ${v ? `${v.nome} (variação de ${nomeHab})` : `${nomeHab} (base)`}` : "Sem habilidades salvas");
        q.insertAdjacentHTML("afterbegin", `<span class="bd-tec">${TECLA_BUILD[s]}</span>`);
        if (v) q.insertAdjacentHTML("beforeend", `<span class="bd-dot"></span>`);
        return q;
      });
      f.corpo.append(fileira("Habilidades", qs));

      // talentos: um quadradinho por ramo, na cor do ramo, com os pontos gastos
      const ramos = TALENTO_RAMOS[opts.cls];
      const rs = ([0, 1, 2] as RamoIdx[]).map((r) => {
        const pts = sl.salvo ? pontosNoRamo(sl.talentos, opts.cls, r) : 0;
        const q = quadrado(sl.salvo ? "bd-r" : "bd-r nada", sl.salvo ? `${pts}<small>pts</small>` : "–", sl.salvo ? `${ramos[r].nome}: ${pts} ponto(s)` : "Sem talentos salvos");
        if (sl.salvo) q.style.background = COR_RAMO[r];
        return q;
      });
      f.corpo.append(fileira("Talentos", rs));

      // equipamento salvo: ícone da peça; tracejado onde não foi salvo
      const slots: EquipSlot[] = sl.equip?.offhand ? [...PECAS_FICHA, "offhand"] : [...PECAS_FICHA];
      const ps = slots.map((s) => {
        const snap = sl.equipSalvo ? sl.equip?.[s] : undefined;
        const nomeSlot = EQUIP_SLOT_NAME[s];
        return snap
          ? quadrado("bd-p", iconePecaBuild(snap.id), `${nomeSlot}: ${ITEMS[snap.id]?.name ?? snap.id}`)
          : quadrado("bd-p nada", iconePecaVazia(s), `${nomeSlot}: não salvo`);
      });
      f.corpo.append(fileira("Equipamento", ps));

      // botões e motivo
      const ok = validarLoadout(sl, opts.cls, level);
      const soEquip = !sl.salvo && incluirEq && !!sl.equipSalvo;
      let porque = motivoGeral;
      if (!porque && emUso) porque = "Já em uso";
      if (!porque && sl.salvo && !ok.ok) porque = ok.error;
      if (!porque && !sl.salvo && !soEquip) porque = "Sem habilidades salvas";
      f.salvar.disabled = !livre;
      f.salvar.title = livre ? (incluirEq ? "Grava habilidades, talentos e o equipamento de agora" : "Grava habilidades e talentos de agora (o equipamento fica como está)") : motivoGeral;
      f.aplicar.disabled = !!porque;
      f.aplicar.title = porque || (incluirEq && sl.equipSalvo ? "Troca habilidades e talentos e veste o equipamento salvo" : "Troca habilidades e talentos (sem custo)");
      f.motivo.textContent = porque;
    });
  }

  function open() {
    if (aberto) return;
    aberto = true;
    back.classList.add("open");
    render();
    timer = window.setInterval(render, 700); // acompanha o servidor (cidade, build aplicado, nível)
    x.focus({ preventScroll: true });
  }
  function close() {
    if (!aberto) return;
    aberto = false;
    back.classList.remove("open");
    if (timer !== undefined) window.clearInterval(timer);
    timer = undefined;
  }

  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && aberto) { e.preventDefault(); return close(); }
    if (e.code !== "KeyB" || e.repeat || isTypingTarget()) return;
    if (aberto) close(); else open();
  });

  return {
    open, close, toggle: () => (aberto ? close() : open()), isOpen: () => aberto,
    bloqueio: (texto) => { bloqueioTxt = /duelo/i.test(texto) ? "Em duelo: termine" : /morto/i.test(texto) ? "Você está morto" : "Em combate: espere"; bloqueioAte = Date.now() + BLOQUEIO_MS; if (aberto) render(); },
  };
}
