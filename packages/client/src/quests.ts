import {
  ITEMS, nomeRecompensaDeClasse, ENEMY_KINDS, COIN_IRON, ZONE_NPCS, nomeNpcPorId, listarMissoesNpc, missoesDoNpc, textoRequisito,
  type NpcDef, type QuestDef, type QuestEstado, type QuestEvent, type QuestDefsEvent, type Objetivo, type MissaoBloqueada, arteDoItem } from "@frixep/shared";
import { ABA_MISSOES, button, list, mountNpcPanel, row, title } from "./npcpanel";

/**
 * Caixa de quest do NPC (C1.2): mostra a oferta, o progresso, "pronta para entregar" ou "já entregue", com Aceitar,
 * Entregar e Fechar. Não decide nada: o servidor valida nível, pré-requisitos, distância, mochila e recompensa.
 * A caixa só mostra o que o servidor mandou (quest_estado e quest_defs) e a última recusa (notice).
 *
 * A lista tem seções: prontas para entregar, em andamento e disponíveis (as que dá para pegar agora) ficam ACIMA de uma
 * divisória; abaixo dela ficam as indisponíveis (nível ou missão anterior), apagadas, com cadeado e o requisito ao lado.
 * Quando o requisito é cumprido a missão sobe. A regra de quem vai para onde é de shared/missoes_npc.ts (a mesma dos marcadores do NPC).
 */
export interface QuestUi {
  /** abre a caixa se o NPC dá ou recebe alguma quest; devolve false se não tiver nenhuma (aí o painel comum abre) */
  open(npc: NpcDef): boolean;
  temMissoes(npc: NpcDef): boolean;
  close(): void;
  isOpen(): boolean;
  setQuests(ev: QuestEvent): void;
  setDefs(ev: QuestDefsEvent): void;
  /** refaz a lista com a caixa aberta (o nível do jogador mudou e pode ter liberado missões) */
  refresh(): void;
  /** recusa ou aviso do servidor: aparece na caixa, se ela estiver aberta */
  notice(text: string, ok: boolean): void;
}

const CSS = `
.qst-back{position:fixed;inset:0;z-index:22;display:none;align-items:center;justify-content:center;background:rgba(2,5,11,.6);padding:12px;font-family:"Cinzel",Georgia,serif}
.qst-back.open{display:flex}
.qst-card{width:min(480px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;border-radius:8px;color:#dbeaff;
  background:linear-gradient(180deg,rgba(20,34,52,.98),rgba(6,12,20,.99));border:1px solid rgba(255,150,70,.45);box-shadow:0 18px 50px rgba(0,0,0,.75)}
.qst-head{display:flex;align-items:center;gap:10px;padding:12px 14px 8px}
.qst-title{margin:0;flex:1;font-size:14px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#ffb072}
.qst-title small{display:block;margin-top:3px;font:400 11px/1.2 Georgia,serif;letter-spacing:.02em;text-transform:none;color:#9fc0e0}
.qst-x{min-width:44px;min-height:44px;border-radius:50%;cursor:pointer;color:#bcd8f5;background:transparent;border:1px solid rgba(160,200,240,.3);font:700 18px/1 Georgia,serif}
.qst-body{overflow:auto;padding:0 14px 6px;display:flex;flex-direction:column;gap:10px;min-height:0;-webkit-overflow-scrolling:touch}
.qst-q{padding:10px;border-radius:6px;background:rgba(6,12,20,.7);border:1px solid rgba(160,200,240,.18)}
.qst-q h3{margin:0 0 4px;font:700 13px/1.25 "Cinzel",Georgia,serif;color:#f4e6b8}
.qst-st{display:inline-block;margin:2px 0 6px;font:700 10px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#9fc0e0}
.qst-st.ok{color:#9fe0a8}.qst-st.go{color:#ffd08a}.qst-st.bad{color:#ff9d8a}
.qst-q p{margin:0 0 6px;font:400 13px/1.45 Georgia,serif;color:#dbeaff}
.qst-q ul{margin:0 0 6px;padding-left:18px;font:400 12px/1.5 Georgia,serif;color:#bcd8f5}
.qst-rew{font:400 12px/1.45 Georgia,serif;color:#e6c27a}
/* conversa do NPC (missões de conversar): uma fala por vez */
.qst-fala{margin:8px 0 2px;padding:10px 12px;border-radius:8px;background:linear-gradient(180deg,rgba(40,30,16,.55),rgba(14,10,6,.6));border:1px solid rgba(201,164,92,.45);border-left:3px solid #c9a45c}
.qst-fala b{display:block;margin-bottom:4px;font:700 11px/1 "Cinzel",Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#e9cf8f}
.qst-fala p{margin:0;font:italic 400 14px/1.5 Georgia,serif;color:#f4ecd8;animation:qst-fala-in .35s ease-out}
.qst-fala small{display:block;margin-top:6px;font:400 10px/1 Georgia,serif;color:#8fa6c0;text-align:right}
@keyframes qst-fala-in{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}
.qst-aviso{margin:0;padding:10px;border-radius:6px;font:400 13px/1.45 Georgia,serif;color:#c9b98f;border:1px dashed rgba(201,164,92,.45);background:rgba(6,12,20,.5)}
.qst-q .qst-act{margin-top:8px}
.qst-btn{min-height:44px;padding:0 16px;border-radius:6px;cursor:pointer;font:700 12px/1 "Cinzel",Georgia,serif;letter-spacing:.1em;text-transform:uppercase;color:#eaf4ff;
  background:linear-gradient(180deg,rgba(24,40,60,.85),rgba(7,13,22,.92));border:1px solid rgba(255,150,70,.4);touch-action:manipulation}
.qst-btn:hover:not(:disabled){border-color:#ff9a4d}
.qst-btn:disabled{opacity:.4;cursor:default}
.qst-btn.primary{border-color:#ffb072;color:#fff3dc}
.qst-btn:focus-visible,.qst-x:focus-visible{outline:2px solid #ffd2a3;outline-offset:2px}
.qst-msg{margin:0;padding:8px 14px;font:400 12px/1.4 Georgia,serif;color:#9fc0e0;min-height:0}
.qst-msg.bad{color:#ff9d8a}.qst-msg.ok{color:#9fe0a8}
.qst-foot{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;padding:10px 14px 14px;border-top:1px solid rgba(160,200,240,.15)}
@media (max-height:500px){.qst-card{max-height:calc(100dvh - 12px)}}
/* lista de missões do NPC em seções (pergaminho): prontas, em andamento e disponíveis; abaixo da divisória, as indisponíveis.
   Seletores com ".np" (e a classe da linha) para vencer as regras base de npcpanel.ts, que carrega depois desta folha. */
.np h3.qst-sec{margin:14px 0 7px;font-size:12.5px;letter-spacing:.07em;text-transform:uppercase}
.np h3.qst-sec:first-child{margin-top:0}
.np h3.qst-sec-e{color:var(--ok)}
.np h3.qst-sec-a{color:#8a5a12}
.np h3.qst-sec-d{color:#7a5300}
.np h3.qst-sec-d:after{height:3px;background:linear-gradient(90deg,var(--brass),transparent)}
.np .np-row.qst-row{min-height:50px}
.np .np-row.qst-disp:not([aria-pressed=true]){background:linear-gradient(90deg,#f6e1a0,var(--card) 78%);border-color:#b8923a}
.np .np-row.qst-pronta:not([aria-pressed=true]){background:linear-gradient(90deg,#d9e7c2,var(--card) 78%)}
.qst-selo{flex:none;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;background:var(--wood2);border:2px solid var(--brass);font:700 19px/1 "Cinzel",Georgia,serif}
.qst-selo.e{color:#ffd24a;text-shadow:0 0 6px #ffb000}
.qst-selo.q{color:#dfe4ec;text-shadow:0 0 5px #9aa6b8}
.qst-selo.a{color:#d9bf8e;font-size:15px;letter-spacing:-1px}
/* divisória: faixa de madeira com o rótulo; tudo o que vem depois dela ainda não dá para pegar */
.np h3.qst-div{flex-wrap:wrap;gap:4px 8px;margin:16px -6px 10px;padding:8px 12px;border-top:2px solid var(--brass);border-bottom:2px solid var(--brass);background:repeating-linear-gradient(0deg,#4a2e1a 0 13px,#432916 13px 14px);color:#f4e6b8;font:700 12.5px/1.2 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 3px 0 #0003;--hole:#432916}
.np h3.qst-div:after{display:none}
.np h3.qst-div:first-child{margin-top:0}
.qst-div small{margin-left:auto;font:italic 400 11px/1.2 Georgia,serif;letter-spacing:0;text-transform:none;color:#d9bf8e}
.np .np-row>.qst-cad,.qst-cad{flex:none;width:28px;height:28px;display:grid;place-items:center;color:#8f8467}
.qst-div .qst-cad{width:18px;height:18px;color:#d9bf8e}
.qst-cad svg{width:100%;height:100%}
.qst-cad .qst-hole{fill:var(--hole,#e2d6b9)}
/* indisponíveis: apagadas (sem cor viva), cadeado e o requisito curto ao lado; tocar mostra o requisito, não há botão de aceitar */
.np .np-row.qst-lk{min-height:50px;background:#e2d6b9;border-color:#b5a784;border-left-color:#a89c82;color:#5b5039;box-shadow:none}
.np .np-row.qst-lk b{color:#5b5039}
.np .np-row.qst-lk[aria-pressed=true]{background:#ece0c3;border-color:var(--line);box-shadow:0 0 0 2px #c9a45c99}
.np .np-end.qst-req{max-width:55%;padding:3px 9px;border:1px solid #a89878;border-radius:11px;background:#d4c7a7;color:#4f452e;font:700 11.5px/1.25 "Cinzel",Georgia,serif;white-space:normal;text-align:right}
.np p.qst-mais{margin:2px 4px 10px;text-align:center;color:var(--mut);font:italic 400 12px/1.4 Georgia,serif}
.np .qst-falta{color:var(--no);font-weight:700}
@media (max-width:620px){
  .np .np-row.qst-lk{flex-wrap:wrap;row-gap:2px}
  .np .np-end.qst-req{flex-basis:100%;max-width:none;margin:0 0 0 36px;text-align:left}
}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const RETRATO: Partial<Record<NpcDef["kind"], string>> = { merchant: "npc_merchant", smith: "npc_smith", auctioneer: "npc_auctioneer" };
const SAUDACAO: Record<NpcDef["kind"], string> = { merchant: "Tenho serviço para quem não tem medo de sujar as botas.", smith: "Antes do martelo, um favor.", auctioneer: "Há trabalho que não se leiloa.", ferido: "Você... me ajude." };
/** cor da borda de cada linha da lista (a das indisponíveis é cinza apagado) */
const COR = { pronta: "#2f6b24", andamento: "#b7791f", disponivel: "#c9a45c", bloqueada: "#a89c82" } as const;
/** selo da linha: o mesmo sinal do marcador sobre o NPC no mundo ("!" dourado = entregar, "?" prata = aceitar); "…" = em curso */
const SELO = { pronta: ["e", "!"], disponivel: ["q", "?"], andamento: ["a", "…"] } as const;

/** cadeado desenhado em SVG (sem arte nova): herda a cor do texto; o furo da fechadura usa --hole (a cor do fundo) */
function cadeado(): HTMLElement {
  const w = el("span", "qst-cad");
  w.setAttribute("aria-hidden", "true");
  w.innerHTML = '<svg viewBox="0 0 16 16" focusable="false"><path d="M4.6 7.2V5.2a3.4 3.4 0 0 1 6.8 0v2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><rect x="2.6" y="7" width="10.8" height="8" rx="1.6" fill="currentColor"/><circle cx="8" cy="10.4" r="1.15" class="qst-hole"/><rect x="7.4" y="10.8" width="1.2" height="2.4" rx=".5" class="qst-hole"/></svg>';
  return w;
}

const SLOT_HABILIDADE: Record<string, string> = { skill1: "1 (Q)", skill2: "2 (W)", skill3: "3 (E)", ultimate: "final (R)" };
const SLOT_NOME: Record<string, string> = { weapon: "uma arma", armor: "uma armadura", helmet: "um elmo", boots: "botas", cape: "uma capa" };

/** texto de um objetivo com o progresso atual, ex.: "Esqueleto (Orla de Cinzas): 1/3" */
export function linhaObjetivo(o: Objetivo, valor: number): string {
  if (o.tipo === "abater") {
    const nome = ENEMY_KINDS[o.kind as keyof typeof ENEMY_KINDS]?.name ?? o.kind;
    return `Derrotar ${nome}${o.zona !== undefined ? ` na zona ${o.zona}` : ""}: ${Math.min(valor, o.qtd)}/${o.qtd}`;
  }
  if (o.tipo === "coletar") return `Ter ${ITEMS[o.itemId]?.name ?? o.itemId}: ${Math.min(valor, o.qtd)}/${o.qtd}`;
  if (o.tipo === "usar") return `Usar a habilidade ${SLOT_HABILIDADE[o.acao]}: ${Math.min(valor, o.qtd)}/${o.qtd}`;
  if (o.tipo === "equipar") return `Equipar ${SLOT_NOME[o.slot]}: ${valor >= 1 ? "feito" : "falta"}`;
  if (o.tipo === "falar") return `Conversar com ${nomeNpcPorId(o.npc, Object.values(ZONE_NPCS).flat())}: ${valor >= 1 ? "feito" : "falta"}`;
  return `Chegar ao ponto (zona ${o.zona}): ${valor >= 1 ? "feito" : "falta"}`;
}

export function mountQuests(opts: {
  send(type: string, payload: unknown): void;
  getLevel(): number;
  /** abre o comércio do NPC (botão "Negociar"), para quem tem loja ou ferraria */
  onTrade(npc: NpcDef): void;
}): QuestUi {
  const style = el("style");
  style.textContent = CSS;
  document.head.append(style);

  const back = el("div", "qst-back");
  const card = el("div", "qst-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  back.append(card);
  document.body.append(back);

  let npc: NpcDef | null = null;
  let msg = { text: "", ok: true };
  let estados = new Map<string, QuestEstado>();
  let defs = new Map<string, QuestDef>();

  const close = () => {
    back.classList.remove("open");
    npc = null;
    msg = { text: "", ok: true };
  };
  back.onclick = (e) => { if (e.target === back) close(); };
  // Esc fecha esta caixa antes que outras janelas
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && npc && back.classList.contains("open")) { e.stopImmediatePropagation(); e.preventDefault(); close(); }
  }, true);

  /** missões que este NPC dá ou recebe (as dele e as de outro NPC que ele recebe, já aceitas ou prontas) */
  const estadoDeId = (id: string) => estados.get(id)?.estado;
  const doNpc = (id: string) => missoesDoNpc(id, defs.values(), estadoDeId);
  const nomeQuest = (qid: string) => defs.get(qid)?.nome ?? qid;
  // conversa das missões de conversar: em que fala o jogador está e quais conversas ele já ouviu até o fim
  const falaPos = new Map<string, number>();
  const falaLida = new Set<string>();
  let escolhida = ""; // missão aberta na bancada
  const temConversa = (d: QuestDef) => !!d.fala?.length && !!npc && d.objetivos.some((o) => o.tipo === "falar" && o.npc === npc!.id);

  /** undefined = ainda não aceitou (contrato entregue volta a ficar disponível) */
  const estadoDe = (d: QuestDef) => { const q = estados.get(d.id); return d.repetivel && q?.estado === "entregue" ? undefined : q?.estado; };
  const nomeNpc = (id: string) => nomeNpcPorId(id, Object.values(ZONE_NPCS).flat());

  function render() {
    if (!npc || !back.classList.contains("open")) return;
    const n = npc;
    // as entregues saem daqui (ficam no Diário, em Entregues); as indisponíveis vão para baixo da divisória
    const { prontas, andamento, disponiveis, bloqueadas, ocultas } = listarMissoesNpc(n.id, defs.values(), estadoDeId, opts.getLevel());
    const abertas = [...prontas, ...andamento, ...disponiveis];
    // sem escolha: o que o marcador do NPC prometeu (entregar, depois aceitar), senão o que está em curso, senão a 1ª indisponível
    const d = abertas.find((q) => q.id === escolhida) ?? (bloqueadas.some((b) => b.def.id === escolhida) ? undefined : prontas[0] ?? disponiveis[0] ?? andamento[0]);
    const bloq = d ? undefined : bloqueadas.find((b) => b.def.id === escolhida) ?? bloqueadas[0];
    escolhida = d?.id ?? bloq?.def.id ?? "";

    const loja = n.kind === "smith" ? { label: "Ferraria", icon: "espada_de_ferro" } : n.kind === "auctioneer" ? { label: "Leilão", icon: "coin_bag" } : { label: "Comércio", icon: COIN_IRON.id };
    const servicos = [ABA_MISSOES];
    if (n.kind !== "ferido") servicos.push({ id: "loja", label: loja.label, icon: `/assets/items/item_${arteDoItem(loja.icon)}.png` });
    const panel = mountNpcPanel(card, {
      name: `${n.name} · ${n.title}`,
      say: SAUDACAO[n.kind],
      portrait: RETRATO[n.kind] ? `/assets/placeholder/${RETRATO[n.kind]}.png` : undefined,
      services: servicos,
      current: "quest",
      coins: [],
      onService: (id) => { if (id === "loja") { close(); opts.onTrade(n); } },
      onClose: close,
    });

    const escolher = (id: string) => () => { escolhida = id; msg = { text: "", ok: true }; render(); };
    const selo = (tipo: keyof typeof SELO) => { const i = el("i", `qst-selo ${SELO[tipo][0]}`, SELO[tipo][1]); i.setAttribute("aria-hidden", "true"); return i; };
    const linha = (q: QuestDef, tipo: "pronta" | "andamento" | "disponivel") => {
      const entregaA = q.npcEntrega ?? q.npc;
      const fora = tipo === "andamento" && estadoDe(q) === "pronta" && entregaA ? [`Pronta: entregue a ${nomeNpc(entregaA)}`] : [];
      const r = row({ name: q.nome, lines: fora, color: COR[tipo], selected: q.id === escolhida, onClick: escolher(q.id) });
      r.classList.add("qst-row", `qst-${tipo === "disponivel" ? "disp" : tipo}`);
      r.prepend(selo(tipo));
      return r;
    };
    const linhaBloqueada = (b: MissaoBloqueada) => {
      const r = row({ name: b.def.nome, color: COR.bloqueada, end: el("span", "np-end qst-req", textoRequisito(b.falta, nomeQuest)), selected: b.def.id === escolhida, onClick: escolher(b.def.id) });
      r.classList.add("qst-lk");
      r.prepend(cadeado());
      return r;
    };
    if (prontas.length) panel.pick.append(el("h3", "qst-sec qst-sec-e", "Prontas para entregar"), list(prontas.map((q) => linha(q, "pronta"))));
    if (andamento.length) panel.pick.append(el("h3", "qst-sec qst-sec-a", "Em andamento"), list(andamento.map((q) => linha(q, "andamento"))));
    if (disponiveis.length) panel.pick.append(el("h3", "qst-sec qst-sec-d", "Disponíveis"), list(disponiveis.map((q) => linha(q, "disponivel"))));
    if (bloqueadas.length || ocultas) {
      if (!abertas.length) panel.pick.append(el("p", "np-empty", "Nenhuma missão disponível agora."));
      const divisoria = el("h3", "qst-div");
      divisoria.append(cadeado(), el("span", "", "Indisponíveis"), el("small", "", "Cumpra o requisito para liberar"));
      panel.pick.append(divisoria);
      if (bloqueadas.length) panel.pick.append(list(bloqueadas.map(linhaBloqueada)));
      if (ocultas) panel.pick.append(el("p", "qst-mais", ocultas === 1 ? "E mais 1 missão adiante na trilha." : `E mais ${ocultas} missões adiante na trilha.`));
    } else if (!abertas.length) panel.pick.append(el("p", "np-empty", doNpc(n.id).length ? "Você concluiu as missões deste NPC. Veja no Diário, em Entregues." : "Nenhuma missão por aqui."));

    if (d) detalhe(d, panel.bench, panel.act);
    else if (bloq) detalheBloqueada(bloq, panel.bench, panel.act);
    if (msg.text) panel.act.prepend(el("p", msg.ok ? "ok" : "bad", msg.text));
    panel.restoreScroll();
    if (panel.bench.classList.contains("np-conversa")) panel.bench.scrollTop = 0; // a fala fica sempre à vista
    (card.querySelector(".np-act .np-go:not(:disabled)") as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** indisponível: só o nome e o requisito (sem texto, objetivos nem recompensa, para não estragar a surpresa) e nenhum botão de aceitar */
  function detalheBloqueada(b: MissaoBloqueada, bench: HTMLElement, act: HTMLElement) {
    bench.append(title(b.def.nome), el("p", "np-text", "Esta missão ainda está bloqueada."));
    const box = el("div", "np-box");
    box.append(el("b", "", "Requisitos"));
    if (b.falta.nivel !== null) box.append(el("div", "np-src qst-falta", `Nível ${b.falta.nivel} (você é nível ${opts.getLevel()})`));
    for (const id of b.falta.missoes) {
      const dono = defs.get(id)?.npc; // diz com quem a missão que falta é pega
      const quem = dono && dono !== npc?.id ? ` (fale com ${nomeNpc(dono)})` : "";
      box.append(el("div", "np-src qst-falta", `Complete a missão «${nomeQuest(id)}»${quem}`));
    }
    bench.append(box);
    act.append(el("p", "", `Para liberar: ${textoRequisito(b.falta, nomeQuest)}.`));
  }

  const falaDigitada = new Set<string>();

  function detalhe(d: QuestDef, bench: HTMLElement, act: HTMLElement) {
    const q = estados.get(d.id);
    const estado = estadoDe(d);
    bench.append(title(d.nome), el("p", "np-text", d.texto));
    const objetivos = el("div", "np-box");
    objetivos.append(el("b", "", "Objetivos"), ...d.objetivos.map((o, i) => el("div", "np-src", linhaObjetivo(o, estado ? q?.progresso[i] ?? 0 : 0))));
    bench.append(objetivos);
    const r = d.recompensa;
    const itens = r.itens.map((it) => `${nomeRecompensaDeClasse(it.id) ?? ITEMS[it.id]?.name ?? it.id} ×${it.qtd}`);
    bench.append(title("Recompensa"), el("p", "np-box", [`${r.xp} XP`, `${r.ferro} ${COIN_IRON.name.toLowerCase()}`, ...itens].join(" · ")));
    const baixo = !estado && opts.getLevel() < d.nivelMin;
    if (baixo) act.append(el("p", "bad", `Requer nível ${d.nivelMin} (você é nível ${opts.getLevel()}).`));

    // missão de conversar: depois de aceitar, o NPC fala (uma fala por vez); só no fim aparece "Entregar"
    if ((estado === "ativa" || estado === "pronta") && temConversa(d) && !falaLida.has(d.id)) {
      const falas = d.fala!;
      const i = Math.min(falaPos.get(d.id) ?? 0, falas.length - 1);
      const box = el("div", "np-box np-fala");
      const texto = `“${falas[i]}”`, chave = `${d.id}#${i}`, p = el("p", "np-text", texto);
      box.append(el("b", "", npc!.name), el("span", "np-fala-n", `Fala ${i + 1} de ${falas.length}`), p);
      if (!falaDigitada.has(chave) && !matchMedia("(prefers-reduced-motion:reduce)").matches) { // texto aparecendo: só na 1ª vez de cada fala
        falaDigitada.add(chave);
        let n = 0;
        p.textContent = "";
        const t = setInterval(() => { n += 2; p.textContent = texto.slice(0, n); if (n >= texto.length || !p.isConnected) { clearInterval(t); p.textContent = texto; } }, 18);
      }
      bench.classList.add("np-conversa");
      bench.prepend(box);
      const ultima = i >= falas.length - 1;
      act.append(button("np-go", ultima ? "Encerrar conversa" : "Continuar", () => { if (ultima) falaLida.add(d.id); else falaPos.set(d.id, i + 1); render(); }));
      return;
    }
    const entregaA = d.npcEntrega ?? d.npc!;
    if (!estado) act.append(button("np-go", "Aceitar", () => { msg = { text: "", ok: true }; opts.send("quest_aceitar", { id: d.id }); }, !baixo));
    else if (estado === "pronta" && entregaA === npc?.id) act.append(button("np-go", "Entregar", () => { msg = { text: "", ok: true }; opts.send("quest_entregar", { id: d.id }); }));
    else act.append(el("p", "", estado === "pronta" ? `Entregue a ${nomeNpc(entregaA)}.` : "Cumpra os objetivos e volte aqui."));
  }

  return {
    open(n: NpcDef) {
      if (!doNpc(n.id).length) return false;
      npc = n;
      escolhida = "";
      msg = { text: "", ok: true };
      delete card.dataset.service;
      back.classList.add("open");
      render();
      return true;
    },
    close,
    temMissoes: (n: NpcDef) => doNpc(n.id).length > 0,
    isOpen: () => back.classList.contains("open"),
    setQuests(ev) {
      estados = new Map((ev?.quests ?? []).map((q) => [q.id, q]));
      render();
    },
    setDefs(ev) {
      defs = new Map((ev?.defs ?? []).map((d) => [d.id, d]));
      render();
    },
    refresh() { render(); },
    notice(text, ok) {
      if (!back.classList.contains("open")) return;
      msg = { text, ok };
      render();
    },
  };
}
