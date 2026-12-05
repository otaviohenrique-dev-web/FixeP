import Phaser from "phaser";
import { COLETA_ALCANCE, Msg, RECURSOS_COLETA, type ColetaEvent } from "@frixep/shared";
import { canvasTex, groundShadow, poly, type Ctx } from "./townart";

/** Nós de coleta de uma zona .tmj: desenho, clique, nós esgotados e barra de canalização. Quem decide tudo é o servidor. */
export type NoMapa = { id: number; recursoId: string; tileX: number; tileY: number };
type Send = (type: string, msg: unknown) => void;
type Me = { x: number; y: number } | null | undefined;

const O = "#201a1c";
const ARTE: Record<string, (c: Ctx) => void> = {
  cobre_bruto: (c) => {
    groundShadow(c, 32, 54, 24, 8, 0.35);
    poly(c, [[8, 52], [14, 32], [28, 24], [38, 34], [36, 56], [18, 58]], "#6d655f", O, 1.5);
    poly(c, [[28, 52], [36, 22], [48, 28], [56, 48], [46, 58], [32, 58]], "#837a72", O, 1.5);
    for (const [x, y] of [[19, 40], [29, 34], [44, 35], [47, 48], [22, 51]]) poly(c, [[x, y - 5], [x + 5, y], [x, y + 4], [x - 4, y]], "#d98545", "#6a3416", 1);
  },
  madeira_comum: (c) => {
    groundShadow(c, 32, 56, 17, 6, 0.35);
    poly(c, [[28, 44], [36, 44], [37, 58], [27, 58]], "#6e4a2b", O, 1.5);
    for (const [y, w] of [[48, 21], [36, 17], [24, 12]]) poly(c, [[32, y - 22], [32 + w, y], [32, y - 4], [32 - w, y]], "#3f6a45", O, 1.5);
    poly(c, [[27, 52], [37, 49], [37, 53], [27, 56]], "#d9b25a"); // marca de corte
  },
  erva_simples: (c) => {
    groundShadow(c, 32, 55, 18, 6, 0.3);
    for (const [x, y] of [[16, 42], [24, 32], [34, 28], [44, 34], [49, 45]]) {
      poly(c, [[32, 56], [x - 6, y + 6], [x, y - 6], [x + 6, y + 6]], "#b8323c", O, 1.5);
      poly(c, [[32, 56], [x - 1, y + 3], [x, y - 3], [x + 1, y + 3]], "#ef6a5e");
    }
  },
};

export function createGathering(scene: Phaser.Scene, nos: NoMapa[], toScreen: (x: number, y: number) => { sx: number; sy: number }, send: Send) {
  const list = nos.filter((n) => RECURSOS_COLETA[n.recursoId] && ARTE[n.recursoId]).map((n) => {
    const key = `no_${n.recursoId}`;
    canvasTex(scene, key, 64, 64, ARTE[n.recursoId]);
    const p = toScreen(n.tileX, n.tileY);
    const img = scene.add.image(p.sx, p.sy, key).setOrigin(0.5, 54 / 64).setDepth(p.sy).setVisible(false); // aparece quando o servidor disser onde está
    const timer = scene.add.text(p.sx, p.sy + 8, "", { fontFamily: "Cinzel, Georgia, serif", fontSize: "13px", fontStyle: "bold", color: "#ffd98a", stroke: "#111018", strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(1e5 - 1).setVisible(false);
    return { ...n, sx: p.sx, sy: p.sy, img, timer, volta: 0 };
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
          n.timer.setPosition(p.sx, p.sy + 8);
        }
        for (const n of list) { const e = ev.esgotados.find(([id]) => id === n.id); n.volta = e ? now + e[1] * 1000 : 0; }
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
        const falta = Math.ceil((n.volta - time) / 1000);
        n.img.setAlpha(falta > 0 ? 0.3 : 1);
        n.timer.setVisible(falta > 0 && n.img.visible); // contagem regressiva sempre à vista sobre o nó esgotado
        if (falta > 0) n.timer.setText(`${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`);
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
        label.setText(perto.volta > time ? `${r.nome}\nesgotado` : `${r.nome}\nclique para coletar`).setPosition(perto.sx, perto.sy + 28); // abaixo do nó, para não cobrir o nome e a vida do personagem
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
