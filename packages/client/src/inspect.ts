import {
  CLASS_DEFS, setAtivo, setBonusLinhas,
  EQUIP_SLOTS,
  EQUIP_SLOT_NAME,
  ITEMS,
  RARITY_COLOR,
  type EquipSlot,
  type InspectEvent, arteDoItem } from "@frixep/shared";
import { ICONS } from "./inventory";
import { silhouetteSvg } from "./silhouette";

const POS: Record<EquipSlot, [number, number]> = {
  helmet: [50, 19], armor: [50, 50], boots: [50, 81], weapon: [17, 50], offhand: [83, 50], cape: [17, 19],
};

const CSS = `
.in-back{position:fixed;inset:0;z-index:26;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(4,8,14,.76);backdrop-filter:blur(4px);font-family:"Cinzel",Georgia,serif;color:#e6eef9}
.in-back.open{display:flex}
.in-card{box-sizing:border-box;width:min(760px,100%);max-height:calc(100dvh - 24px);overflow-x:hidden;overflow-y:auto;padding:16px 20px;border-radius:12px;background:linear-gradient(180deg,#182439,#090f18);border:2px solid #c9a45c;box-shadow:0 18px 48px rgba(0,0,0,.85)}
.in-head{display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid rgba(201,164,92,.35)}
.in-portrait{flex:none;width:58px;height:58px;box-sizing:border-box;border:2px solid #c9a45c;border-radius:9px;background:#172132;image-rendering:pixelated}
.in-identity{min-width:0;flex:1}
.in-title{margin:0;font:800 19px/1.2 "Cinzel",Georgia,serif;color:#f4e6b8;overflow-wrap:anywhere}
.in-sub{font:600 12px/1.3 Georgia,serif;color:#9fc0e0;margin-top:4px}
.in-x{flex:none;width:34px;height:34px;border-radius:8px;border:1px solid #7a5f2e;background:#161f2e;color:#f4e6b8;font:700 15px/1 sans-serif;cursor:pointer}
.in-x:hover,.in-x:focus-visible{border-color:#ffd08a;outline:2px solid #ffd08a;outline-offset:2px}
.in-ip{display:flex;align-items:baseline;justify-content:center;gap:12px;margin:14px 0;padding:9px 14px;border:1px solid #b99951;border-radius:9px;background:linear-gradient(100deg,rgba(148,102,35,.26),rgba(255,210,112,.13),rgba(148,102,35,.26));box-shadow:inset 0 1px rgba(255,230,160,.22),0 0 18px rgba(213,160,57,.15)}
.in-ip span{font:700 12px/1 "Cinzel",Georgia,serif;letter-spacing:.15em;color:#d9bf82}.in-ip strong{font:800 29px/1 Georgia,serif;color:#ffe29a;text-shadow:0 2px 8px #000;font-variant-numeric:tabular-nums}
.in-body{display:grid;grid-template-columns:262px minmax(0,1fr);gap:18px;align-items:start}
.in-sec{margin:0 0 8px;font:700 11px/1.2 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#c9a45c}
.in-doll{position:relative;width:100%;aspect-ratio:262/292;border-radius:10px;overflow:hidden;background:linear-gradient(180deg,#171719,#07080c);border:1px solid rgba(255,150,70,.25);box-shadow:inset 0 0 40px rgba(0,0,0,.7)}
.in-doll .iv-sil{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.in-slot{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:68px;height:68px;display:grid;place-items:center;padding:0;border-radius:7px;cursor:pointer;color:#7a8da3;background:radial-gradient(circle at 50% 35%,#1a2638,#05090f);border:2px solid var(--rc,rgba(160,200,240,.35));box-shadow:inset 0 0 10px #000}
.in-slot.full{box-shadow:0 0 9px var(--rc),inset 0 0 10px #000;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--rc) 30%,#0c1220),#05080e)}
.in-slot:hover,.in-slot:focus-visible,.in-slot.chosen{border-color:#ffe29a;box-shadow:0 0 12px #b99951;outline:none}
.in-slot img{width:82%;height:82%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 3px #000)}.in-slot svg{width:54%;height:54%;opacity:.55}.in-slot .in-rf{position:absolute;right:2px;top:2px;font:800 10px/1 "Cinzel",Georgia,serif;color:#ffd08a;text-shadow:0 1px 3px #000}
.in-slot .in-lbl{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);font:700 8px/1 "Cinzel",Georgia,serif;letter-spacing:.06em;text-transform:uppercase;color:#9ab0c6;white-space:nowrap;pointer-events:none}
.in-detail{min-height:64px;box-sizing:border-box;padding:10px;border-radius:7px;background:rgba(5,10,18,.72);border:1px solid rgba(160,200,240,.2);font:12px/1.4 Georgia,serif;color:#a9bfd3}.in-detail b{display:block;font:700 13px/1.3 "Cinzel",Georgia,serif;color:#f4e6b8}.in-detail small{display:block;margin-top:3px;color:#9fc0e0}
.in-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 13px;padding:5px 11px;border-radius:8px;background:rgba(6,12,20,.65);border:1px solid rgba(160,200,240,.18);font:12px/1.35 Georgia,serif;color:#cfe2f7}
.in-stat{display:flex;justify-content:space-between;gap:6px;padding:7px 0;border-bottom:1px solid rgba(160,200,240,.12)}.in-stat b{color:#f4e6b8;font-weight:700;text-align:right;font-variant-numeric:tabular-nums}
@media(max-width:620px){.in-card{width:min(390px,100%);padding:12px}.in-body{grid-template-columns:1fr;gap:12px}.in-doll{width:min(262px,100%);margin:auto}.in-portrait{width:50px;height:50px}.in-ip{margin:10px 0}}
@media(max-width:390px){.in-stats{grid-template-columns:1fr}}
`;

export interface InspectUi {
  open(data: InspectEvent): void;
  close(): void;
  isOpen(): boolean;
}

export function mountInspect(): InspectUi {
  ensureInspectStyle();

  const back = document.createElement("div");
  back.className = "in-back";
  const card = document.createElement("div");
  card.className = "in-card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Inspecionar jogador");
  back.append(card);
  document.body.append(back);

  const close = () => back.classList.remove("open");
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && back.classList.contains("open")) close(); });

  function open(d:InspectEvent) {renderInspectCard(card,d,close);back.classList.add("open");}

  return { open, close, isOpen: () => back.classList.contains("open") };
}

function ensureInspectStyle() {
  if(document.getElementById("inspect-style"))return;
  const style=document.createElement("style");style.id="inspect-style";style.textContent=CSS;document.head.append(style);
}

export function renderInspectCard(card:HTMLElement,d:InspectEvent,close?:()=>void) {
  ensureInspectStyle();
  card.replaceChildren();
  const head = document.createElement("div"); head.className = "in-head";
  const portrait = document.createElement("canvas"); portrait.className = "in-portrait"; portrait.width = portrait.height = 64;
  const image = new Image(); image.src = `/assets/placeholder/${d.cls}.png`;
  image.onload = () => portrait.getContext("2d")?.drawImage(image, 0, 0, 64, 64, 0, 0, 64, 64);
  portrait.setAttribute("role", "img"); portrait.setAttribute("aria-label", `Imagem da classe ${CLASS_DEFS[d.cls]?.name ?? d.cls}`);
  const identity = document.createElement("div"); identity.className = "in-identity";
  const title = document.createElement("h2"); title.className = "in-title"; title.textContent = d.name;
  const sub = document.createElement("div"); sub.className = "in-sub"; sub.textContent = `Nível ${d.level} · ${CLASS_DEFS[d.cls]?.name ?? d.cls}`;
  identity.append(title, sub);
  const xb = document.createElement("button"); xb.type = "button"; xb.className = "in-x"; xb.textContent = "✕"; xb.setAttribute("aria-label", "Fechar inspeção"); if(close) xb.onclick = close;
  head.append(portrait, identity); if(close) head.append(xb); card.append(head);

  const ip = document.createElement("div"); ip.className = "in-ip"; ip.setAttribute("aria-label", `IP, poder total: ${d.poder}`);
  const ipLabel = document.createElement("span"); ipLabel.textContent = "IP · PODER TOTAL";
  const ipValue = document.createElement("strong"); ipValue.textContent = d.poder.toLocaleString("pt-BR");
  ip.append(ipLabel, ipValue); card.append(ip);

  const body = document.createElement("div"); body.className = "in-body";
  const equipment = document.createElement("section");
  const eqTitle = document.createElement("h3"); eqTitle.className = "in-sec"; eqTitle.textContent = "Equipamentos";
  const doll = document.createElement("div"); doll.className = "in-doll"; doll.setAttribute("aria-label", "Equipamentos nas partes do corpo"); doll.innerHTML = silhouetteSvg();
  const detail = document.createElement("div"); detail.className = "in-detail"; detail.textContent = "Selecione um espaço para ver o equipamento.";
  for (const slot of EQUIP_SLOTS as readonly EquipSlot[]) {
    const id = d.equip?.[slot]; const def = id ? ITEMS[id] : undefined; const rf = d.equipRf?.[slot] ?? 0;
    const box = document.createElement("button"); box.type = "button"; box.className = "in-slot" + (def ? " full" : "");
    box.style.setProperty("--x", `${POS[slot][0]}%`); box.style.setProperty("--y", `${POS[slot][1]}%`);
    box.setAttribute("aria-label", `${EQUIP_SLOT_NAME[slot]}: ${def?.name ?? "vazio"}${rf ? ` +${rf}` : ""}`);
    if (def) {
      box.style.setProperty("--rc", RARITY_COLOR[def.rarity]);
      const img = document.createElement("img"); img.src = `/assets/items/item_${arteDoItem(def.id)}.png`; img.alt = "";
      img.onerror = () => { const fallback = document.createElement("span"); fallback.innerHTML = ICONS[slot]; img.replaceWith(fallback); };
      box.append(img);
      if (rf) { const badge = document.createElement("span"); badge.className = "in-rf"; badge.textContent = `+${rf}`; box.append(badge); }
    } else { const icon = document.createElement("span"); icon.innerHTML = ICONS[slot]; box.append(icon); }
    const label = document.createElement("span"); label.className = "in-lbl"; label.textContent = slot === "offhand" ? "Secundária" : EQUIP_SLOT_NAME[slot]; box.append(label);
    box.onclick = () => {
      doll.querySelectorAll(".in-slot").forEach((item) => item.classList.remove("chosen")); box.classList.add("chosen");
      detail.replaceChildren(); const name = document.createElement("b"); name.textContent = def ? `${def.name}${rf ? ` +${rf}` : ""}` : `${EQUIP_SLOT_NAME[slot]} vazio`;
      if (def) name.style.color = RARITY_COLOR[def.rarity];
      const kind = document.createElement("small"); kind.textContent = EQUIP_SLOT_NAME[slot]; detail.append(name, kind);
    };
    doll.append(box);
  }
  equipment.append(eqTitle, doll, detail);

  const attributes = document.createElement("section");
  const stTitle = document.createElement("h3"); stTitle.className = "in-sec"; stTitle.textContent = "Atributos";
  const stGrid = document.createElement("div"); stGrid.className = "in-stats"; const st = d.stats;
  const rows: [string, string][] = [
    ["Vida máxima", st.hp.toLocaleString("pt-BR")], ["Recurso máximo", st.mana.toLocaleString("pt-BR")],
    ["DPS estimado", st.dano.toLocaleString("pt-BR")], ["Redução de dano", `${st.defesaPct}%`],
    ["Chance crítica", `${st.criticoPct}%`], ["Recarga (CDR)", `${st.cdrPct}%`], ["Velocidade", st.velocidade.toFixed(1)],
  ];
  for (const [key, value] of rows) { const row = document.createElement("div"); row.className = "in-stat"; const label = document.createElement("span"); label.textContent = key; const number = document.createElement("b"); number.textContent = value; row.append(label, number); stGrid.append(row); }
  const setsTitle=document.createElement("h3");setsTitle.className="in-sec";setsTitle.style.marginTop="16px";setsTitle.textContent="Conjuntos";
  const sets=document.createElement("div");sets.className="in-detail";
  const active=setAtivo(d.equip,d.cls);
  if(!active?.n)sets.textContent="Nenhum conjunto equipado.";
  else {
    const name=document.createElement("b");name.textContent=`${active.set.nome} · ${active.n}/3 peças`;sets.append(name);
    for(const count of [2,3] as const) {
      const bonus=count===2?active.set.b2:active.set.b3;
      const on=count===3?active.n>=3:active.n===2;
      const line=document.createElement("small");line.textContent=`${count} peças · ${on?"Ativo":"Inativo"}: ${setBonusLinhas(bonus).join(", ")}`;
      if(on)line.style.color="#acdba9";sets.append(line);
    }
  }
  attributes.append(stTitle, stGrid,setsTitle,sets); body.append(equipment, attributes); card.append(body);
}
