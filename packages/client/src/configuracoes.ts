/**
 * Configurações: o conteúdo das abas Gráficos, Interface, Som e Controles, mostrado dentro do menu do jogo (menu.ts).
 * O rascunho só vai para o jogo ao clicar em "Aplicar" (ou "Restaurar padrão", que aplica o padrão na hora).
 * O que é salvo e aplicado vem de config.ts; o modo de teste A/B (quality.ts) continua funcionando e recarrega a página.
 */
import { atalhoAndar, gravarAtalhoAndar, atalhoRetorno, gravarAtalhoRetorno, nomeAtalho, reativarAvisosDeRisco, type Atalho } from "./preferencias";
import { ESCALAS_UI, PADRAO, PRESETS, type Config, type Efeitos, type EscalaUi, type Qualidade, config, salvarConfig } from "./config";
import { type Modo, modoQualidade, NOME_MODO, setModo } from "./quality";

export type AbaConfig = "graficos" | "interface" | "som" | "controles";
type Aba = AbaConfig;
export const ABAS: { id: Aba; label: string }[] = [
  { id: "graficos", label: "Gráficos" },
  { id: "interface", label: "Interface" },
  { id: "som", label: "Som" },
  { id: "controles", label: "Controles" },
];

export interface ConfigUi {
  corpo: HTMLElement;
  rodape: HTMLElement;
  /** relê o que está salvo (chamar ao abrir o menu) */
  preparar(): void;
  mostrar(aba: AbaConfig): void;
}

const CSS = `
.cf-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 16px 6px}
.cf-panel[hidden]{display:none}
.cf-sec-t{margin:6px 0 8px;font:700 12px/1.2 "Cinzel",Georgia,serif;letter-spacing:.08em;color:#6f5331;border-bottom:2px solid #8a6a3c55;padding-bottom:4px}
.cf-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 14px;min-height:44px;padding:6px 0;border-bottom:1px dotted #8a6a3c88}
.cf-row>span:first-child{font:700 13px/1.2 Georgia,serif;color:#2f1f0e}
.cf-row small{display:block;margin-top:3px;font:400 12px/1.3 Georgia,serif;color:#6f5331}
.cf-row.full{grid-template-columns:1fr}
.cf-seg-g{display:inline-flex;flex-wrap:wrap;gap:5px;justify-content:flex-end}
.cf-seg,.cf-key button,.cf-body>section>button,.cf-foot button{min-height:40px;min-width:64px;padding:0 12px;cursor:pointer;font:700 12px/1.1 "Cinzel",Georgia,serif;color:#2f1f0e;border-radius:3px;background:#f4e6c4;border:1px solid #8a6a3c}
.cf-seg[aria-checked="true"],.cf-foot .cf-pri{color:#f8e7bf;background:#8f321a;border:2px solid #c9a45c}
.cf-sel{min-height:40px;max-width:100%;padding:0 8px;border-radius:3px;font:700 13px/1 Georgia,serif;color:#2f1f0e;background:#fff8e6;border:1px solid #8a6a3c}
.cf-chk{display:inline-flex;align-items:center;justify-content:flex-end;gap:8px;min-height:40px;cursor:pointer;font:700 12px/1 Georgia,serif;color:#2f1f0e}
.cf-chk input{width:20px;height:20px;accent-color:#8f321a;cursor:pointer}
.cf-range{display:flex;align-items:center;gap:10px;justify-content:flex-end;min-width:0}
.cf-range input{width:min(200px,42vw);accent-color:#8f321a}
.cf-range output{min-width:38px;text-align:right;font:700 12px/1 Georgia,serif;color:#2f1f0e}
.cf-soon{font:700 11px/1 Georgia,serif;color:#6f5331;padding:6px 8px;border-radius:3px;border:1px dashed #8a6a3c}
.cf-row.off{opacity:.6}
.cf-keys{display:grid;gap:6px}
.cf-key{display:grid;grid-template-columns:minmax(92px,auto) 1fr;gap:12px;align-items:center;padding:7px 0;border-bottom:1px dotted #8a6a3c88;font:400 13px/1.3 Georgia,serif;color:#2f1f0e}
.cf-key kbd{justify-self:start;font:700 11px/1 "Cinzel",Georgia,serif;color:#f4e6b8;padding:5px 8px;border-radius:3px;background:#4a2e1a;white-space:nowrap}
.cf-foot{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:#4a2e1a;border-top:3px solid #c9a45c}
.cf-foot[hidden],.cf-body[hidden]{display:none}
.cf-msg{flex:1 1 120px;min-height:18px;font:400 12px/1.3 Georgia,serif;color:#c4f0a8}
.cf-msg.err{color:#ffb4a4}
@media (max-width:620px){
  .cf-row{grid-template-columns:1fr;gap:8px}
  .cf-seg-g,.cf-range,.cf-chk{justify-content:flex-start}
  .cf-key{grid-template-columns:1fr;gap:4px}
  .cf-seg{flex:1 1 auto}
}
@media (max-height:500px){ .cf-body{padding:6px 12px} .cf-row{min-height:38px} .cf-foot{padding:4px 10px} }
`;

const CONTROLES: [string, string][] = [
  ["Espaço", "Ataque básico"],
  ["Q · W", "Habilidades fixas da classe"],
  ["E", "Habilidade suprema da arma equipada"],
  ["D · R · F", "Habilidades do elmo, do peitoral e das botas do conjunto (a escolha é na mochila, clicando na peça)"],
  ["Shift", "Esquiva"],
  ["C", "Beber a primeira poção"],
  ["Z", "Trocar o Q do Clérigo"],
  ["N", "Mapa da zona"],
  ["M", "Mapa-múndi"],
  ["H", "Medidor de dano e cura"],
  ["K", "Árvore do Destino (progressão: proficiências e, em breve, profissões, talentos e craft)"],
  ["J · P · I · T · V · B", "Diário, Profissões, Mochila, Talentos, Variações e Builds"],
  ["F3", "Mostrar ou ocultar FPS e ping"],
  ["Esc", "Abrir o menu ou fechar a janela aberta"],
  ["Clique no chão", "Andar até o ponto (no celular: joystick)"],
  ["Clique num alvo", "Escolher alvo e usar a habilidade"],
];

const DESCRICAO_QUAL: Record<Qualidade, string> = { baixa: "Baixa", media: "Média", alta: "Alta" };
const DESCRICAO_EFEITOS: Record<Efeitos, string> = { nenhum: "Nenhum", reduzido: "Reduzido", todos: "Todos" };
const MODOS: Modo[] = ["bom", "sem-desenhos", "sem-sprites"];

export function mountConfiguracoes(): ConfigUi {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);

  let rascunho: Config = { ...config() };
  let modo: Modo = modoQualidade();

  const body = document.createElement("div");
  body.className = "cf-body";
  const paineis = new Map<Aba, HTMLElement>();
  for (const a of ABAS) {
    const p = document.createElement("section");
    p.className = "cf-panel";
    p.id = `cf-pan-${a.id}`;
    p.setAttribute("role", "tabpanel");
    p.setAttribute("aria-labelledby", `mn-tab-${a.id}`);
    paineis.set(a.id, p);
    body.append(p);
  }

  const foot = document.createElement("footer");
  foot.className = "cf-foot";
  const msg = document.createElement("span");
  msg.className = "cf-msg";
  msg.setAttribute("role", "status");
  const padrao = document.createElement("button");
  padrao.type = "button";
  padrao.textContent = "Restaurar padrão";
  padrao.onclick = () => restaurar();
  const aplicar = document.createElement("button");
  aplicar.type = "button";
  aplicar.className = "cf-pri";
  aplicar.textContent = "Aplicar";
  aplicar.onclick = () => aplicarRascunho();
  foot.append(msg, padrao, aplicar);

  function dicaMsg(t: string, erro = false) {
    msg.textContent = t;
    msg.classList.toggle("err", erro);
  }

  // ---- controles reutilizados ----
  function linha(titulo: string, controle: HTMLElement, dica?: string): HTMLElement {
    const r = document.createElement("div");
    r.className = "cf-row";
    const t = document.createElement("span");
    t.textContent = titulo;
    if (dica) { const s = document.createElement("small"); s.textContent = dica; t.append(s); }
    r.append(t, controle);
    return r;
  }
  /** grupo de botões (escolha única), como os de Qualidade e Escala */
  function segmentos<T extends string>(opcoes: [T, string][], atual: T, onPick: (v: T) => void, nome: string): HTMLElement {
    const g = document.createElement("div");
    g.className = "cf-seg-g";
    g.setAttribute("role", "radiogroup");
    g.setAttribute("aria-label", nome);
    for (const [v, t] of opcoes) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cf-seg";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(v === atual));
      b.textContent = t;
      b.onclick = () => onPick(v);
      g.append(b);
    }
    return g;
  }
  function select<T extends string | number>(opcoes: [T, string][], atual: T, onPick: (v: T) => void, nome: string): HTMLSelectElement {
    const s = document.createElement("select");
    s.className = "cf-sel";
    s.setAttribute("aria-label", nome);
    for (const [v, t] of opcoes) {
      const o = document.createElement("option");
      o.value = String(v);
      o.textContent = t;
      if (v === atual) o.selected = true;
      s.append(o);
    }
    s.onchange = () => {
      const pick = opcoes.find(([v]) => String(v) === s.value);
      if (pick) onPick(pick[0]);
    };
    return s;
  }
  function marca(titulo: string, atual: boolean, onPick: (v: boolean) => void, dica?: string): HTMLElement {
    const l = document.createElement("label");
    l.className = "cf-chk";
    const c = document.createElement("input");
    c.type = "checkbox";
    c.checked = atual;
    c.onchange = () => onPick(c.checked);
    const t = document.createElement("span");
    t.textContent = atual ? "Ligado" : "Desligado";
    c.addEventListener("change", () => { t.textContent = c.checked ? "Ligado" : "Desligado"; });
    l.append(c, t);
    return linha(titulo, l, dica);
  }
  function deslizador(titulo: string, atual: number, onPick: (v: number) => void, opts: { desativado?: boolean; dica?: string } = {}): HTMLElement {
    const w = document.createElement("div");
    w.className = "cf-range";
    const r = document.createElement("input");
    r.type = "range";
    r.min = "0";
    r.max = "100";
    r.step = "5";
    r.value = String(atual);
    r.disabled = !!opts.desativado;
    r.setAttribute("aria-label", titulo);
    const out = document.createElement("output");
    out.textContent = `${atual}%`;
    r.oninput = () => { out.textContent = `${r.value}%`; onPick(Number(r.value)); };
    w.append(r, out);
    if (opts.desativado) {
      const s = document.createElement("span");
      s.className = "cf-soon";
      s.textContent = "em breve";
      w.replaceChildren(s);
      return linha(titulo, w, opts.dica ?? "Ainda não há música no jogo.");
    }
    return linha(titulo, w, opts.dica);
  }

  // ---- abas ----
  function desenharGraficos() {
    const p = paineis.get("graficos")!;
    p.replaceChildren();
    const sec = document.createElement("h3");
    sec.className = "cf-sec-t";
    sec.textContent = "Qualidade";
    p.append(sec);
    p.append(linha("Qualidade geral", segmentos<Qualidade>(
      (["baixa", "media", "alta"] as Qualidade[]).map((q) => [q, DESCRICAO_QUAL[q]]),
      rascunho.qualidade,
      (q) => { rascunho = { ...rascunho, qualidade: q, ...PRESETS[q] }; desenharGraficos(); },
      "Qualidade geral",
    ), "Ajusta os itens abaixo de uma vez. Você pode mudar cada um depois."));
    p.append(linha("Limite de FPS", select<number>([[30, "30 FPS"], [60, "60 FPS"], [120, "120 FPS"], [0, "Sem limite"]], rascunho.fpsMax, (v) => { rascunho.fpsMax = v; }, "Limite de FPS"), "Menos FPS economiza bateria e aquece menos o aparelho."));
    p.append(linha("Escala de renderização", select<number>([[0.5, "50%"], [0.75, "75%"], [1, "100%"]], rascunho.escalaRender, (v) => { rascunho.escalaRender = v; }, "Escala de renderização"), "Abaixo de 100% o jogo fica mais leve e a imagem fica um pouco mais suave."));
    p.append(linha("Partículas e efeitos", segmentos<Efeitos>(
      (["nenhum", "reduzido", "todos"] as Efeitos[]).map((e) => [e, DESCRICAO_EFEITOS[e]]),
      rascunho.efeitos,
      (e) => { rascunho.efeitos = e; desenharGraficos(); },
      "Partículas e efeitos",
    ), "Faíscas e brilhos de combate."));
    const sec2 = document.createElement("h3");
    sec2.className = "cf-sec-t";
    sec2.textContent = "Informações na tela";
    p.append(sec2);
    p.append(marca("Mostrar FPS", rascunho.mostrarFps, (v) => { rascunho.mostrarFps = v; }, "Contador de quadros por segundo (canto superior direito). F3 liga ou desliga o painel."));
    p.append(marca("Mostrar ping", rascunho.mostrarPing, (v) => { rascunho.mostrarPing = v; }, "Tempo de resposta até o servidor e jogadores online."));
    const sec3 = document.createElement("h3");
    sec3.className = "cf-sec-t";
    sec3.textContent = "Diagnóstico";
    p.append(sec3);
    p.append(linha("Modo de teste", select<Modo>(
      MODOS.map((m) => [m, NOME_MODO[m]]),
      modo,
      (m) => { modo = m; },
      "Modo de teste",
    ), "Teste A e B servem para achar o gargalo de FPS. Ao aplicar, a página recarrega."));
  }

  function desenharInterface() {
    const p = paineis.get("interface")!;
    p.replaceChildren();
    const sec = document.createElement("h3");
    sec.className = "cf-sec-t";
    sec.textContent = "Interface";
    p.append(sec);
    p.append(linha("Escala da interface", segmentos<EscalaUi>(
      ESCALAS_UI.map((e) => [e.id, e.label]),
      rascunho.escalaUi,
      (v) => { rascunho.escalaUi = v; desenharInterface(); },
      "Escala da interface",
    ), "Tamanho dos botões e da HUD, no computador e no celular."));
    const sec2 = document.createElement("h3");
    sec2.className = "cf-sec-t";
    sec2.textContent = "Combate";
    p.append(sec2);
    p.append(marca("Números de dano", rascunho.numDano, (v) => { rascunho.numDano = v; }, "Valores que sobem ao acertar ou ser atingido."));
    p.append(marca("Números de cura", rascunho.numCura, (v) => { rascunho.numCura = v; }, "Valores de cura que sobem sobre o personagem."));
    p.append(marca("Nomes sobre personagens", rascunho.nomes, (v) => { rascunho.nomes = v; }, "Nome e nível de jogadores e monstros."));
    const sec3 = document.createElement("h3");
    sec3.className = "cf-sec-t";
    sec3.textContent = "Posição da HUD";
    p.append(sec3);
    const r = document.createElement("div");
    r.className = "cf-row full";
    const s = document.createElement("span");
    s.textContent = "Mover os blocos da HUD";
    const small = document.createElement("small");
    small.textContent = "Ainda não é possível arrastar os blocos. Por enquanto a escala acima é o único ajuste de tamanho.";
    s.append(small);
    const tag = document.createElement("span");
    tag.className = "cf-soon";
    tag.textContent = "em breve";
    r.append(s, tag);
    p.append(r);
  }

  function desenharSom() {
    const p = paineis.get("som")!;
    p.replaceChildren();
    const sec = document.createElement("h3");
    sec.className = "cf-sec-t";
    sec.textContent = "Volumes";
    p.append(sec);
    p.append(deslizador("Volume geral", rascunho.somGeral, (v) => { rascunho.somGeral = v; }, { dica: "Zero desliga todo o som." }));
    p.append(deslizador("Efeitos", rascunho.somEfeitos, (v) => { rascunho.somEfeitos = v; }, { dica: "Golpes, magias, cura e sons de interface." }));
    p.append(deslizador("Música", rascunho.somMusica, (v) => { rascunho.somMusica = v; }, { desativado: true }));
  }

  function desenharControles() {
    const p = paineis.get("controles")!;
    p.replaceChildren();
    const sec = document.createElement("h3");
    sec.className = "cf-sec-t";
    sec.textContent = "Atalhos";
    p.append(sec);
    const lista = document.createElement("div");
    lista.className = "cf-keys";
    for (const [tecla, acao] of CONTROLES) {
      const r = document.createElement("div");
      r.className = "cf-key";
      const k = document.createElement("kbd");
      k.textContent = tecla;
      const t = document.createElement("span");
      t.textContent = acao;
      r.append(k, t);
      lista.append(r);
    }
    p.append(lista);

    // teclas livres: andar automático (só computador) e retorno rápido à cidade
    const teclaLivre = (nome: string, atual: () => Atalho, gravar: (a: Atalho | null) => void, explica: string) => {
      const titulo = document.createElement("h3");
      titulo.className = "cf-sec-t";
      titulo.textContent = nome;
      const linha = document.createElement("div");
      linha.className = "cf-key";
      const tecla = document.createElement("button");
      tecla.type = "button";
      tecla.textContent = nomeAtalho(atual());
      tecla.title = "Clique e aperte a nova combinação (Esc cancela)";
      tecla.onclick = () => {
        tecla.textContent = "Aperte a tecla...";
        const ouvir = (e: KeyboardEvent) => {
          e.preventDefault(); e.stopImmediatePropagation();
          if (/^(Control|Shift|Alt|Meta)/.test(e.code)) return; // espera a tecla principal
          window.removeEventListener("keydown", ouvir, true);
          if (e.code !== "Escape") gravar({ code: e.code, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey, alt: e.altKey });
          tecla.textContent = nomeAtalho(atual());
        };
        window.addEventListener("keydown", ouvir, true);
      };
      const txt = document.createElement("span");
      txt.textContent = explica;
      linha.append(tecla, txt);
      return [titulo, linha];
    };
    const [tAndar, lAndar] = teclaLivre("Andar automático", atalhoAndar, gravarAtalhoAndar, "Liga e desliga; o personagem segue o mouse");
    const [tRetorno, lRetorno] = teclaLivre("Retorno à cidade", atalhoRetorno, gravarAtalhoRetorno, "Canaliza 10 s e leva a Brasalume (no celular, o botão Cidade)");
    const avisos = document.createElement("button");
    avisos.type = "button";
    avisos.textContent = "Voltar a mostrar os avisos de zona perigosa";
    avisos.onclick = () => { reativarAvisosDeRisco(); avisos.textContent = "Avisos reativados"; };
    p.append(tAndar, lAndar, tRetorno, lRetorno, avisos);
  }

  function desenharTudo() {
    desenharGraficos();
    desenharInterface();
    desenharSom();
    desenharControles();
  }

  function mostrar(a: Aba) {
    for (const [id, p] of paineis) p.hidden = id !== a;
    body.scrollTop = 0;
    dicaMsg("");
  }

  /** "Aplicar": salva e avisa o jogo; se o modo de teste mudou, recarrega (ele só vale na carga da página) */
  function aplicarRascunho() {
    const mudouModo = modo !== modoQualidade();
    salvarConfig(rascunho);
    if (mudouModo) {
      setModo(modo);
      dicaMsg("Aplicado. Recarregando para o modo de teste…");
      setTimeout(() => location.reload(), 300);
      return;
    }
    dicaMsg("Configurações aplicadas.");
  }

  /** "Restaurar padrão": volta tudo ao padrão e aplica na hora */
  function restaurar() {
    rascunho = { ...PADRAO };
    const mudouModo = modoQualidade() !== "bom";
    salvarConfig(rascunho);
    desenharTudo();
    if (mudouModo) {
      setModo("bom");
      dicaMsg("Padrão restaurado. Recarregando…");
      setTimeout(() => location.reload(), 300);
      return;
    }
    modo = "bom";
    dicaMsg("Padrão restaurado.");
  }

  function preparar() {
    rascunho = { ...config() };
    modo = modoQualidade();
    desenharTudo();
  }

  return { corpo: body, rodape: foot, preparar, mostrar };
}
