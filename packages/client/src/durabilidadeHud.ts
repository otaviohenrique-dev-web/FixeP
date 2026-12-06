import { EQUIP_SLOTS, estadoDu, COR_DU, type EquipSlot, type InventorySnapshot } from "@frixep/shared";
import { silhouetteSvg } from "./silhouette";

/** mesmas posições (%) dos espaços sobre o boneco do inventário (EQ_POS em inventory.ts) */
const POS: Record<EquipSlot, [number, number]> = {
  helmet: [50, 19], armor: [50, 50], boots: [50, 81], weapon: [17, 50], offhand: [83, 50], cape: [17, 19],
};
const NOME: Record<EquipSlot, string> = { weapon: "Arma", offhand: "Secundária", helmet: "Elmo", armor: "Armadura", boots: "Botas", cape: "Capa" };

const CSS = `
.du-hud{position:fixed;left:12px;bottom:112px;width:74px;aspect-ratio:262/292;z-index:20;pointer-events:none;opacity:.42;display:none}
.du-hud.on{display:block}
.du-hud .iv-sil{position:absolute;inset:0;width:100%;height:100%}
.du-hud i{position:absolute;width:15px;height:15px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #000;box-shadow:0 0 6px currentColor}
.du-hud i.quebrado{animation:duPulse 1s infinite}
@keyframes duPulse{50%{opacity:.35}}
`;

/** HUD quase transparente: silhueta do personagem com a(s) parte(s) em alerta (amarelo <=20%, vermelho <=15%, quebrada) coloridas. Só aparece com peça em alerta. */
export function mountDurabilidadeHud() {
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  const root = document.createElement("div"); root.className = "du-hud"; root.setAttribute("aria-hidden", "true");
  document.body.append(root);
  return {
    setSnapshot(s: InventorySnapshot) {
      const marcas: string[] = [];
      for (const slot of EQUIP_SLOTS) {
        if (!s.equip[slot]) continue;
        const e = estadoDu(s.equipDu?.[slot]);
        if (e === "ok") continue;
        const [x, y] = POS[slot];
        marcas.push(`<i class="${e}" title="${NOME[slot]}" style="left:${x}%;top:${y}%;background:${COR_DU[e]};color:${COR_DU[e]}"></i>`);
      }
      root.classList.toggle("on", marcas.length > 0);
      root.innerHTML = marcas.length ? silhouetteSvg() + marcas.join("") : "";
    },
  };
}
