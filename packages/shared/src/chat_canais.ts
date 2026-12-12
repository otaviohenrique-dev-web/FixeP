// Canais de chat: Global (todas as zonas), Local (mesma zona, por proximidade), Grupo e Sussurro (um jogador, por nome).
// Funções puras usadas pelo servidor (roteamento) e pelo cliente (atalhos /g /l /p /w).
export const CANAIS_CHAT = ["global", "local", "grupo", "sussurro"] as const;
export type CanalChat = (typeof CANAIS_CHAT)[number];
/** alcance do chat Local, em tiles */
export const CHAT_LOCAL_RADIUS = 18;

export const canalValido = (c: unknown): c is CanalChat => typeof c === "string" && (CANAIS_CHAT as readonly string[]).includes(c);

/** o ouvinte está ao alcance de quem falou no canal Local? (mesma zona é conferida por quem chama) */
export const noAlcanceLocal = (ax: number, ay: number, bx: number, by: number): boolean =>
  Number.isFinite(ax + ay + bx + by) && Math.hypot(ax - bx, ay - by) <= CHAT_LOCAL_RADIUS;

/** nome de personagem para comparar (sem diferença de maiúsculas/espaços nas pontas) */
export const nomeChave = (n: unknown): string => (typeof n === "string" ? n.trim().toLowerCase() : "");

export interface ComandoChat { canal: CanalChat | "convite"; para?: string; texto: string }
/** atalhos de digitação: /g /l /p /grupo /local /global /w nome texto (também /s e /sussurro). /pt nome = convite (tratado à parte). null = texto comum */
export function lerComandoChat(raw: string): ComandoChat | null {
  const m = /^\/([a-zA-Zçã]+)(?:\s+([\s\S]*))?$/.exec(raw.trim());
  if (!m) return null;
  const cmd = m[1].toLowerCase();
  const resto = (m[2] ?? "").trim();
  if (cmd === "pt") return { canal: "convite", texto: resto };
  if (cmd === "g" || cmd === "global") return { canal: "global", texto: resto };
  if (cmd === "l" || cmd === "local") return { canal: "local", texto: resto };
  if (cmd === "p" || cmd === "grupo") return { canal: "grupo", texto: resto };
  if (cmd === "w" || cmd === "s" || cmd === "sussurro") {
    const sp = /^(\S+)(?:\s+([\s\S]*))?$/.exec(resto);
    return { canal: "sussurro", para: sp?.[1] ?? "", texto: (sp?.[2] ?? "").trim() };
  }
  return null;
}
