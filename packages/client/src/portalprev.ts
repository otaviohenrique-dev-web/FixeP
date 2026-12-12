import Phaser from "phaser";
import type { ZoneDef } from "@frixep/shared";
import { ZONES } from "@frixep/shared";
import { grauDaZona, nomeMapa } from "./minimapa";

/**
 * Prévia do destino de TODA travessia de zona (sem menus): no computador, ao passar o mouse sobre a área do portal;
 * no celular, sozinha quando o personagem chega perto. Lê só `ZONES[zona].portals[].to`: o nome do mapa e o círculo do grau vêm de `grauDaZona`.
 */
const ALCANCE_TOQUE = 6; // tiles do portal em que a prévia aparece sozinha no celular
type Item = { x: number; y: number; r: number; card: HTMLDivElement };

const BIOMA: Record<string, string> = { town: "Cidade", ash: "Cinzas", frost: "Gelo", crypt: "Fenda sombria" };

/** de que lado do mapa a saída fica, como o jogador vê na bússola */
function lado(z: ZoneDef, p: { x: number; y: number }): string {
  const dx = p.x / z.w - 0.5, dy = p.y / z.h - 0.5;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "Saída sudeste para" : "Saída noroeste para";
  return dy > 0 ? "Saída sudoeste para" : "Saída nordeste para";
}

export class PortalPreview {
  private itens: Item[] = [];
  constructor(private scene: Phaser.Scene, toScreen: (x: number, y: number) => { sx: number; sy: number }, private zona: ZoneDef, private toque: boolean) {
    for (const p of zona.portals) {
      const dest = ZONES[p.to];
      if (!dest) continue;
      const gr = grauDaZona(dest);
      const card = document.createElement("div");
      card.className = "portal-card";
      card.style.cssText = "position:fixed;z-index:5;pointer-events:none;display:none;min-width:190px;padding:8px 10px;background:rgba(18,14,10,.9);border:1px solid #8a6d3f;border-radius:6px;color:#f4ecd2;font:12px Georgia,serif;transform:translate(-50%,-100%)";
      const linha = (a: string, b: string, cor = "#f4ecd2") => `<div style="display:flex;justify-content:space-between;gap:14px;border-top:1px solid rgba(138,109,63,.35);padding-top:3px;margin-top:3px"><span style="opacity:.65">${a}</span><span style="color:${cor}">${b}</span></div>`;
      card.innerHTML = `<div style="opacity:.65;font-size:11px">${lado(zona, p)}</div><div style="font:bold 14px Cinzel,Georgia,serif;margin-bottom:2px">${nomeMapa(dest)}</div>${linha("Bioma", BIOMA[dest.theme] ?? "")}${linha("Tipo da zona", `${gr.simbolo} ${gr.nome}`, gr.cor)}`;
      document.body.appendChild(card);
      this.itens.push({ x: p.x, y: p.y, r: p.r, card });
    }
    this.toScreen = toScreen;
  }
  private toScreen: (x: number, y: number) => { sx: number; sy: number };

  update(_time: number, ponteiro: { x: number; y: number } | null, eu: { x: number; y: number } | null) {
    let emCima = false;
    const cam = this.scene.cameras.main, canvas = this.scene.game.canvas.getBoundingClientRect(), escala = canvas.width / this.scene.scale.width;
    for (const it of this.itens) {
      const perto = this.toque ? !!eu && Math.hypot(eu.x - it.x, eu.y - it.y) <= it.r + ALCANCE_TOQUE : !!ponteiro && Math.hypot(ponteiro.x - it.x, ponteiro.y - it.y) <= it.r + 1.4;
      it.card.style.display = perto ? "block" : "none";
      if (!perto) continue;
      emCima = true;
      const { sx, sy } = this.toScreen(it.x, it.y);
      const x = canvas.left + (sx - cam.worldView.x) * cam.zoom * escala, y = canvas.top + (sy - 130 - cam.worldView.y) * cam.zoom * escala;
      it.card.style.left = `${Math.min(window.innerWidth - 110, Math.max(110, x))}px`; // nunca sai da tela
      it.card.style.top = `${Math.max(100, y)}px`;
    }
    if (!this.toque) this.scene.game.canvas.style.cursor = emCima ? "pointer" : "";
  }

  destroy() { for (const it of this.itens) it.card.remove(); this.itens = []; this.scene.game.canvas.style.cursor = ""; }
}
