import { RISCOS, ZONES } from "@frixep/shared";
import { riscoOculto, ocultarRisco } from "./preferencias";

/** nível recomendado por zona (só aviso: a entrada continua livre) */
const NIVEL_RECOMENDADO: Record<number, number> = { 8: 16 };

/** Aviso antes de entrar numa zona de risco maior. Só DOM; quem decide a travessia é o servidor (a resposta vai com `risco: true`). */
export function mountAvisoRisco(onEntrar: (zona: number) => void, getLevel: () => number): { open(zona: number): void; close(): void } {
  const root = document.createElement("div");
  root.className = "aviso-risco";
  root.setAttribute("role", "alertdialog");
  root.style.cssText = "position:fixed;inset:0;z-index:61;display:none;align-items:center;justify-content:center;background:rgba(6,4,10,.78);font-family:Cinzel,Georgia,serif;color:#f1e6c4";
  const box = document.createElement("div");
  box.style.cssText = "width:min(440px,92vw);max-height:90vh;overflow:auto;padding:20px;text-align:center;background:linear-gradient(#2a1f1a,#140f0c);border:2px solid;border-radius:8px;box-shadow:0 8px 40px #000";
  const simbolo = document.createElement("div");
  simbolo.style.cssText = "font-size:40px;line-height:1.2";
  const titulo = document.createElement("div");
  titulo.style.cssText = "font-size:22px;letter-spacing:.08em;margin:4px 0";
  const faixa = document.createElement("div");
  faixa.style.cssText = "font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase";
  const texto = document.createElement("p");
  texto.style.cssText = "font:400 15px/1.5 Georgia,serif;margin:14px 0";
  const botao = (rotulo: string, fundo: string) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = rotulo;
    b.style.cssText = `margin:4px 6px;padding:10px 18px;background:${fundo};color:inherit;border:1px solid #8a6a45;border-radius:6px;cursor:pointer;font:inherit`;
    return b;
  };
  const voltar = botao("Ficar aqui", "#2d3a2a"), entrar = botao("Entrar mesmo assim", "#4a1f1f");
  const rotulo = document.createElement("label");
  rotulo.style.cssText = "display:flex;gap:8px;align-items:center;justify-content:center;margin:0 0 12px;font:400 14px Georgia,serif;cursor:pointer";
  const marca = document.createElement("input");
  marca.type = "checkbox";
  rotulo.append(marca, "Não mostrar novamente");
  box.append(simbolo, titulo, faixa, texto, rotulo, voltar, entrar);
  root.append(box);
  document.body.append(root);
  let destino = 0, risco = "";
  const close = () => { root.style.display = "none"; };
  voltar.onclick = close;
  entrar.onclick = () => { if (marca.checked) ocultarRisco(risco); close(); onEntrar(destino); };
  root.addEventListener("pointerdown", (e) => { if (e.target === root) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  return {
    open(zona) {
      const z = ZONES[zona], r = z?.risco ? RISCOS[z.risco] : null;
      if (!r) return;
      destino = zona; risco = z.risco!;
      const rec = NIVEL_RECOMENDADO[zona], nivel = getLevel(), fraco = !!rec && nivel < rec;
      if (!fraco && riscoOculto(risco)) { onEntrar(zona); return; } // jogador dispensou o aviso (abaixo do nível recomendado ele ainda aparece)
      marca.checked = false;
      simbolo.textContent = r.simbolo;
      simbolo.style.color = titulo.style.color = faixa.style.color = box.style.borderColor = r.cor;
      titulo.textContent = z.name;
      faixa.textContent = r.nome;
      texto.textContent = fraco ? `${r.aviso} Seu nível (${nivel}) está abaixo do recomendado (${rec}).` : r.aviso;
      root.style.display = "flex";
    },
    close,
  };
}
