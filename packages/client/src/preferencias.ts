/** Preferências locais do jogador (só neste navegador): aviso de risco dispensado, tecla do andar automático e do retorno à cidade. */
const ler = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };

const chaveRisco = (risco: string) => `frixep.risco.oculto.${risco}`;
export const riscoOculto = (risco: string): boolean => ler(chaveRisco(risco)) === "1";
export const ocultarRisco = (risco: string) => gravar(chaveRisco(risco), "1");
export const reativarAvisosDeRisco = () => { for (const r of ["amarela", "preta"]) gravar(chaveRisco(r), null); };

export interface Atalho { code: string; ctrl: boolean; shift: boolean; alt: boolean }
export const ANDAR_PADRAO: Atalho = { code: "KeyZ", ctrl: true, shift: false, alt: false };
const CHAVE_ANDAR = "frixep.tecla.autoandar";

export function atalhoAndar(): Atalho {
  try {
    const a = JSON.parse(ler(CHAVE_ANDAR) ?? "null");
    if (a && typeof a.code === "string") return { code: a.code, ctrl: !!a.ctrl, shift: !!a.shift, alt: !!a.alt };
  } catch { /* valor estragado: usa o padrão */ }
  return ANDAR_PADRAO;
}
export const gravarAtalhoAndar = (a: Atalho | null) => gravar(CHAVE_ANDAR, a ? JSON.stringify(a) : null);

// retorno rápido à cidade: X por padrão (T já abre Talentos; a tecla pode ser trocada em Configurações)
export const RETORNO_PADRAO: Atalho = { code: "KeyX", ctrl: false, shift: false, alt: false };
const CHAVE_RETORNO = "frixep.tecla.retorno";

export function atalhoRetorno(): Atalho {
  try {
    const a = JSON.parse(ler(CHAVE_RETORNO) ?? "null");
    if (a && typeof a.code === "string") return { code: a.code, ctrl: !!a.ctrl, shift: !!a.shift, alt: !!a.alt };
  } catch { /* valor estragado: usa o padrão */ }
  return RETORNO_PADRAO;
}
export const gravarAtalhoRetorno = (a: Atalho | null) => gravar(CHAVE_RETORNO, a ? JSON.stringify(a) : null);

export const bate = (e: KeyboardEvent, a: Atalho): boolean => e.code === a.code && (e.ctrlKey || e.metaKey) === a.ctrl && e.shiftKey === a.shift && e.altKey === a.alt;
export const nomeAtalho = (a: Atalho): string => [a.ctrl && "Ctrl", a.alt && "Alt", a.shift && "Shift", a.code.replace(/^(Key|Digit)/, "")].filter(Boolean).join(" + ");
