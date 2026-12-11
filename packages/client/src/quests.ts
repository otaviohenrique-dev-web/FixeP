import {
  ITEMS, nomeRecompensaDeClasse, ENEMY_KINDS, COIN_IRON, ZONE_NPCS, nomeNpcPorId, type NpcDef, type QuestDef, type QuestEstado, type QuestEvent, type QuestDefsEvent, type Objetivo, arteDoItem } from "@frixep/shared";
import { ABA_MISSOES, button, list, mountNpcPanel, row, title } from "./npcpanel";

/**
 * Caixa de quest do NPC (C1.2): mostra a oferta, o progresso, "pronta para entregar" ou "já entregue", com Aceitar,
 * Entregar e Fechar. Não decide nada: o servidor valida nível, pré-requisitos, distância, mochila e recompensa.
 * A caixa só mostra o que o servidor mandou (quest_estado e quest_defs) e a última recusa (notice).
 */
export interface QuestUi {
  /** abre a caixa se o NPC dá ou recebe alguma quest; devolve false se não tiver nenhuma (aí o painel comum abre) */
  open(npc: NpcDef): boolean;
  temMissoes(npc: NpcDef): boolean;
  close(): void;
  isOpen(): boolean;
  setQuests(ev: QuestEvent): void;
  setDefs(ev: QuestDefsEvent): void;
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
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const RETRATO: Partial<Record<NpcDef["kind"], string>> = { merchant: "npc_merchant", smith: "npc_smith", auctioneer: "npc_auctioneer" };
const SAUDACAO: Record<NpcDef["kind"], string> = { merchant: "Tenho serviço para quem não tem medo de sujar as botas.", smith: "Antes do martelo, um favor.", auctioneer: "Há trabalho que não se leiloa.", ferido: "Você... me ajude." };
const ROTULO = { disponivel: ["Disponível", "#c9a45c"], ativa: ["Em andamento", "#b7791f"], pronta: ["Pronta para entregar", "#2f6b24"], entregue: ["Já entregue", "#6f5331"] } as const;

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

  /** quests que este NPC dá ou recebe (na ordem: tutorial primeiro, depois as outras) */
  // Tutorial (C1.4) vem antes das outras; no resto, a ordem é a das definições.
  const entregue = (qid: string) => estados.get(qid)?.estado === "entregue";
  const liberada = (d: QuestDef) => d.preRequisitos.every(entregue);
  const todasDoNpc = (id: string) => {
    const todas = [...defs.values()].filter((d) => d.npc === id || (d.npcEntrega === id && ["ativa", "pronta"].includes(estados.get(d.id)?.estado ?? "")));
    return [...todas.filter((d) => d.id.startsWith("tutorial_")), ...todas.filter((d) => !d.id.startsWith("tutorial_"))];
  };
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
    // as concluídas saem daqui (ficam no Diário, em Entregues); a próxima só aparece depois da anterior
    const pendentes = todasDoNpc(n.id).filter((d) => !entregue(d.id) || d.repetivel);
    const liberadas = pendentes.filter(liberada);
    const bloqueada = pendentes.find((d) => !liberada(d));
    // sem escolha: a que está pronta para entregar vem primeiro
    const d = liberadas.find((q) => q.id === escolhida) ?? liberadas.find((q) => estadoDe(q) === "pronta") ?? liberadas[0];
    escolhida = d?.id ?? "";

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

    panel.pick.append(title("Missões"));
    panel.pick.append(list(liberadas.map((q) => {
      const [rotulo, cor] = ROTULO[estadoDe(q) ?? "disponivel"];
      return row({ name: q.nome, lines: [rotulo], color: cor, selected: q.id === escolhida, onClick: () => { escolhida = q.id; msg = { text: "", ok: true }; render(); } });
    })));
    if (bloqueada) {
      const falta = bloqueada.preRequisitos.find((p) => !entregue(p)) ?? "";
      const dono = defs.get(falta)?.npc; // diz com quem a missão que falta é pega
      const quem = dono && dono !== n.id ? ` (fale com ${nomeNpc(dono)})` : "";
      panel.pick.append(el("p", "np-box", `Complete a missão «${nomeQuest(falta)}» primeiro${quem}.`));
    }
    if (!liberadas.length && !bloqueada) panel.pick.append(el("p", "np-empty", todasDoNpc(n.id).length ? "Você concluiu as missões deste NPC. Veja no Diário, em Entregues." : "Nenhuma missão por aqui."));

    if (d) detalhe(d, panel.bench, panel.act);
    if (msg.text) panel.act.prepend(el("p", msg.ok ? "ok" : "bad", msg.text));
    panel.restoreScroll();
    if (panel.bench.classList.contains("np-conversa")) panel.bench.scrollTop = 0; // a fala fica sempre à vista
    (card.querySelector(".np-act .np-go:not(:disabled)") as HTMLElement | null)?.focus({ preventScroll: true });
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
      if (!todasDoNpc(n.id).length) return false;
      npc = n;
      escolhida = "";
      msg = { text: "", ok: true };
      delete card.dataset.service;
      back.classList.add("open");
      render();
      return true;
    },
    close,
    temMissoes: (n: NpcDef) => todasDoNpc(n.id).length > 0,
    isOpen: () => back.classList.contains("open"),
    setQuests(ev) {
      estados = new Map((ev?.quests ?? []).map((q) => [q.id, q]));
      render();
    },
    setDefs(ev) {
      defs = new Map((ev?.defs ?? []).map((d) => [d.id, d]));
      render();
    },
    notice(text, ok) {
      if (!back.classList.contains("open")) return;
      msg = { text, ok };
      render();
    },
  };
}
