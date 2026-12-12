import type { CharClass } from "@frixep/shared";

/**
 * Personagem em destaque (tela de seleção). Componente isolado de propósito: hoje mostra o sprite-base da classe,
 * ampliado em escala inteira (pixel perfeito); no futuro será substituído pelo paper-doll modular (equipamento vestido).
 * Contrato: `set(classe | null)` troca o personagem; `destroy()` limpa.
 */

/** Atlas (primeiro quadro 64x64 em 0,0) de cada classe; o guerreiro já tem arte final, as outras usam o placeholder. */
const SPRITE: Record<string, string> = {
  warrior: "/assets/characters/warrior_1h.png",
  archer: "/assets/placeholder/archer.png",
  cleric: "/assets/placeholder/cleric.png",
  mage: "/assets/placeholder/mage.png",
};
export const FRAME = 64;
export const spriteUrl = (c: CharClass | string) => SPRITE[c] ?? "";

/** Miniatura (cabeça e tronco) para listas: caixa de `size` px, sem ampliar. */
export function iconeClasse(c: CharClass | string, size = 44): HTMLElement {
  const el = document.createElement("span");
  el.className = "pd-icon";
  const u = spriteUrl(c);
  el.style.cssText = `display:block;flex:none;width:${size}px;height:${size}px;image-rendering:pixelated;background:#2a1b10 ${u ? `url(${u})` : ""} ${-(FRAME - size) / 2}px -4px no-repeat;border:1.5px solid #5b3b1e;border-radius:4px`;
  return el;
}

export interface PersonagemDestaque {
  set(c: CharClass | string | null): void;
  destroy(): void;
}

export function mountPersonagemDestaque(host: HTMLElement): PersonagemDestaque {
  const root = document.createElement("div");
  root.className = "pd-root";
  root.innerHTML = `<div class="pd-shadow"></div><div class="pd-sprite" role="img"></div>`;
  host.append(root);
  const sprite = root.querySelector<HTMLElement>(".pd-sprite")!;
  const shadow = root.querySelector<HTMLElement>(".pd-shadow")!;
  let cur: string | null = null;

  /** maior escala inteira que cabe em ~45% da altura e ~60% da largura do palco (mínimo 2) */
  const fit = () => {
    const r = host.getBoundingClientRect();
    const n = Math.max(2, Math.floor(Math.min(r.height * 0.55, r.width * 0.6) / FRAME));
    root.style.setProperty("--pd-n", String(n));
  };
  fit();
  window.addEventListener("resize", fit);

  return {
    set(c) {
      cur = c;
      sprite.setAttribute("aria-label", c ? `Personagem selecionado: ${c}` : "");
      const u = c ? spriteUrl(c) : "";
      sprite.style.backgroundImage = u ? `url(${u})` : "none";
      shadow.style.display = c ? "" : "none";
      // sem arte para a classe: silhueta simples
      sprite.classList.toggle("pd-missing", !!c && !u);
    },
    destroy() {
      window.removeEventListener("resize", fit);
      root.remove();
      void cur;
    },
  };
}

export const DESTAQUE_CSS = `
.pd-root{position:absolute;left:50%;bottom:0;width:calc(var(--pd-n,4) * ${FRAME}px);height:calc(var(--pd-n,4) * ${FRAME}px);transform:translateX(-50%);pointer-events:none}
.pd-sprite{position:absolute;inset:0;background-repeat:no-repeat;background-position:0 0;background-size:auto;image-rendering:pixelated;
  /* o quadro 64x64 é recortado do atlas e ampliado em escala inteira */
  width:${FRAME}px;height:${FRAME}px;transform:scale(var(--pd-n,4));transform-origin:0 0;filter:drop-shadow(0 6px 0 rgba(0,0,0,.35)) drop-shadow(0 0 18px rgba(201,150,43,.25))}
.pd-sprite.pd-missing{background:#2a1b10;border-radius:30px 30px 6px 6px;opacity:.6}
.pd-shadow{position:absolute;left:12%;right:12%;bottom:-2%;height:9%;border-radius:50%;background:radial-gradient(ellipse,rgba(0,0,0,.6),transparent 70%)}
`;
