import {
  CLASS_DEFS,
  EQUIP_SLOTS,
  EQUIP_SLOT_NAME,
  ITEMS,
  RARITY_COLOR,
  type EquipSlot,
  type InspectEvent,
} from "@frixep/shared";

const CSS = `
.in-back{position:fixed;inset:0;z-index:26;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(4,8,14,.72);backdrop-filter:blur(4px);font-family:"Cinzel",Georgia,serif;color:#e6eef9}
.in-back.open{display:flex}
.in-card{width:min(480px,100%);max-height:88vh;overflow-y:auto;padding:16px;border-radius:12px;background:linear-gradient(180deg,#151e2e,#0b111b);border:2px solid #c9a45c;box-shadow:0 0 0 1px #000,0 16px 40px rgba(0,0,0,.85)}
.in-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(201,164,92,.3)}
.in-title{margin:0;font:800 17px/1.2 "Cinzel",Georgia,serif;color:#f4e6b8}
.in-sub{font:600 12px/1.2 Georgia,serif;color:#9fc0e0;margin-top:3px}
.in-ip{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:4px 10px;border-radius:6px;background:rgba(255,208,138,.12);border:1px solid rgba(255,208,138,.45);color:#ffd08a;font:800 13px/1 "Cinzel",Georgia,serif}
.in-x{width:34px;height:34px;border-radius:8px;border:1px solid #7a5f2e;background:#161f2e;color:#f4e6b8;font:700 15px/1 sans-serif;cursor:pointer}
.in-x:hover{border-color:#c9a45c}
.in-sec{margin-top:14px;font:700 11px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#c9a45c}
.in-eq{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}
.in-slot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:66px;padding:6px 4px;border-radius:8px;background:rgba(8,14,24,.85);border:1px solid rgba(160,200,240,.22);text-align:center}
.in-slot.full{border-color:var(--rc,#8fa6c0)}
.in-slot img{width:34px;height:34px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.7))}
.in-sname{font:600 10px/1.15 Georgia,serif;color:#cfdceb;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.in-empty{font:600 10px/1.15 Georgia,serif;color:#62758d}
.in-rf{position:absolute;right:5px;top:3px;font:800 10px/1 "Cinzel",Georgia,serif;color:#ffd08a;text-shadow:0 1px 3px #000}
.in-stats{display:grid;grid-template-columns:repeat(2,1fr);gap:6px 12px;margin-top:8px;padding:10px;border-radius:8px;background:rgba(6,12,20,.65);border:1px solid rgba(160,200,240,.18);font:400 12px/1.35 Georgia,serif;color:#cfe2f7}
.in-stat{display:flex;justify-content:space-between;gap:8px}
.in-stat b{color:#f4e6b8;font-weight:700}
@media (max-width:480px){.in-eq{grid-template-columns:repeat(2,1fr)}.in-stats{grid-template-columns:1fr}}
`;

export interface InspectUi {
  open(data: InspectEvent): void;
  close(): void;
  isOpen(): boolean;
}

export function mountInspect(): InspectUi {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const back = document.createElement("div");
  back.className = "in-back";
  const card = document.createElement("div");
  card.className = "in-card";
  back.append(card);
  document.body.append(back);

  const close = () => back.classList.remove("open");
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && back.classList.contains("open")) close(); });

  function open(d: InspectEvent) {
    card.innerHTML = "";
    const head = document.createElement("div");
    head.className = "in-head";
    const left = document.createElement("div");
    const title = document.createElement("h2");
    title.className = "in-title";
    title.textContent = d.name;
    const sub = document.createElement("div");
    sub.className = "in-sub";
    sub.textContent = `Nível ${d.level} · ${CLASS_DEFS[d.cls]?.name ?? d.cls}`;
    const ip = document.createElement("div");
    ip.className = "in-ip";
    ip.textContent = `IP (Poder Total): ${d.poder}`;
    left.append(title, sub, ip);

    const xb = document.createElement("button");
    xb.type = "button";
    xb.className = "in-x";
    xb.textContent = "✕";
    xb.setAttribute("aria-label", "Fechar inspeção");
    xb.onclick = close;
    head.append(left, xb);
    card.append(head);

    const eqTitle = document.createElement("div");
    eqTitle.className = "in-sec";
    eqTitle.textContent = "Equipamentos";
    const eqGrid = document.createElement("div");
    eqGrid.className = "in-eq";

    for (const s of EQUIP_SLOTS as readonly EquipSlot[]) {
      const id = d.equip?.[s];
      const def = id ? ITEMS[id] : undefined;
      const rf = d.equipRf?.[s] ?? 0;
      const box = document.createElement("div");
      box.className = "in-slot" + (def ? " full" : "");
      if (def) {
        box.style.setProperty("--rc", RARITY_COLOR[def.rarity]);
        const sl = document.createElement("div");
        sl.className = "in-empty";
        sl.textContent = EQUIP_SLOT_NAME[s];
        const nm = document.createElement("div");
        nm.className = "in-sname";
        nm.textContent = def.name;
        nm.style.color = RARITY_COLOR[def.rarity];
        box.append(sl, nm);
        if (rf > 0) {
          const badge = document.createElement("span");
          badge.className = "in-rf";
          badge.textContent = `+${rf}`;
          box.append(badge);
        }
      } else {
        const em = document.createElement("div");
        em.className = "in-empty";
        em.textContent = EQUIP_SLOT_NAME[s];
        box.append(em);
      }
      eqGrid.append(box);
    }
    card.append(eqTitle, eqGrid);

    const stTitle = document.createElement("div");
    stTitle.className = "in-sec";
    stTitle.textContent = "Atributos";
    const stGrid = document.createElement("div");
    stGrid.className = "in-stats";
    const st = d.stats;
    const rows: [string, string][] = [
      ["Vida máxima", String(st.vida)],
      ["Mana máxima", String(st.mana)],
      ["Dano", `${Math.round(st.dano * 100)}%`],
      ["Defesa", `${Math.round(st.defesa * 100)}%`],
      ["Crítico", `${Math.round(st.critico * 100)}%`],
      ["Velocidade", `${st.velocidade.toFixed(1)}`],
      ["Alcance", `${st.alcance.toFixed(1)}`],
      ["Recarga", `${Math.round(st.recarga * 100)}%`],
    ];
    for (const [k, v] of rows) {
      const row = document.createElement("div");
      row.className = "in-stat";
      const lbl = document.createElement("span");
      lbl.textContent = k;
      const val = document.createElement("b");
      val.textContent = v;
      row.append(lbl, val);
      stGrid.append(row);
    }
    card.append(stTitle, stGrid);

    back.classList.add("open");
  }

  return {
    open,
    close,
    isOpen: () => back.classList.contains("open"),
  };
}
