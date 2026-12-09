/**
 * Layout compacto da interface no celular (modo de toque).
 * Um único lugar reúne as regras que reposicionam os blocos de HUD, bolsa, carteira, grupo e chat para liberar o centro da tela,
 * com escala escolhida pelo jogador (pequena, média, grande) guardada em localStorage.
 * Tudo vale só com `body.mob`; no computador nada muda.
 */

import { aoMudarConfig, fatorEscalaUi } from "./config";

const SAFE_T = "max(8px,env(safe-area-inset-top))";
const SAFE_L = "max(8px,env(safe-area-inset-left))";
const SAFE_R = "max(8px,env(safe-area-inset-right))";
const SAFE_B = "max(6px,env(safe-area-inset-bottom))";

const CSS = `
body.mob{--hs:1}
/* ---------- canto superior esquerdo: retrato + barras num bloco enxuto ---------- */
body.mob .hd-unit{left:${SAFE_L};top:${SAFE_T};width:calc(150px*var(--hs));gap:calc(6px*var(--hs));opacity:.94}
body.mob .hd-pwrap{width:calc(44px*var(--hs));height:calc(44px*var(--hs))}
body.mob .hd-portrait{border-width:2px;border-radius:9px}
body.mob .hd-lvb{min-width:calc(18px*var(--hs));height:calc(15px*var(--hs));right:-5px;bottom:-5px;font-size:calc(10px*var(--hs));border-width:2px;border-radius:5px}
body.mob .hd-riv{width:4px;height:4px}
body.mob .hd-gem{width:10px;height:10px;top:-7px;margin-left:-5px}
body.mob .hd-bars{gap:calc(3px*var(--hs));padding-top:0}
body.mob .hd-name{font-size:calc(9px*var(--hs));letter-spacing:.1em}
body.mob .hd-name small,body.mob .hd-meter>.ic,body.mob .hd-buff{display:none}
body.mob .hd-track{height:calc(10px*var(--hs));border-radius:5px}
body.mob .hd-txt{font-size:calc(7px*var(--hs));letter-spacing:.06em}
body.mob .hd-hp .hd-track{height:calc(14px*var(--hs))}
body.mob .hd-hp .hd-txt{font-size:calc(9px*var(--hs));letter-spacing:.03em}
body.mob .hd-tr .hd-thin{height:calc(3px*var(--hs))}
body.mob .hd-tt{font-size:calc(7px*var(--hs))}
body.mob .hd-shd{font-size:calc(7px*var(--hs));letter-spacing:.12em}
body.mob .hd-tr .hd-txt{letter-spacing:.08em}
body.mob .hd-pvp{width:calc(20px*var(--hs));height:calc(20px*var(--hs))}
body.mob .hd-pvp svg{width:calc(11px*var(--hs));height:calc(11px*var(--hs))}
body.mob .hd-alert{top:${SAFE_T};max-width:calc(100vw - 300px);font-size:11px;padding:6px 10px;text-align:center} /* aviso no centro da faixa de cima: fica entre o canto esquerdo e os botões da direita */
body.mob .hd-lv{left:${SAFE_L};bottom:calc(max(2px,env(safe-area-inset-bottom)) + 7px);font-size:8px;opacity:.7}
/* ---------- canto inferior direito: arco de botões compacto sob o polegar ---------- */
body.mob .hd.touch .hd-bar{right:${SAFE_R};bottom:calc(${SAFE_B} + 10px);transform:scale(max(calc(.82*var(--hs)),.96));transform-origin:100% 100%} /* piso .96: o menor botão (poção/esquiva, 46-48px) nunca fica abaixo de 44px de toque, mesmo com a escala pequena */
body.mob .hd.touch .hd-btn{opacity:.86;border-width:2px;transition:transform .08s,filter .08s,opacity .15s}
body.mob .hd.touch .hd-btn:active{transform:scale(.88);filter:brightness(1.45);opacity:1;box-shadow:inset 0 0 0 2px rgba(255,225,160,.55),0 0 18px rgba(255,190,90,.7)}
body.mob .hd.touch .hd-btn.cool{opacity:.7}
body.mob .hd.touch .hd-chan{bottom:calc(${SAFE_B} + 190px*var(--hs));left:50%;width:min(220px,48vw)}
/* botão Cidade: acima da barra de habilidades (a poção sobe com o piso de escala e o cobria) */
body.mob .rt-btn{bottom:calc(${SAFE_B} + 262px)}
/* prioridade de alvo (< e >): coluna na borda esquerda da barra, no vão vazio ao lado da esquiva e do D (em 375px de largura o joystick, a barra e a coluna não cabem lado a lado sem encostar) */
body.mob .hd.touch .hd-tm{width:46px;height:46px}
body.mob .hd.touch .hd-tm-low{right:calc(100% - 20px);bottom:54px}
body.mob .hd.touch .hd-tm-near{right:calc(100% - 20px);bottom:104px}
body.mob .hd.touch .hd-tm-next{right:calc(100% - 20px);bottom:154px}
/* ---------- canto superior direito: menu, bolsa, carteira (menores e translúcidos) ---------- */
body.mob .gm-btn,body.mob .iv-btn,body.mob .ut-btn{top:${SAFE_T};width:44px;height:44px;opacity:.85;backdrop-filter:none;-webkit-backdrop-filter:none}
body.mob .gm-btn svg,body.mob .iv-btn svg,body.mob .ut-btn svg{width:20px;height:20px}
body.mob .gm-btn{right:${SAFE_R}}
body.mob .iv-btn{right:calc(max(8px,env(safe-area-inset-right)) + 50px)}
body.mob .ut-btn{right:calc(max(8px,env(safe-area-inset-right)) + 100px)}
body.mob .ut-pop{top:calc(${SAFE_T} + 52px);right:${SAFE_R}}
body.mob .ec-wallet{top:calc(${SAFE_T} + 52px);right:${SAFE_R};height:calc(22px*var(--hs));padding:0 8px;gap:8px;font-size:calc(11px*var(--hs));opacity:.8;backdrop-filter:none;-webkit-backdrop-filter:none}
body.mob .ec-wallet img,body.mob .ec-wallet .ec-coin{width:calc(14px*var(--hs));height:calc(14px*var(--hs))}
/* métricas (FPS/ping/online): canto direito, logo abaixo da carteira, em linhas curtas; longe da barra de habilidades e do joystick */
body.mob .st{top:calc(${SAFE_T} + 80px);right:${SAFE_R};left:auto;bottom:auto;transform:none;padding:3px 6px;font-size:9px;line-height:1.3;opacity:.8;text-align:right}
/* ---------- grupo: recolhido sob o PvP ---------- */
body.mob .pt{top:calc(${SAFE_T} + 70px*var(--hs));left:${SAFE_L};width:min(220px,52vw)}
body.mob .pt-tog{width:calc(26px*var(--hs));height:calc(26px*var(--hs));font-size:15px;opacity:.7}
body.mob .pt-tg-chip{left:calc(${SAFE_L} + 170px*var(--hs));top:${SAFE_T};height:calc(38px*var(--hs));gap:calc(5px*var(--hs))}
body.mob .pt-tg-chip .pt-lv{min-width:calc(20px*var(--hs));height:calc(20px*var(--hs));font-size:calc(10px*var(--hs))}
body.mob .pt-tg-chip .nm{font-size:calc(10px*var(--hs));max-width:calc(120px*var(--hs))}
body.mob .pt-tg-chip .sub{font-size:calc(8px*var(--hs))}
/* ---------- chat: embaixo, no meio, discreto; o botão abre (balão) e fecha (✕) ---------- */
body.mob .ch{left:50%;right:auto;transform:translateX(-50%);bottom:calc(${SAFE_B} + 4px);width:min(230px,56vw);padding-bottom:50px}
body.mob .ch.open{width:min(320px,calc(100vw - 24px))}
body.mob .ch-btn{left:50%;bottom:0;transform:translateX(-50%);width:44px;height:44px;border-radius:50%;border-width:1.5px;opacity:.6}
body.mob .ch.open .ch-btn{opacity:1;color:#ffd2a3}
body.mob .ch-btn svg{width:15px;height:15px}
body.mob .ch-log{max-height:84px}
body.mob .ch:not(.open) .ch-line{font-size:10px;background:rgba(8,12,20,.45);margin:0 auto;opacity:.85}
body.mob .ch-row{margin-top:4px}
/* ---------- aviso "Falar com..." menor, fora do centro ---------- */
body.mob .ec-near{left:${SAFE_L};transform:none;bottom:calc(${SAFE_B} + 196px);max-width:calc(100vw - 190px);min-height:34px;padding:0 12px;font-size:11px;letter-spacing:.06em;line-height:1.15;border-radius:17px;opacity:.94}
@media (orientation:landscape){
  body.mob .ch-log{max-height:60px}
  body.mob .ec-near{bottom:calc(${SAFE_B} + 112px);left:calc(max(8px,env(safe-area-inset-left)) + 44px*var(--hs));max-width:34vw}
  body.mob .hd.touch .hd-chan{bottom:calc(${SAFE_B} + 20px);left:50%}
}
/* celular deitado: as métricas ficam embaixo do minimapa; à direita elas cobriam o botão Cidade */
@media (orientation:landscape) and (max-height:520px){
  body.mob .st{top:calc(max(6px,env(safe-area-inset-top)) + 4px);right:calc(max(14px,env(safe-area-inset-right)) + 160px)} /* à esquerda do minimapa: a barra de habilidades (piso .96) sobe até a faixa de y=125 e cobria as métricas */
}
`;

/**
 * Fator extra por orientação, somado à escala escolhida pelo jogador.
 * Na vertical a tela é estreita (o HUD disputa a largura com o centro); na horizontal é baixa (o HUD disputa a altura).
 */
const ORIENT_K = { portrait: 0.9, landscape: 0.8 };
const LANDSCAPE = "(orientation:landscape)";

function apply() {
  const v = fatorEscalaUi();
  const land = typeof matchMedia === "function" && matchMedia(LANDSCAPE).matches;
  document.body.style.setProperty("--hs", String(v * (land ? ORIENT_K.landscape : ORIENT_K.portrait)));
}

let styled = false;
let watching = false;
/** liga ou desliga o layout compacto do celular */
export function setMobileUi(on: boolean) {
  if (!styled) {
    styled = true;
    const st = document.createElement("style");
    st.textContent = CSS;
    document.head.append(st); // por último no <head>: vence as regras dos outros módulos em empate de especificidade
  }
  if (!watching && typeof matchMedia === "function") { // girar o aparelho recalcula o tamanho
    watching = true;
    try { matchMedia(LANDSCAPE).addEventListener("change", apply); } catch { /* navegador antigo: fica com o tamanho da abertura */ }
  }
  document.body.classList.toggle("mob", on);
  apply();
}

aoMudarConfig(() => apply()); // escala escolhida em Configurações > Interface vale na hora
