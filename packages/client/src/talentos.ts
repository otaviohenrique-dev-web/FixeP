import {
  TALENTO_RAMOS, TALENTO_PORTA, talentosDaClasse, talentoEfeitoTexto, limparTalentos, podeSubirTalento, pontosLivres, pontosNoRamo, pontosGastos,
  resetCusto, type CharClass, type EscolhasTalentos, type RamoIdx, type TalentoDef,
} from "@frixep/shared";
import { isTypingTarget } from "./keys";
import { criarPonto } from "./utilidades";
import { talentoIconeHtml, ramoIconeHtml } from "./talento-art";

/**
 * Talentos (C2.3), no estilo pergaminho: os 3 ramos da classe lado a lado, cada um com estandarte e uma miniárvore vertical
 * por níveis (2 talentos de nível 1, 1 de nível 2, 1 de nível 3; os selos nos fios mostram os pontos exigidos no ramo).
 * Tocar num nó só o SELECIONA e mostra o efeito no rodapé; gastar o ponto exige o botão Confirmar.
 * O servidor decide tudo (pontos, máximo, porta, reset na cidade e tostões); o painel só mostra e pede.
 * Abre pela tecla T (PC) ou pelo item "Talentos" do menu. A tela é montada uma vez e atualizada no lugar (foco e rolagem se mantêm).
 */

export interface TalentosUi {
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  refresh(): void;
}

interface TalentosOpts {
  cls: CharClass;
  /** escolhas, resets e nível atuais (null enquanto o jogador ainda não entrou) */
  estado(): { talentos: string; resets: number; level: number } | null;
  /** o jogador está numa zona segura (cidade)? */
  cidade(): boolean;
  /** pede ao servidor +1 rank no talento */
  subir(id: string): void;
  /** pede ao servidor o reset de todos os talentos (só na cidade, pagando tostões) */
  resetar(): void;
}

const PAPEL = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .36  0 0 0 0 .24  0 0 0 0 .1  0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
/** cor de cada ramo pelo índice (as 4 classes têm 3 ramos): azul-aço, vermelho, verde */
const COR_RAMO = ["#3f5f7f", "#9a2f1f", "#4d6b35"] as const;

const CSS = `
.tl-card{--no:54px;--cel:74px;--gap:22px;position:relative;display:flex;flex-direction:column;width:min(820px,100%);max-height:calc(var(--vh,100dvh) - 24px);box-sizing:border-box;border-radius:12px;overflow:hidden;color:#3a2614;
  background-color:#d9c593;background-image:${PAPEL};border:3px solid #5b3b1e;box-shadow:0 18px 50px rgba(0,0,0,.75),inset 0 0 26px rgba(107,70,30,.45);font-family:Georgia,serif}
.tl-head{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 16px;background:#3a2614;border-bottom:2px solid #1f1308}
.tl-head h2{margin:0;flex:1;font:700 17px/1 "Cinzel",Georgia,serif;letter-spacing:.14em;color:#f1deb0}
.tl-pts{padding:6px 12px;border-radius:999px;background:#c9962b;border:2px solid #7a5a1c;color:#2a170a;font:700 12px/1 "Cinzel",Georgia,serif;letter-spacing:.04em;white-space:nowrap}
.tl-pts.zero{background:#8a7550;border-color:#5b4a2e;color:#e8d9b8}
.tl-pts.bump{animation:tl-bump .6s ease-out}
.tl-x{flex:none;width:38px;height:38px;border-radius:9px;cursor:pointer;color:#f1deb0;background:#5b3b1e;border:2px solid #8a6a3e;font:700 17px/1 Georgia,serif;touch-action:manipulation}
.tl-x:hover,.tl-x:focus-visible{border-color:#f1deb0;outline:none}
.tl-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:14px 12px 10px}
.tl-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}
.tl-col{display:flex;flex-direction:column;align-items:center;min-width:0;padding:0 6px}
.tl-col+.tl-col{border-left:2px dashed rgba(122,90,54,.5)}
.tl-ban{position:relative;width:100%;max-width:210px;padding-top:7px}
.tl-ban::before{content:"";position:absolute;left:-3px;right:-3px;top:0;height:7px;border-radius:4px;background:#5b3b1e}
.tl-ban-o{background:#2a170a;clip-path:polygon(0 0,100% 0,100% 80%,50% 100%,0 80%)}
.tl-ban-i{margin:0 2px;padding:9px 4px 22px;background:var(--rc);color:#f1deb0;text-align:center;clip-path:polygon(0 0,100% 0,100% 80%,50% 100%,0 80%);background-image:linear-gradient(180deg,rgba(255,255,255,.14),rgba(0,0,0,.12))}
.tl-ban-i svg{display:block;width:24px;height:24px;margin:0 auto 3px}
.tl-ban-n{display:block;font:700 13px/1.1 "Cinzel",Georgia,serif;letter-spacing:.08em}
.tl-ban-p{display:block;margin-top:2px;font:400 11px/1.2 Georgia,serif;opacity:.9}
.tl-arv{display:flex;flex-direction:column;align-items:center;margin-top:14px;width:100%}
.tl-row{display:flex;justify-content:center;gap:var(--gap)}
.tl-cel{display:flex;flex-direction:column;align-items:center;gap:5px;width:var(--cel)}
.tl-no{position:relative;width:var(--no);height:var(--no);padding:0;border-radius:12px;cursor:pointer;display:grid;place-items:center;color:var(--rc);background:#efe0b3;border:2px solid #5b3b1e;box-shadow:inset 0 0 8px rgba(107,70,30,.3);touch-action:manipulation;transition:transform .12s,box-shadow .15s,opacity .15s}
.tl-no:hover{transform:translateY(-1px)}
.tl-no:focus-visible{outline:none}
.tl-no .tl-ic{display:block;width:62%;height:62%}
.tl-no .tl-ic svg,.tl-no .tl-ic img{display:block;width:100%;height:100%;image-rendering:pixelated}
.tl-no .tl-ic svg{image-rendering:auto}
.tl-no.max{background:#f0d58a}
.tl-no.lock{opacity:.7;filter:saturate(.35);cursor:pointer}
.tl-no.lock.sel{opacity:1}
.tl-no.sel{box-shadow:0 0 0 3px #d9a21f,0 0 10px rgba(217,162,31,.7)}
.tl-no:focus-visible{box-shadow:0 0 0 3px #8f2a1c}
.tl-no.sel:focus-visible{box-shadow:0 0 0 3px #d9a21f,0 0 0 5px #8f2a1c}
.tl-no.brilho{animation:tl-brilho .8s ease-out}
.tl-custo{position:absolute;top:-8px;right:-8px;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#c9962b;border:2px solid #5b3b1e;color:#2a170a;font:700 11px/1 "Cinzel",Georgia,serif;pointer-events:none}
.tl-no .ut-dot{top:-5px;left:-5px}
.tl-pips{display:flex;justify-content:center;flex-wrap:wrap;gap:3px;min-height:9px}
.tl-pips i{width:9px;height:9px;border-radius:50%;border:1.5px solid #5b3b1e;box-sizing:border-box;background:transparent;transition:background .2s}
.tl-pips i.on{background:#8e2a1c;border-color:#5a1a10}
.tl-pips i.novo{animation:tl-pop .5s ease-out}
.tl-fio{position:relative;height:36px;width:calc(2*var(--cel) + var(--gap))}
.tl-fio::after{content:"";position:absolute;left:calc(50% - 1px);top:0;bottom:0;width:2px;background:#8a6a3e}
.tl-fio.fork::before{content:"";position:absolute;left:calc(var(--cel)/2);right:calc(var(--cel)/2);top:0;height:9px;border:2px solid #8a6a3e;border-top:0;box-sizing:border-box}
.tl-fio.on::after,.tl-fio.on::before{border-color:#8e2a1c;background-color:transparent}
.tl-fio.on::after{background:#8e2a1c}
.tl-selo{position:absolute;z-index:1;left:50%;top:50%;transform:translate(-50%,-30%);width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#cdb283;border:2px solid #7a5a36;color:#3a2614;font:700 11px/1 "Cinzel",Georgia,serif}
.tl-fio.on .tl-selo{background:#c9962b;border-color:#5b3b1e}
.tl-foot{display:flex;gap:14px;align-items:stretch;padding:10px 14px 12px;background:#c9b27e;border-top:3px solid #5b3b1e;box-shadow:inset 0 6px 10px -8px rgba(60,35,10,.6)}
.tl-det{flex:1;min-width:0;min-height:96px;display:flex;flex-direction:column;gap:3px}
.tl-det h3{margin:0;font:700 16px/1.15 "Cinzel",Georgia,serif;color:#2a170a}
.tl-det .sub{font:italic 400 12px/1.3 Georgia,serif;color:#5b4128}
.tl-det .ef{font:700 13px/1.35 Georgia,serif;color:#2a170a}
.tl-det .rk{font:400 12px/1.35 Georgia,serif;color:#3a2614}
.tl-det .rq{font:700 12px/1.35 Georgia,serif;color:#8e2a1c}
.tl-det .vz{margin:auto 0;font:italic 400 13px/1.4 Georgia,serif;color:#5b4128}
.tl-acts{flex:none;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-end;gap:8px;width:176px}
.tl-conf{min-height:46px;padding:6px 12px;border-radius:10px;cursor:pointer;background:linear-gradient(180deg,#e0ac3a,#c9962b);border:2px solid #5b3b1e;color:#2a170a;font:700 13px/1.15 "Cinzel",Georgia,serif;letter-spacing:.08em;touch-action:manipulation;box-shadow:0 2px 0 #5b3b1e}
.tl-conf small{display:block;margin-top:2px;font:400 10px/1.1 Georgia,serif;letter-spacing:0}
.tl-conf:hover:not(:disabled),.tl-conf:focus-visible{outline:none;filter:brightness(1.1);border-color:#2a170a}
.tl-conf:disabled{cursor:default;background:#b7a47a;color:#6b5a40;border-color:#8a7550;box-shadow:none}
.tl-lacre{min-height:40px;padding:6px 10px;border-radius:999px;cursor:pointer;color:#f1deb0;border:2px solid #5b3b1e;background:radial-gradient(circle at 30% 25%,#b8452f,#8e2a1c 55%,#6a1d12);font:700 11px/1.15 "Cinzel",Georgia,serif;letter-spacing:.05em;box-shadow:0 2px 0 #3a1008,inset 0 0 0 3px rgba(241,222,176,.12);touch-action:manipulation}
.tl-lacre:hover:not(:disabled),.tl-lacre:focus-visible{outline:none;border-color:#2a170a;filter:brightness(1.12)}
.tl-lacre:disabled{opacity:.5;cursor:default;filter:saturate(.5);box-shadow:none}
.tl-lacre.arm{background:#3a1008;animation:tl-bump .6s ease-out}
.tl-nota{margin:-2px 0 0;font:italic 400 10px/1.2 Georgia,serif;color:#5b4128;text-align:center}
@keyframes tl-bump{0%{transform:scale(1)}35%{transform:scale(1.14)}100%{transform:scale(1)}}
@keyframes tl-pop{0%{transform:scale(0)}60%{transform:scale(1.7)}100%{transform:scale(1)}}
@keyframes tl-brilho{0%{box-shadow:0 0 0 3px #d9a21f,0 0 0 rgba(255,214,90,0)}40%{box-shadow:0 0 0 3px #ffd75a,0 0 22px 6px rgba(255,214,90,.95)}100%{box-shadow:0 0 0 3px #d9a21f,0 0 10px rgba(217,162,31,.7)}}
@media (hover:hover){
  .tl-no[data-nome]:hover::after{content:attr(data-nome);position:absolute;z-index:5;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);padding:4px 8px;border-radius:6px;background:#3a2614;color:#f1deb0;font:700 11px/1.1 "Cinzel",Georgia,serif;white-space:nowrap;pointer-events:none}
}
@media (pointer:coarse){.tl-x{width:44px;height:44px}.tl-lacre{min-height:44px}}
@media (max-width:620px){
  .tl-card{--no:44px;--cel:46px;--gap:6px}
  .tl-head{padding-left:12px}.tl-head h2{font-size:15px}
  .tl-body{padding:10px 4px 8px}
  .tl-col{padding:0 3px}
  .tl-ban-n{font-size:11px;letter-spacing:.04em}.tl-ban-p{font-size:10px}.tl-ban-i svg{width:20px;height:20px}
  .tl-pips i{width:7px;height:7px}.tl-pips{gap:2px}
  .tl-custo{width:18px;height:18px;font-size:10px;top:-7px;right:-7px}
  .tl-fio{height:30px}
  .tl-foot{flex-direction:column;gap:8px;padding:8px 10px 10px}
  .tl-det{min-height:84px}
  .tl-acts{width:auto;flex-direction:row;align-items:stretch}
  .tl-acts .tl-conf{flex:1}
  .tl-acts .tl-lacre{flex:none;width:112px}
  .tl-nota{display:none}
}
@media (max-width:340px){.tl-card{--no:38px;--cel:40px;--gap:4px}}
@media (max-height:500px){
  .tl-head{padding-top:4px;padding-bottom:4px}
  .tl-foot{flex-direction:row;gap:10px;padding:6px 10px}
  .tl-det{min-height:0}
  .tl-acts{width:170px;flex-direction:column}
  .tl-acts .tl-lacre{width:auto}
}
@media (prefers-reduced-motion:reduce){.tl-pts.bump,.tl-no.brilho,.tl-pips i.novo,.tl-lacre.arm{animation:none}.tl-no,.tl-pips i{transition:none}}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** valor do bônus com n ranks: "+6%", "−4%", "+30" (vida e recurso são valores fixos) */
const valor = (t: TalentoDef, n: number): string => `${t.stat === "recarga" ? "−" : "+"}${t.porRank * n}${t.stat === "vida" || t.stat === "mana" ? "" : "%"}`;
const pts = (n: number) => `${n} ponto${n === 1 ? "" : "s"}`;

interface NoRef { t: TalentoDef; no: HTMLButtonElement; pips: HTMLElement[]; ponto: HTMLElement }

export function mountTalentos(opts: TalentosOpts): TalentosUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  const talentos = talentosDaClasse(opts.cls);
  const ramos = TALENTO_RAMOS[opts.cls];

  const back = el("div", "qst-back tl-back");
  const card = el("div", "tl-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Talentos");
  back.append(card);
  document.body.append(back);

  // cabeçalho
  const head = el("div", "tl-head");
  const pill = el("span", "tl-pts");
  const x = el("button", "tl-x", "×");
  x.type = "button";
  x.setAttribute("aria-label", "Fechar");
  head.append(el("h2", "", "Talentos"), pill, x);

  // ramos
  const cols = el("div", "tl-cols");
  const nos: NoRef[] = [];
  const bandPts: HTMLElement[] = [];
  const fios: { fio: HTMLElement; ramo: RamoIdx; tier: 1 | 2 | 3 }[] = [];
  ([0, 1, 2] as RamoIdx[]).forEach((r) => {
    const col = el("section", "tl-col");
    col.style.setProperty("--rc", COR_RAMO[r]);
    col.setAttribute("aria-label", ramos[r].nome);
    const ban = el("div", "tl-ban");
    const bo = el("div", "tl-ban-o");
    const bi = el("div", "tl-ban-i");
    bi.insertAdjacentHTML("beforeend", ramoIconeHtml(opts.cls, r));
    const bp = el("span", "tl-ban-p");
    bandPts.push(bp);
    bi.append(el("span", "tl-ban-n", ramos[r].nome), bp);
    bo.append(bi);
    ban.append(bo);
    ban.title = ramos[r].descricao;
    const arv = el("div", "tl-arv");
    ([1, 2, 3] as const).forEach((tier) => {
      const doNivel = talentos.filter((t) => t.ramo === r && t.tier === tier);
      if (tier > 1) {
        const fio = el("div", "tl-fio" + (tier === 2 ? " fork" : ""));
        const selo = el("span", "tl-selo", String(TALENTO_PORTA[tier]));
        selo.title = `Exige ${pts(TALENTO_PORTA[tier])} no ramo`;
        fio.append(selo);
        arv.append(fio);
        fios.push({ fio, ramo: r, tier });
      }
      const linha = el("div", "tl-row");
      for (const t of doNivel) {
        const cel = el("div", "tl-cel");
        const no = el("button", "tl-no");
        no.type = "button";
        no.dataset.nome = t.nome;
        no.dataset.id = t.id;
        const ic = el("span", "tl-ic");
        ic.innerHTML = talentoIconeHtml(t.id);
        const ponto = criarPonto(false);
        ponto.hidden = true;
        no.append(ic, el("span", "tl-custo", String(t.custo)), ponto);
        no.addEventListener("click", () => { sel = t.id; armado(false); update(); });
        const pipsBox = el("div", "tl-pips");
        pipsBox.setAttribute("aria-hidden", "true");
        const pips: HTMLElement[] = [];
        for (let i = 0; i < t.max; i++) { const p = el("i"); pips.push(p); pipsBox.append(p); }
        cel.append(no, pipsBox);
        linha.append(cel);
        nos.push({ t, no, pips, ponto });
      }
      arv.append(linha);
    });
    col.append(ban, arv);
    cols.append(col);
  });
  const body = el("div", "tl-body");
  body.append(cols);

  // rodapé: detalhe do nó + Confirmar + lacre de reset
  const det = el("div", "tl-det");
  det.setAttribute("aria-live", "polite");
  const conf = el("button", "tl-conf");
  conf.type = "button";
  const lacre = el("button", "tl-lacre");
  lacre.type = "button";
  const nota = el("p", "tl-nota");
  const acts = el("div", "tl-acts");
  acts.append(conf, lacre, nota);
  const foot = el("div", "tl-foot");
  foot.append(det, acts);
  card.append(head, body, foot);

  let aberto = false;
  let sel: string | null = null; // só o painel guarda; o estado de verdade é do servidor
  let prev: { ranks: Record<string, number>; livres: number } | null = null;
  let armTimer = 0;
  let reiniciando = false;

  function armado(v: boolean) {
    reiniciando = v;
    clearTimeout(armTimer);
    if (v) armTimer = window.setTimeout(() => { reiniciando = false; update(); }, 4000);
  }

  function restart(e: HTMLElement, cls: string) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }

  function update() {
    const st = opts.estado();
    const level = st?.level ?? 1;
    const esc: EscolhasTalentos = limparTalentos(st?.talentos, opts.cls, level);
    const livres = pontosLivres(esc, opts.cls, level);
    const cidade = opts.cidade();
    const gastos = pontosGastos(esc, opts.cls);

    pill.textContent = livres > 0 ? `${livres} ponto${livres === 1 ? "" : "s"} livre${livres === 1 ? "" : "s"}` : "Sem pontos livres";
    pill.classList.toggle("zero", livres <= 0);
    if (prev && prev.livres !== livres) restart(pill, "bump");

    ([0, 1, 2] as RamoIdx[]).forEach((r) => { bandPts[r].textContent = pts(pontosNoRamo(esc, opts.cls, r)); });
    for (const f of fios) f.fio.classList.toggle("on", pontosNoRamo(esc, opts.cls, f.ramo) >= TALENTO_PORTA[f.tier]);

    const ranks: Record<string, number> = {};
    for (const n of nos) {
      const t = n.t;
      const rank = esc[t.id] ?? 0;
      ranks[t.id] = rank;
      const falta = TALENTO_PORTA[t.tier] - pontosNoRamo(esc, opts.cls, t.ramo);
      const pode = podeSubirTalento(esc, opts.cls, level, t.id).ok;
      n.no.classList.toggle("lock", falta > 0);
      n.no.classList.toggle("max", rank >= t.max);
      n.no.classList.toggle("sel", sel === t.id);
      n.no.setAttribute("aria-pressed", String(sel === t.id));
      n.no.setAttribute("aria-label", `${t.nome}, rank ${rank} de ${t.max}, custo ${pts(t.custo)} por rank${falta > 0 ? ", bloqueado" : ""}`);
      n.ponto.hidden = !pode;
      n.pips.forEach((p, i) => p.classList.toggle("on", i < rank));
      if (prev && rank > (prev.ranks[t.id] ?? 0)) { restart(n.no, "brilho"); restart(n.pips[rank - 1], "novo"); }
    }
    prev = { ranks, livres };

    // detalhe do nó selecionado
    det.replaceChildren();
    const n = nos.find((o) => o.t.id === sel);
    let motivo = "Selecione um talento";
    let pode = false;
    if (!n) {
      det.append(el("p", "vz", "Toque num talento para ver o que ele faz."));
    } else {
      const t = n.t;
      const rank = ranks[t.id];
      const falta = TALENTO_PORTA[t.tier] - pontosNoRamo(esc, opts.cls, t.ramo);
      const h = el("h3", "", t.nome);
      det.append(h, el("span", "sub", `${ramos[t.ramo].nome} · nível ${t.tier}`), el("span", "ef", `${talentoEfeitoTexto(t)} · máx. ${t.max}`));
      det.append(el("span", "rk", rank >= t.max ? `Rank ${rank}/${t.max} (máximo) · agora ${valor(t, rank)}`
        : `Rank ${rank}/${t.max} · agora ${valor(t, rank)} · próximo ${valor(t, rank + 1)} · custa ${pts(t.custo)}`));
      if (falta > 0) det.append(el("span", "rq", `Bloqueado: exige ${pts(TALENTO_PORTA[t.tier])} no ramo (faltam ${falta}).`));
      pode = podeSubirTalento(esc, opts.cls, level, t.id).ok;
      motivo = rank >= t.max ? "Rank máximo" : falta > 0 ? `Faltam ${falta} pt no ramo` : livres < t.custo ? (livres <= 0 ? "Sem ponto livre" : `Precisa de ${t.custo} pontos`) : "";
    }
    conf.disabled = !pode;
    conf.replaceChildren(document.createTextNode(pode ? "Confirmar" : "Atribuir ponto"));
    if (n && pode) conf.append(el("small", "", `+1 rank · −${pts(n.t.custo)}`));
    else conf.append(el("small", "", motivo));
    conf.title = pode ? `Gastar ${pts(n!.t.custo)} em ${n!.t.nome}` : motivo;

    // reset (só na cidade, com tostões; pede um segundo toque)
    const custo = resetCusto(st?.resets ?? 0);
    const podeReset = cidade && gastos > 0;
    if (!podeReset) reiniciando = false;
    lacre.disabled = !podeReset;
    lacre.classList.toggle("arm", reiniciando);
    lacre.textContent = reiniciando ? "Toque de novo para zerar" : `Resetar · ${custo} tostões`;
    lacre.title = !cidade ? "Só dá para resetar na cidade (Brasalume)." : gastos === 0 ? "Nenhum talento gasto para resetar." : `Resetar zera todos os talentos. Custa ${custo} tostões.`;
    nota.textContent = !cidade ? "Reset só na cidade (Brasalume)" : gastos === 0 ? "Nenhum talento gasto" : "Zera todos os talentos";
  }

  conf.addEventListener("click", () => { if (sel && !conf.disabled) opts.subir(sel); });
  lacre.addEventListener("click", () => {
    if (lacre.disabled) return;
    if (!reiniciando) { armado(true); update(); return; }
    armado(false);
    opts.resetar();
    update();
  });

  function open() {
    if (aberto) return;
    aberto = true;
    prev = null; // abrir não anima
    back.classList.add("open");
    update();
    x.focus({ preventScroll: true });
  }
  function close() {
    if (!aberto) return;
    aberto = false;
    armado(false);
    back.classList.remove("open");
  }

  x.addEventListener("click", close);
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && aberto) { e.preventDefault(); return close(); }
    if (e.code !== "KeyT" || e.repeat || isTypingTarget()) return;
    if (aberto) close(); else open();
  });

  return { open, close, toggle: () => (aberto ? close() : open()), isOpen: () => aberto, refresh: () => { if (aberto) update(); } };
}
