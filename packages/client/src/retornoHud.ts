/**
 * Retorno rápido à cidade (tecla X por padrão): barra de canalização com o custo, contagem da recarga e, no celular, o botão.
 * Só mostra o que o servidor decide (custo, início, cancelamento, recarga). Sem tela vermelha nem tremor.
 * Fica abaixo dos painéis (z-index 13) e não captura toques fora do próprio botão.
 */
const CSS = `
.rt-bar{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);transform:translateX(-50%);z-index:13;pointer-events:none;
  min-width:220px;padding:6px 12px 8px;border-radius:8px;background:rgba(12,10,18,.86);border:1px solid #6b5a3a;color:#f0dfb8;font:600 12px/1.2 system-ui,sans-serif;
  text-align:center;opacity:0;visibility:hidden;transition:opacity .2s ease,visibility 0s linear .2s}
.rt-bar.on{opacity:1;visibility:visible;transition:opacity .2s ease,visibility 0s}
.rt-bar .rt-t{display:block;margin-bottom:5px}
.rt-track{height:6px;border-radius:3px;background:#2a2230;overflow:hidden}
.rt-fill{height:100%;width:0;background:linear-gradient(90deg,#8a6a2e,#f0cf86);transition:width linear}
.rt-btn{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 200px);z-index:13;width:52px;height:52px;border-radius:50%;
  border:1px solid #8a7040;background:radial-gradient(circle at 50% 35%,#3a2c18,#14100a);color:#f0dfb8;font:700 10px/1.1 system-ui,sans-serif;
  display:grid;place-items:center;text-align:center;padding:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.rt-btn:active{transform:scale(.94)}
.rt-btn.cd{opacity:.55}
`;

export interface RetornoUi {
  /** início da canalização: barra com o custo e o tempo */
  start(custo: number, seg: number): void;
  /** cancelada: esconde a barra e começa a contagem da recarga */
  cancel(seg: number): void;
  /** concluída: esconde a barra e começa a recarga */
  done(seg: number): void;
  /** só a recarga restante (ao pedir o retorno em recarga) */
  cooldown(seg: number): void;
}

export function mountRetornoHud(opts: { touch: boolean; onPress: () => void }): RetornoUi {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);

  const bar = document.createElement("div");
  bar.className = "rt-bar";
  bar.setAttribute("aria-hidden", "true");
  const rotulo = document.createElement("span");
  rotulo.className = "rt-t";
  const trilho = document.createElement("div");
  trilho.className = "rt-track";
  const fill = document.createElement("div");
  fill.className = "rt-fill";
  trilho.append(fill);
  bar.append(rotulo, trilho);
  document.body.append(bar);

  let btn: HTMLButtonElement | null = null;
  let recargaFim = 0; // relógio real (ms) em que a recarga acaba
  let timer = 0;
  const pintarBtn = () => {
    if (!btn) return;
    const resta = Math.ceil((recargaFim - Date.now()) / 1000);
    btn.classList.toggle("cd", resta > 0);
    btn.textContent = resta > 0 ? `Recarga\n${resta}s` : "Cidade";
    btn.style.whiteSpace = "pre-line";
    if (resta <= 0) { clearInterval(timer); timer = 0; }
  };
  const iniciarRecarga = (seg: number) => {
    recargaFim = Date.now() + seg * 1000;
    if (!timer) timer = window.setInterval(pintarBtn, 500);
    pintarBtn();
  };
  const esconder = () => { bar.classList.remove("on"); fill.style.transition = "none"; fill.style.width = "0"; };

  if (opts.touch) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rt-btn";
    btn.setAttribute("aria-label", "Retorno rápido à cidade");
    btn.textContent = "Cidade";
    btn.style.whiteSpace = "pre-line";
    btn.onclick = () => opts.onPress();
    document.body.append(btn);
  }

  return {
    start(custo, seg) {
      rotulo.textContent = `Retornando a Brasalume… custo ${custo} tostões`;
      bar.classList.add("on");
      fill.style.transition = "none";
      fill.style.width = "0";
      void fill.offsetWidth; // reinicia a animação
      fill.style.transition = `width ${seg}s linear`;
      fill.style.width = "100%";
    },
    cancel(seg) { esconder(); iniciarRecarga(seg); },
    done(seg) { esconder(); iniciarRecarga(seg); },
    cooldown(seg) { iniciarRecarga(seg); },
  };
}
