import { ITEMS, RARITY_COLOR, arteDoItem, PROF_NIVEL_MAX, type ProfSubida } from "@frixep/shared";
/**
 * Aviso de PROFICIÊNCIA subindo de nível (arma, mão secundária, elmo, peitoral, botas).
 * Menor e mais curto que o "Level Up!" do personagem: ícone do item, nome e "Nível N", acima do centro da tela,
 * sem bloquear toques (pointer-events: none) e sumindo em ~2 s para não cobrir controles no celular.
 * Nível 100: versão especial (dourada, raios, partículas e "Maestria") um pouco mais longa.
 * Várias subidas no mesmo abate entram em fila.
 */
const CSS = `
.plv{position:fixed;left:50%;top:24%;transform:translate(-50%,-50%);z-index:59;pointer-events:none;text-align:center;font-family:Cinzel,Georgia,serif;
  display:flex;align-items:center;gap:12px;padding:8px 18px 8px 10px;border-radius:12px;
  background:radial-gradient(ellipse at center,rgba(20,14,8,.82),rgba(20,14,8,.55) 70%,transparent);
  border:1px solid color-mix(in srgb,var(--c) 70%,transparent);box-shadow:0 0 18px color-mix(in srgb,var(--c) 45%,transparent);
  animation:plv-in .35s cubic-bezier(.2,1.5,.4,1) both,plv-out .45s ease-in var(--fim) forwards}
.plv-ic{width:44px;height:44px;image-rendering:pixelated;filter:drop-shadow(0 0 6px var(--c));animation:plv-pulse .9s ease-out 1}
.plv-txt{text-align:left;line-height:1.15}
.plv-tt{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#d8c49a;text-shadow:0 1px 0 #000}
.plv-nm{font-size:clamp(13px,2.4vw,17px);font-weight:700;color:var(--c);text-shadow:0 0 8px var(--c),0 2px 0 #000;max-width:56vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.plv-lv{font-size:clamp(15px,3vw,22px);font-weight:700;color:#fff6dc;text-shadow:0 0 10px var(--c),0 2px 0 #000}
.plv.max{top:28%;padding:14px 26px 14px 14px;gap:16px;--c:#ffd45e;border-width:2px;
  background:radial-gradient(ellipse at center,rgba(40,24,4,.9),rgba(30,18,4,.6) 70%,transparent)}
.plv.max .plv-ic{width:64px;height:64px;animation:plv-pulse .9s ease-out 3}
.plv.max .plv-lv{font-size:clamp(20px,4.4vw,32px);background:linear-gradient(90deg,#fff6dc,#ffd45e,#fff6dc);background-size:200% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 0 6px #ffb02e) drop-shadow(0 2px 0 #000);animation:plv-brilho 1.6s linear infinite}
.plv-rays{position:absolute;left:50%;top:50%;width:360px;height:360px;margin:-180px 0 0 -180px;z-index:-1;opacity:.4;
  background:repeating-conic-gradient(from 0deg,#ffd45e 0 5deg,transparent 5deg 15deg);
  -webkit-mask-image:radial-gradient(circle,#000 15%,transparent 65%);mask-image:radial-gradient(circle,#000 15%,transparent 65%);animation:plv-spin 7s linear infinite}
.plv-p{position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:#ffd45e;box-shadow:0 0 6px #ffd45e;
  animation:plv-voa 1.4s ease-out var(--d) both}
@keyframes plv-in{from{opacity:0;transform:translate(-50%,-50%) scale(.5)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes plv-out{to{opacity:0;transform:translate(-50%,-75%) scale(.9)}}
@keyframes plv-pulse{0%{transform:scale(1)}35%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes plv-spin{to{transform:rotate(360deg)}}
@keyframes plv-brilho{to{background-position:-200% 0}}
@keyframes plv-voa{from{opacity:1;transform:translate(0,0)}to{opacity:0;transform:translate(var(--x),var(--y)) scale(.3)}}
@media (prefers-reduced-motion: reduce){.plv,.plv-ic,.plv-rays,.plv-p,.plv.max .plv-lv{animation:none}}
`;

let style: HTMLStyleElement | null = null;
const fila: ProfSubida[] = [];
let ativo = false;

const DURA = 2000, DURA_MAX = 3600;

/** Põe as subidas na fila e mostra uma de cada vez. */
export function mostrarSubidaProficiencia(subidas: readonly ProfSubida[]): void {
  fila.push(...subidas);
  if (!ativo) proxima();
}

function proxima(): void {
  const s = fila.shift();
  if (!s) { ativo = false; return; }
  ativo = true;
  if (!style) { style = document.createElement("style"); style.textContent = CSS; document.head.append(style); }
  const def = ITEMS[s.itemId];
  const max = s.nivel >= PROF_NIVEL_MAX;
  const dura = max ? DURA_MAX : DURA;
  const el = document.createElement("div");
  el.className = max ? "plv max" : "plv";
  el.setAttribute("role", "status");
  if (!max) el.style.setProperty("--c", def ? RARITY_COLOR[def.rarity] : "#e8c66a");
  el.style.setProperty("--fim", `${(dura - 450) / 1000}s`);
  if (max) {
    const rays = document.createElement("div"); rays.className = "plv-rays"; el.append(rays);
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("div"); p.className = "plv-p";
      const a = (i / 18) * Math.PI * 2, r = 90 + Math.random() * 60;
      p.style.setProperty("--x", `${Math.cos(a) * r}px`); p.style.setProperty("--y", `${Math.sin(a) * r}px`); p.style.setProperty("--d", `${(i % 6) * 0.12}s`);
      el.append(p);
    }
  }
  const ic = document.createElement("img");
  ic.className = "plv-ic"; ic.alt = "";
  if (def) ic.src = `/assets/items/item_${arteDoItem(def.id)}.png`;
  ic.onerror = () => ic.remove();
  const txt = document.createElement("div"); txt.className = "plv-txt";
  const tt = document.createElement("div"); tt.className = "plv-tt"; tt.textContent = max ? "Maestria alcançada!" : "Proficiência";
  const nm = document.createElement("div"); nm.className = "plv-nm"; nm.textContent = def?.name ?? s.chave; // textContent: nunca interpretar HTML
  const lv = document.createElement("div"); lv.className = "plv-lv"; lv.textContent = `Nível ${s.nivel}`;
  txt.append(tt, nm, lv);
  el.append(ic, txt);
  document.body.append(el);
  setTimeout(() => { el.remove(); proxima(); }, dura);
}
