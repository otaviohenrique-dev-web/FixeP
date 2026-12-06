import Phaser from "phaser";
import { COLETA_ALCANCE, COLETA_MAO, GRAUS, Msg, PROFISSOES_LISTA, RECURSOS_COLETA, tituloProfissao, type ColetaEvent, type Grau, type ProfissaoId } from "@frixep/shared";
import { canvasTex, groundShadow, poly, type Ctx } from "./townart";

/** Nós de coleta de uma zona .tmj: desenho, clique, nós esgotados e barra de canalização. Quem decide tudo é o servidor. */
export type NoMapa = { id: number; recursoId: string; tileX: number; tileY: number };
type Send = (type: string, msg: unknown) => void;
type Me = { x: number; y: number } | null | undefined;

const O = "#201a1c";
const tom = (hex: string, k: number) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, "0")).join("");

/** Desenho de cada nó: a forma diz a profissão, a cor diz o material; graus altos ganham brilho no chão e centelhas. */
const FORMA: Record<ProfissaoId, (c: Ctx, cor: string) => void> = {
  mineracao: (c, cor) => {
    poly(c, [[8, 52], [14, 32], [28, 24], [38, 34], [36, 56], [18, 58]], "#5d5652", O, 1.5);
    poly(c, [[28, 52], [36, 22], [48, 28], [56, 48], [46, 58], [32, 58]], "#746c66", O, 1.5);
    for (const [x, y] of [[19, 40], [29, 34], [44, 35], [47, 48], [22, 51]]) poly(c, [[x, y - 6], [x + 5, y], [x, y + 4], [x - 4, y]], cor, tom(cor, 0.45), 1);
  },
  herborismo: (c, cor) => {
    for (const [x, y] of [[16, 42], [24, 32], [34, 28], [44, 34], [49, 45]]) {
      poly(c, [[32, 56], [x - 6, y + 6], [x, y - 6], [x + 6, y + 6]], cor, O, 1.5);
      poly(c, [[32, 56], [x - 1, y + 3], [x, y - 3], [x + 1, y + 3]], tom(cor, 1.45));
    }
  },
  esfolamento: (c, cor) => { // carcaça caída: corpo, costelas expostas e crânio
    poly(c, [[8, 50], [16, 40], [34, 36], [48, 42], [52, 52], [38, 58], [18, 57]], cor, O, 1.5);
    for (const x of [22, 29, 36]) poly(c, [[x, 47], [x + 2, 31], [x + 8, 28], [x + 5, 33], [x + 4, 47]], "#e4dcc4", O, 1);
    poly(c, [[44, 44], [52, 38], [60, 43], [57, 52], [48, 52]], tom(cor, 1.3), O, 1.5);
    poly(c, [[51, 43], [55, 43], [53, 47]], O);
  },
  lenhador: (c, cor) => { // árvore morta: tronco, galhos secos e a marca de corte
    poly(c, [[27, 58], [29, 30], [18, 20], [21, 18], [30, 25], [31, 8], [35, 8], [35, 24], [45, 14], [48, 17], [37, 31], [38, 58]], cor, O, 1.5);
    poly(c, [[27, 49], [38, 46], [38, 51], [27, 54]], tom(cor, 1.7));
  },
};
/** Recursos de mãos vazias: pequenos montes soltos no chão. */
const FORMA_MAO: Record<ProfissaoId, (c: Ctx, cor: string) => void> = {
  mineracao: (c, cor) => { for (const [x, y, r] of [[22, 52, 7], [37, 55, 6], [34, 45, 5], [47, 50, 4]]) poly(c, [[x - r, y], [x - r / 2, y - r], [x + r / 2, y - r * 0.8], [x + r, y], [x + r / 3, y + r / 2], [x - r / 2, y + r / 2]], cor, O, 1.5); },
  herborismo: (c, cor) => { for (const [x, y] of [[18, 38], [27, 33], [36, 36], [45, 40]]) poly(c, [[31, 57], [x - 2, y + 4], [x, y], [34, 57]], cor, O, 1); },
  esfolamento: (c, cor) => {
    poly(c, [[16, 52], [28, 45], [42, 48], [46, 55], [30, 58], [18, 57]], cor, O, 1.5);
    poly(c, [[20, 46], [23, 43], [45, 57], [42, 59]], "#e4dcc4", O, 1);
  },
  lenhador: (c, cor) => {
    poly(c, [[12, 52], [48, 42], [50, 46], [14, 57]], cor, O, 1.5);
    poly(c, [[20, 42], [46, 56], [43, 59], [18, 46]], cor, O, 1.5);
    poly(c, [[30, 49], [33, 38], [36, 39], [34, 50]], cor, O, 1.5);
  },
};
function desenhar(c: Ctx, prof: ProfissaoId, cor: string, grau: Grau) {
  groundShadow(c, 32, 55, 22, 7, 0.35);
  if (grau > 1) { c.fillStyle = GRAUS[grau].cor + "55"; c.beginPath(); c.ellipse(32, 55, 27, 8, 0, 0, Math.PI * 2); c.fill(); }
  FORMA[prof](c, cor);
  if (grau > 1) for (const [x, y] of grau === 3 ? [[10, 24], [52, 18], [44, 8], [14, 44]] : [[11, 26], [52, 22]]) poly(c, [[x, y - 4], [x + 2, y], [x, y + 4], [x - 2, y]], GRAUS[grau].cor);
}
const ARTE: Record<string, (c: Ctx) => void> = Object.fromEntries(
  PROFISSOES_LISTA.flatMap((p): [string, (c: Ctx) => void][] => [
    ...p.materiais.map((m): [string, (c: Ctx) => void] => [m.recursoId, (c) => desenhar(c, p.id, m.cor, m.grau)]),
    [p.aMao.recursoId, (c) => { groundShadow(c, 32, 55, 19, 6, 0.3); FORMA_MAO[p.id](c, p.aMao.cor); }],
  ]),
);

export function createGathering(scene: Phaser.Scene, nos: NoMapa[], toScreen: (x: number, y: number) => { sx: number; sy: number }, send: Send, nivelDe: (id: ProfissaoId) => number) {
  const list = nos.filter((n) => RECURSOS_COLETA[n.recursoId] && ARTE[n.recursoId]).map((n) => {
    const key = `no_${n.recursoId}`;
    canvasTex(scene, key, 64, 64, ARTE[n.recursoId]);
    const p = toScreen(n.tileX, n.tileY);
    const img = scene.add.image(p.sx, p.sy, key).setOrigin(0.5, 54 / 64).setDepth(p.sy).setVisible(false); // aparece quando o servidor disser onde está
    return { ...n, sx: p.sx, sy: p.sy, img, vazio: false };
  });
  const label = scene.add.text(0, 0, "", { fontFamily: "Cinzel, Georgia, serif", fontSize: "12px", color: "#f4ecd2", stroke: "#111018", strokeThickness: 3, align: "center" }).setOrigin(0.5, 0).setDepth(1e5);
  const bar = scene.add.graphics().setDepth(1e5 + 1);
  let canal: { id: number; ms: number; de: number } | null = null;
  let pendente: number | null = null; // clicou de longe: pede a coleta ao chegar
  let now = 0;
  return {
    sync: () => send(Msg.ColetaSync, {}),
    onEvent(ev: ColetaEvent) {
      if (ev.s === "inicio") canal = { id: ev.id, ms: ev.ms, de: now };
      else if (ev.s === "fim") canal = null;
      else {
        for (const [id, x, y] of ev.nos) { // o servidor diz onde cada nó está (rodízio de lugares)
          const n = list.find((q) => q.id === id);
          if (!n || (n.tileX === x && n.tileY === y && n.img.visible)) continue;
          const p = toScreen(x, y);
          Object.assign(n, { tileX: x, tileY: y, sx: p.sx, sy: p.sy });
          n.img.setPosition(p.sx, p.sy).setDepth(p.sy).setVisible(true);
        }
        for (const n of list) n.vazio = ev.esgotados.includes(n.id);
      }
    },
    /** Clique no mundo: se acertou um nó, coleta (ou manda andar até ele). Devolve o destino da caminhada, "perto" ou null (não era um nó). */
    click(wx: number, wy: number, me: Me): { x: number; y: number } | "perto" | null {
      pendente = null;
      const n = list.find((q) => q.img.visible && Math.abs(wx - q.sx) < 24 && wy > q.sy - 46 && wy < q.sy + 10);
      if (!n || !me) return null;
      if (Math.hypot(me.x - n.tileX, me.y - n.tileY) <= COLETA_ALCANCE - 0.1) { send(Msg.Coletar, { id: n.id }); return "perto"; }
      pendente = n.id;
      const d = Math.hypot(me.x - n.tileX, me.y - n.tileY);
      return { x: n.tileX + (me.x - n.tileX) / d, y: n.tileY + (me.y - n.tileY) / d };
    },
    cancelPending: () => { pendente = null; },
    update(time: number, me: Me) {
      now = time;
      let perto: (typeof list)[number] | undefined, best = 3;
      for (const n of list) {
        n.img.setAlpha(n.vazio ? 0.3 : 1); // sem carga: esmaecido (nenhum tempo de volta é mostrado)
        const d = me && n.img.visible ? Math.hypot(me.x - n.tileX, me.y - n.tileY) : 99;
        if (d < best) { best = d; perto = n; }
      }
      if (pendente !== null && me) {
        const n = list.find((q) => q.id === pendente)!;
        if (Math.hypot(me.x - n.tileX, me.y - n.tileY) <= COLETA_ALCANCE - 0.1) { send(Msg.Coletar, { id: n.id }); pendente = null; }
      }
      label.setVisible(!!perto);
      if (perto) {
        const r = RECURSOS_COLETA[perto.recursoId];
        const falta = nivelDe(r.profissao) < r.tier;
        const grau = r.maoLivre ? COLETA_MAO : GRAUS[r.tier];
        label.setColor(grau.cor).setText(`${r.nome} · ${grau.nome}\n${perto.vazio ? "esgotado" : falta ? `requer ${tituloProfissao(r.profissao, r.tier)} (nível ${r.tier})` : "clique para coletar"}`).setPosition(perto.sx, perto.sy + 28); // abaixo do nó, para não cobrir o nome e a vida do personagem
      }
      bar.clear();
      const n = canal && list.find((q) => q.id === canal!.id);
      if (canal && n) {
        const f = Math.min(1, (time - canal.de) / canal.ms);
        bar.fillStyle(0x111018, 0.85).fillRect(n.sx - 27, n.sy + 12, 54, 8).fillStyle(0xe0b95c, 1).fillRect(n.sx - 25, n.sy + 14, 50 * f, 4);
      }
    },
  };
}
