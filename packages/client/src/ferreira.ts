import {
  ITEMS, Msg, COIN_IRON, COIN_OBOL, MERGE_COUNT, RARITIES, RARITY_COLOR, RARITY_NAME, RARIDADES_CRAFT, PECA_NOME, PECAS_SET, SET_NOMES, SET_KEYS, CAPE_FAMILIAS, idCapa, setsDaClasse, type SetKey, type CapeFamilia, PROFISSOES, PROFISSOES_LISTA, GRAUS_LISTA,
  ZONES, ZONE_COINS, RECURSOS_COLETA, DESMONTAR_MATS, CLASS_DEFS, EQUIP_SLOTS, GEMAS, GEMA_BY_ID, MAX_REFINO, COR_DU,
  rarityIndex, checkMerge, zoneRarityCap, familiasArma, familiasSecundaria, nomeFamilia, receitaArma, receitaPeca, receitaFerramenta, receitaOficio, ferramentaId,
  faltasReceita, progressoSet, nomeIngrediente, custoRefino, faltasRefino, bonusRefino, isRefinavel, rotuloRefino, materiaisDesmonte, precisaConfirmarDesmonte,
  espacosDe, custoReparo, duValido, estadoDu,
  type CharClass, type EquipSlot, type Grau, type InventorySnapshot, type NpcDef, type PecaCraft, type PecaSet, type ProfissaoId, type Rarity, type Receita, arteDoItem } from "@frixep/shared";
import { bindJanelaItem } from "./item-janela";
import { mountNpcPanel, el, img, button, title, empty, chips, itemCard, grid, preview, matTile, mats } from "./npcpanel";

/**
 * Janela da Ferreira (Brasa): Criar, Fundir, Refinar, Consertar, Engastar e Desmontar sobre o padrão de npcpanel.ts.
 * Só apresentação: custos e regras vêm de @frixep/shared e o servidor confere e executa tudo.
 */
type Service = "craft" | "merge" | "refine" | "repair" | "socket" | "dismantle";
type Target = { origem: "mochila" | "equip"; slot: number | EquipSlot; id: string; rf: number; du: number; gm: string[] };
type CraftType = "arma" | "peca" | "ferramenta" | "oficio";

const icon = (id: string) => `/assets/items/item_${arteDoItem(id)}.png`;
const num = (n: number) => n.toLocaleString("pt-BR");

const SERVICES: { id: Service; label: string; icon: string; say: string }[] = [
  { id: "craft", label: "Criar", icon: icon("espada_de_ferro"), say: "Escolha o que quer, eu bato o ferro." },
  { id: "merge", label: "Fundir", icon: icon("minerio_cobre"), say: "Três iguais viram um melhor. Às vezes o fogo come um." },
  { id: "refine", label: "Refinar", icon: icon("lamina_da_geada"), say: "Mais fio, mais couraça. Nunca quebro peça." },
  { id: "repair", label: "Consertar", icon: icon("cota_de_malha"), say: "Mostre o estrago." },
  { id: "socket", label: "Engastar", icon: icon("mat_estilhaco_eclipse"), say: "Pedra boa pede sangue como pagamento." },
  { id: "dismantle", label: "Desmontar", icon: icon("ferr_machado_t1"), say: "O que não presta vira material." },
];

// ---------------- onde achar: montado a partir das tabelas do jogo (drops das zonas, nós de coleta, desmonte)
const MOBS: Record<string, string> = { skeleton: "Esqueletos", wolf: "Lobos", wraith: "Espectros" };
const DISMANTLE_KEY: Record<string, "ferro" | "couro" | "essencia"> = { mat_ferro_bruto: "ferro", mat_couro_curtido: "couro", mat_essencia_arcana: "essencia" };
type Source = { mob?: string; icon?: string; text: string };

function sourcesOf(id: string): Source[] {
  if (id === COIN_IRON.id) return [{ icon: icon("coin_bag"), text: "Bolsas de inimigos e vendas ao Garrick" }];
  const zones = Object.values(ZONES);
  if (id === COIN_OBOL.id) return zones.filter((z) => ZONE_COINS[z.id]).map((z) => ({ icon: icon("coin_obol"), text: `${z.boss ? `${z.boss.name} e inimigos` : "Inimigos"} · ${z.name} (raro)` }));
  const out: Source[] = [];
  for (const r of Object.values(RECURSOS_COLETA)) {
    if (r.itemDropId !== id) continue;
    const p = PROFISSOES[r.profissao];
    out.push({ icon: icon(ferramentaId(p.ferramenta, r.tier)), text: r.maoLivre ? `${r.nome} (à mão)` : `${r.nome} · coleta grau ${r.tier}` });
  }
  const drops = zones.map((z) => ({ z, w: (z.drops?.materials as Record<string, number> | undefined)?.[id] ?? 0 })).filter((d) => d.w > 0).sort((a, b) => b.w - a.w);
  for (const { z } of drops) {
    const kind = z.enemies[0]?.kind ?? "";
    out.push({ mob: kind, text: `${MOBS[kind] ?? "Inimigos"} · ${z.name}` });
  }
  const key = DISMANTLE_KEY[id];
  if (key) {
    const from = DESMONTAR_MATS.findIndex((m, i) => i > 0 && m[key] > 0);
    if (from > 0) out.push({ icon: icon("ferr_machado_t1"), text: `Desmontar peça ${RARITY_NAME[RARITIES[from]].toLowerCase()} ou melhor` });
  }
  return out;
}

function sourceBox(id: string): HTMLElement {
  const box = el("div", "np-box");
  box.append(el("b", "", nomeIngrediente(id)));
  const list = sourcesOf(id);
  for (const s of list) {
    const row = el("div", "np-src");
    if (s.mob && MOBS[s.mob]) {
      const mob = el("span", "np-mob");
      const sprite = el("i");
      sprite.style.backgroundImage = `url(/assets/placeholder/${s.mob}.png)`;
      mob.append(sprite);
      row.append(mob);
    } else if (s.icon) row.append(img(s.icon));
    row.append(el("span", "", s.text));
    box.append(row);
  }
  if (!list.length) box.append(el("div", "np-src", "Procure no Leiloeiro."));
  return box;
}

export function createFerreira(opts: { card: HTMLElement; send(type: string, payload: unknown): void; getClass(): CharClass; getZone(): number; getLevel(): number; onClose(): void }) {
  let service: Service = "craft";
  let npc: NpcDef;
  let snap: InventorySnapshot;
  let where = ""; // material cujo "onde achar" está aberto
  const picked = new Set<number>(); // fundir: espaços escolhidos
  let selected = ""; // refinar/consertar/engastar/desmontar: "origem:espaço"
  const craft: { tipo: CraftType; peca: PecaCraft; raridade: Rarity; arma: string; sec: string; prof: ProfissaoId; grau: Grau; oficio: PecaSet; setKey: SetKey; capa: CapeFamilia } = { tipo: "arma", peca: "armor", raridade: "common", arma: "", sec: "", prof: "mineracao", grau: 1, oficio: "armor", setKey: "s0", capa: "andarilho" };

  const have = (id: string) => snap.inv.reduce((t, st) => t + (st?.id === id ? st.qty : 0), 0);
  const redraw = () => render(npc, snap);
  const tip = <T extends HTMLElement>(node: T, id: string, extra?: { rf?: number; du?: number; gm?: string[] }): T => { bindJanelaItem(node, () => ({ def: ITEMS[id], ...extra })); return node; };
  const key = (t: { origem: string; slot: number | EquipSlot }) => `${t.origem}:${t.slot}`;

  /** todo equipamento do jogador (mochila e vestido) */
  function gear(): Target[] {
    const out: Target[] = [];
    for (const s of EQUIP_SLOTS) {
      const id = snap.equip[s];
      if (id) out.push({ origem: "equip", slot: s, id, rf: snap.equipRf?.[s] ?? 0, du: duValido(snap.equipDu?.[s]), gm: snap.equipGm?.[s] ?? [] });
    }
    snap.inv.forEach((st, i) => { if (st && ITEMS[st.id]) out.push({ origem: "mochila", slot: i, id: st.id, rf: st.rf ?? 0, du: duValido(st.du), gm: st.gm ?? [] }); });
    return out;
  }

  const name = (t: Target) => ITEMS[t.id].name + (rotuloRefino(t.rf) ? " " + rotuloRefino(t.rf) : "");

  /** grade de equipamentos; devolve o escolhido (o primeiro, se nada foi escolhido) */
  function chooser(pick: HTMLElement, label: string, list: Target[], tag: (t: Target) => string): Target {
    const current = list.find((t) => key(t) === selected) ?? list[0];
    pick.append(title(label), grid(list.map((t) => itemCard({ icon: icon(t.id), name: name(t), color: RARITY_COLOR[ITEMS[t.id].rarity], tag: tag(t), selected: t === current, onClick: () => { selected = key(t); redraw(); } }))));
    return current;
  }

  /** blocos de custo; tocar num bloco mostra onde achar (começa no primeiro que falta) */
  function cost(bench: HTMLElement, items: [string, number, number][]) {
    const current = items.find((i) => i[0] === where) ?? items.find((i) => i[1] < i[2]);
    bench.append(title("Precisa de"), mats(items.map(([id, tem, precisa]) => matTile({
      icon: icon(id), name: nomeIngrediente(id), qty: `${num(tem)} / ${num(precisa)}`, missing: tem < precisa, selected: id === current?.[0],
      onClick: () => { where = id; redraw(); },
    }))));
    if (current) bench.append(title("Onde achar"), sourceBox(current[0]));
  }

  /** rodapé da bancada: aviso (opcional) e botão principal */
  function action(act: HTMLElement, label: string, onClick: () => void, enabled: boolean, note = "", bad = false) {
    if (note) act.append(el("p", bad ? "bad" : "", note));
    act.append(button("np-go", label, onClick, enabled));
  }

  function renderCraft(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    const cls = opts.getClass();
    const weapons = familiasArma(cls), offhands = familiasSecundaria(cls);
    if (!weapons.includes(craft.arma)) craft.arma = weapons[0];
    if (!offhands.includes(craft.sec)) craft.sec = offhands[0] ?? "";
    pick.append(chips<CraftType>([["arma", "Armas"], ["peca", "Armaduras"], ["ferramenta", "Ferramentas"], ["oficio", "Set de coleta"]], craft.tipo, (v) => { craft.tipo = v; where = ""; redraw(); }));

    const choice = (recipe: Receita | null, label: string, sel: boolean, set: () => void) =>
      recipe ? [itemCard({ icon: icon(recipe.item), name: label, color: RARITY_COLOR[recipe.raridade], selected: sel, onClick: () => { set(); where = ""; redraw(); } })] : [];
    const step = craft.tipo === "arma" || craft.tipo === "peca";
    pick.append(title(step ? "1. Qual peça?" : "Qual peça?"));
    if (craft.tipo === "arma") pick.append(grid(weapons.flatMap((f) => choice(receitaArma(f, craft.raridade), nomeFamilia(f), craft.arma === f, () => { craft.arma = f; }))));
    else if (craft.tipo === "peca") pick.append(
      chips<string>(SET_NOMES[cls].map((n, i) => [SET_KEYS[i], `${n.nome} (${setsDaClasse(cls)[i]?.tema ?? ""})`] as [string, string]), craft.setKey, (v) => { craft.setKey = v as SetKey; where = ""; redraw(); }),
      grid([
      ...PECAS_SET.flatMap((p) => choice(receitaPeca(p, craft.raridade, cls, craft.setKey), PECA_NOME[p], craft.peca === p, () => { craft.peca = p; })),
      ...CAPE_FAMILIAS.flatMap((f) => choice(receitaPeca("capa", craft.raridade, cls, f), ITEMS[idCapa(f, craft.raridade)]?.name.replace(/ [^ ]+$/, "") ?? f, craft.peca === "capa" && craft.capa === f, () => { craft.peca = "capa"; craft.capa = f; })),
      ...offhands.flatMap((f) => choice(receitaPeca("secundaria", craft.raridade, cls, f), nomeFamilia(f), craft.peca === "secundaria" && craft.sec === f, () => { craft.peca = "secundaria"; craft.sec = f; })),
    ]));
    else if (craft.tipo === "oficio") pick.append(grid(PECAS_SET.flatMap((p) => choice(receitaOficio(p, cls), PECA_NOME[p], craft.oficio === p, () => { craft.oficio = p; }))));
    else pick.append(
      grid(PROFISSOES_LISTA.flatMap((p) => { const id = ferramentaId(p.ferramenta, craft.grau); return choice(receitaFerramenta(id), ITEMS[id].name, craft.prof === p.id, () => { craft.prof = p.id; }); })),
      title("Grau"), chips(GRAUS_LISTA.map((g) => [String(g.grau), g.nome] as [string, string]), String(craft.grau), (v) => { craft.grau = Number(v) as Grau; where = ""; redraw(); }),
    );

    if (step) {
      const row = el("div", "np-rar");
      for (const r of RARIDADES_CRAFT) {
        const b = button("", RARITY_NAME[r], () => { craft.raridade = r; where = ""; redraw(); });
        b.style.setProperty("--r", RARITY_COLOR[r]);
        b.setAttribute("aria-pressed", String(r === craft.raridade));
        row.append(b);
      }
      pick.append(title("2. Qual raridade?"), row);
    }

    const tool = ferramentaId(PROFISSOES[craft.prof].ferramenta, craft.grau);
    const r: Receita | null = craft.tipo === "ferramenta" ? receitaFerramenta(tool)
      : craft.tipo === "oficio" ? receitaOficio(craft.oficio, cls)
      : craft.tipo === "arma" ? receitaArma(craft.arma, craft.raridade)
      : receitaPeca(craft.peca, craft.raridade, cls, craft.peca === "secundaria" ? craft.sec : craft.peca === "capa" ? craft.capa : craft.setKey);
    if (!r) {
      bench.append(empty("Não há receita para essa escolha."));
      action(act, "Forjar", () => {}, false, "Escolha outra peça ou raridade.", true);
      return;
    }
    const item = ITEMS[r.item];
    bench.append(tip(preview(icon(r.item), item.name, [item.tool ? "Ferramenta" : `${RARITY_NAME[r.raridade]} · nível ${r.minLevel}`, item.desc], RARITY_COLOR[r.raridade]), r.item));
    cost(bench, [
      ...Object.entries(r.mats).map(([id, need]) => [id, have(id), need] as [string, number, number]),
      [COIN_IRON.id, snap.iron, r.tostoes],
      ...(r.obolos ? [[COIN_OBOL.id, snap.obols, r.obolos] as [string, number, number]] : []),
    ]);
    if (item.tool) bench.append(el("p", "", "Coleta o próprio grau na velocidade normal e um grau acima com o dobro do tempo; em graus abaixo fica 1,5× mais rápida por grau."));
    if ((craft.tipo === "peca" && craft.peca !== "secundaria" && craft.peca !== "capa") || craft.tipo === "oficio") {
      const rarity: Rarity = craft.tipo === "oficio" ? "common" : craft.raridade;
      const owned = (id: string) => snap.inv.some((st) => st?.id === id) || Object.values(snap.equip).includes(id);
      const set = progressoSet(cls, rarity, owned, craft.tipo === "oficio" ? "s0" : craft.setKey);
      bench.append(title(`Set ${RARITY_NAME[rarity]} de ${CLASS_DEFS[cls].name}: ${set.tem} de ${set.total}`), mats(set.pecas.map((p) => matTile({ icon: icon(p.item), name: p.nome, qty: p.tem ? "tem" : "falta", missing: !p.tem }))));
    }
    const missing = faltasReceita(r, have, snap.iron, snap.obols);
    const send = () => opts.send(Msg.Craft, craft.tipo === "ferramenta" ? { npc: npc.id, tipo: "ferramenta", familia: tool }
      : craft.tipo === "oficio" ? { npc: npc.id, tipo: "oficio", peca: craft.oficio }
      : { npc: npc.id, tipo: craft.tipo, familia: craft.tipo === "arma" ? craft.arma : craft.peca === "secundaria" ? craft.sec : craft.peca === "capa" ? craft.capa : craft.tipo === "peca" ? craft.setKey : undefined, peca: craft.tipo === "peca" ? craft.peca : undefined, raridade: craft.raridade });
    if (opts.getLevel() < r.minLevel) action(act, `Requer nível ${r.minLevel}`, send, false, `Você está no nível ${opts.getLevel()}.`, true);
    else if (missing.length) action(act, "Forjar", send, false, "Faltam: " + missing.map((f) => nomeIngrediente(f.id)).join(", ") + ".", true);
    else action(act, "Forjar", send, true, item.tool ? "Basta levar a ferramenta na mochila." : "O item sai com afixos sorteados; a receita é sempre a mesma.");
  }

  function renderMerge(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    for (const i of [...picked]) { const st = snap.inv[i]; if (!st || !ITEMS[st.id] || ITEMS[st.id].kind === "potion") picked.delete(i); }
    const first = [...picked][0];
    const f = first !== undefined ? ITEMS[snap.inv[first]!.id] : null;
    const cards: HTMLElement[] = [];
    snap.inv.forEach((st, i) => {
      if (!st || !ITEMS[st.id]) return;
      const d = ITEMS[st.id];
      if (d.kind === "potion" || d.kind === "material" || d.tool) return;
      const ok = !f || (d.kind === f.kind && d.rarity === f.rarity && d.cls === f.cls);
      cards.push(itemCard({
        icon: icon(st.id), name: d.name, color: RARITY_COLOR[d.rarity], tag: RARITY_NAME[d.rarity], selected: picked.has(i), enabled: ok || picked.has(i),
        onClick: () => { if (picked.has(i)) picked.delete(i); else if (picked.size < MERGE_COUNT) picked.add(i); redraw(); },
      }));
    });
    pick.append(title(`Toque em ${MERGE_COUNT} peças iguais`), cards.length ? grid(cards) : empty("Você não tem equipamentos na mochila."),
      el("p", "", `Mesmo tipo, raridade e classe. Teto da forja nesta zona: ${RARITY_NAME[zoneRarityCap(opts.getZone())]}.`));

    const slots = el("div", "np-slots");
    const chosen = [...picked];
    for (let k = 0; k < MERGE_COUNT; k++) {
      const i = chosen[k];
      const s = button("np-slot", i === undefined ? "vazio" : "", () => { picked.delete(i); redraw(); }, i !== undefined);
      if (i !== undefined) { s.append(img(icon(snap.inv[i]!.id))); s.setAttribute("aria-label", "Tirar " + ITEMS[snap.inv[i]!.id].name); }
      slots.append(s);
    }
    bench.append(slots, el("div", "np-arrow"));

    const send = () => { opts.send(Msg.SmithMerge, { npc: npc.id, slots: [...picked] }); picked.clear(); };
    if (picked.size < MERGE_COUNT) {
      bench.append(empty("O resultado aparece aqui."));
      const left = MERGE_COUNT - picked.size;
      action(act, "Fundir", send, false, `Falta${left > 1 ? "m" : ""} ${left} peça${left > 1 ? "s" : ""}.`);
      return;
    }
    const c = checkMerge(chosen.map((i) => snap.inv[i]!.id), opts.getZone());
    if (!c.ok) {
      bench.append(empty(c.error));
      action(act, "Fundir", send, false, c.error, true);
      return;
    }
    const result = `${c.families[0]}_${c.to}`;
    const preview1 = preview(icon(result), c.families.length > 1 ? `Uma peça ${RARITY_NAME[c.to].toLowerCase()}` : ITEMS[result].name, [RARITY_NAME[c.to], c.families.length > 1 ? "Sai de uma das famílias escolhidas." : "Resultado da fusão"], RARITY_COLOR[c.to]);
    const bar = el("div", "np-bar");
    const fill = el("i");
    fill.style.width = `${Math.round(c.chance * 100)}%`;
    bar.append(fill);
    bench.append(preview1, title(`Chance: ${Math.round(c.chance * 100)}%`), bar);
    cost(bench, [[COIN_IRON.id, snap.iron, c.fee]]);
    action(act, "Fundir", send, snap.iron >= c.fee, snap.iron < c.fee ? "Tostões insuficientes." : "Se falhar, a taxa e 1 dos itens se perdem.", true);
  }

  function renderRefine(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    const list = gear().filter((t) => isRefinavel(ITEMS[t.id].kind, ITEMS[t.id].rarity));
    if (!list.length) {
      pick.append(empty("Nenhum equipamento para refinar. Traga um da mochila ou vista um."));
      action(act, "Refinar", () => {}, false, "Refinável: arma, mão secundária, elmo, armadura, botas e capa.");
      return;
    }
    const t = chooser(pick, "Qual equipamento?", list, (x) => (x.origem === "equip" ? "vestido" : ""));
    const def = ITEMS[t.id];
    const c = custoRefino(t.rf, def.kind, def.rarity);
    if (!c) {
      bench.append(preview(icon(t.id), name(t), [`Refino máximo (+${MAX_REFINO}).`], RARITY_COLOR[def.rarity]));
      action(act, "Refinar", () => {}, false, "Não dá para refinar mais.");
      return;
    }
    const before = bonusRefino(t.rf, def.kind, def.rarity), after = bonusRefino(t.rf + 1, def.kind, def.rarity);
    const gain = after.dmgPct > before.dmgPct ? `+${after.dmgPct - before.dmgPct}% de dano` : `+${after.hp - before.hp} de vida`;
    const bar = el("div", "np-bar");
    const fill = el("i");
    fill.style.width = `${(t.rf / MAX_REFINO) * 100}%`;
    bar.append(fill);
    bench.append(tip(preview(icon(t.id), `${def.name} → +${t.rf + 1}`, [gain], RARITY_COLOR[def.rarity]), t.id, { rf: t.rf, du: t.du, gm: t.gm }), bar);
    cost(bench, [...Object.entries(c.mats).map(([id, need]) => [id, have(id), need] as [string, number, number]), [COIN_IRON.id, snap.iron, c.tostoes]]);
    const missing = faltasRefino(c, have, snap.iron);
    action(act, `Refinar para +${t.rf + 1}`, () => opts.send(Msg.Refine, { npc: npc.id, origem: t.origem, slot: t.slot }), !missing.length,
      missing.length ? "Faltam: " + missing.map((f) => nomeIngrediente(f.id)).join(", ") + "." : "Refinar não tem chance de falha.", !!missing.length);
  }

  function renderRepair(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    const price = (t: Target) => custoReparo(t.du, ITEMS[t.id].kind, ITEMS[t.id].rarity) || 0;
    const list = gear().filter((t) => !(t.origem === "mochila" && snap.inv[t.slot as number]?.gmv) && price(t) > 0);
    const total = list.reduce((s, t) => s + price(t), 0);
    if (!list.length) {
      pick.append(empty("Nenhum equipamento danificado."));
      action(act, "Consertar", () => {}, false, "Cair em combate contra inimigos gasta a durabilidade do equipamento.");
      return;
    }
    const t = chooser(pick, "Peças gastas", list, (x) => (estadoDu(x.du) === "quebrado" ? "quebrado" : `${x.du}%`));
    pick.append(el("p", "", "Quanto mais danificada e mais rara, mais caro. Peça quebrada não dá bônus até ser consertada."));
    const state = estadoDu(t.du);
    const bar = el("div", "np-bar");
    const fill = el("i");
    fill.style.width = `${t.du}%`;
    if (state !== "ok") fill.style.background = COR_DU[state];
    bar.append(fill);
    bench.append(tip(preview(icon(t.id), name(t), [t.origem === "equip" ? "Vestido" : "Na mochila", state === "quebrado" ? "QUEBRADO" : `Durabilidade ${t.du}%`], RARITY_COLOR[ITEMS[t.id].rarity]), t.id, { rf: t.rf, du: t.du, gm: t.gm }), bar);
    cost(bench, [[COIN_IRON.id, snap.iron, price(t)]]);
    action(act, `Consertar · ${num(price(t))}`, () => opts.send(Msg.Repair, { npc: npc.id, origem: t.origem, slot: t.slot }), snap.iron >= price(t));
    act.append(button("np-go alt", `Consertar tudo · ${num(total)}`, () => opts.send(Msg.Repair, { npc: npc.id, todos: true }), snap.iron >= total));
  }

  function renderSocket(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    const slotsOf = (t: Target) => espacosDe(ITEMS[t.id].kind, ITEMS[t.id].rarity);
    const list = gear().filter((t) => slotsOf(t) > 0);
    if (!list.length) {
      pick.append(empty("Nenhum equipamento com espaço para gema. Engasta a partir do incomum (armas ganham um espaço a mais)."));
      act.append(el("p", "", "Engaste só equipamento de raridade incomum para cima."));
      return;
    }
    const t = chooser(pick, "Qual equipamento?", list, (x) => `${x.gm.length}/${slotsOf(x)}`);
    const def = ITEMS[t.id], total = slotsOf(t), free = t.gm.length < total;
    bench.append(tip(preview(icon(t.id), name(t), [`${total} espaço${total > 1 ? "s" : ""} de gema`], RARITY_COLOR[def.rarity]), t.id, { rf: t.rf, du: t.du, gm: t.gm }), title("Espaços"));
    for (let k = 0; k < total; k++) {
      const gem = t.gm[k];
      const row = el("div", "np-box np-src");
      row.append(el("span", "", `${k + 1}. ${gem ? GEMA_BY_ID[gem].nome : "livre"}`));
      if (gem) {
        const b = button("np-go alt", "Remover", () => opts.send(Msg.Unsocket, { npc: npc.id, origem: t.origem, slot: t.slot, idx: k }));
        b.style.cssText = "width:auto;margin-left:auto";
        row.append(b);
      }
      bench.append(row);
    }
    if (t.gm.length) bench.append(el("p", "", "Remover libera o espaço; a gema se perde."));
    const gems = GEMAS.filter((g) => g.kinds.includes(def.kind));
    bench.append(title("Gemas"), mats(gems.map((g) => matTile({ icon: icon("mat_estilhaco_eclipse"), name: `${g.nome} · +${g.valor}${g.stat === "dmgPct" ? "% dano" : " vida"}`, qty: `${num(snap.obols)} / ${g.obolos}`, missing: snap.obols < g.obolos }))));
    if (gems.some((g) => snap.obols < g.obolos)) bench.append(title("Onde achar"), sourceBox(COIN_OBOL.id));
    for (const g of gems) action(act, `Engastar ${g.nome}`, () => opts.send(Msg.Socket, { npc: npc.id, origem: t.origem, slot: t.slot, gema: g.id }), free && snap.obols >= g.obolos,
      !free ? "Sem espaço livre." : snap.obols < g.obolos ? "Faltam Óbolos de Sangue." : "", true);
  }

  function renderDismantle(pick: HTMLElement, bench: HTMLElement, act: HTMLElement) {
    const list = gear().filter((t) => t.origem === "mochila" && materiaisDesmonte(t.id, t.rf));
    if (!list.length) {
      pick.append(empty("Nada para desmontar. Traga um equipamento da mochila."));
      action(act, "Desmontar", () => {}, false, "Desmontável: arma, mão secundária, elmo, armadura, botas e capa.");
      return;
    }
    const t = chooser(pick, "Peças da mochila", list, (x) => RARITY_NAME[ITEMS[x.id].rarity]);
    const def = ITEMS[t.id];
    const confirm = precisaConfirmarDesmonte(def.rarity);
    bench.append(tip(preview(icon(t.id), name(t), ["Será destruído."], RARITY_COLOR[def.rarity]), t.id, { rf: t.rf, du: t.du, gm: t.gm }), el("div", "np-arrow"), title("Você recebe"),
      mats(Object.entries(materiaisDesmonte(t.id, t.rf) ?? {}).map(([id, qty]) => matTile({ icon: icon(id), name: nomeIngrediente(id), qty: `+${num(qty)}` }))));
    action(act, "Desmontar", () => {
      if (confirm && !window.confirm(`Desmontar ${def.name}? O item será destruído e você recebe os materiais. Não pode ser desfeito.`)) return;
      opts.send(Msg.Dismantle, { npc: npc.id, slot: t.slot, confirm: true });
    }, true, confirm ? `Item ${RARITY_NAME[def.rarity].toLowerCase()}: vai pedir confirmação.` : "Se a mochila não tiver espaço para os materiais, o item fica.", confirm);
  }

  const RENDER: Record<Service, (pick: HTMLElement, bench: HTMLElement, act: HTMLElement) => void> = {
    craft: renderCraft, merge: renderMerge, refine: renderRefine, repair: renderRepair, socket: renderSocket, dismantle: renderDismantle,
  };

  function render(n: NpcDef, s: InventorySnapshot) {
    npc = n;
    snap = s;
    const current = SERVICES.find((x) => x.id === service)!;
    const panel = mountNpcPanel(opts.card, {
      name: `${n.name}, a ${n.title}`, say: current.say, portrait: "/assets/placeholder/npc_smith.png", services: SERVICES, current: service,
      coins: [{ icon: icon(COIN_IRON.id), value: num(s.iron), label: COIN_IRON.name }, { icon: icon(COIN_OBOL.id), value: num(s.obols), label: COIN_OBOL.name }],
      onService: (id) => { service = id as Service; picked.clear(); selected = ""; where = ""; redraw(); },
      onClose: opts.onClose,
    });
    RENDER[service](panel.pick, panel.bench, panel.act);
    panel.restoreScroll();
  }

  return {
    render,
    /** a conversa abriu de novo: volta para Criar */
    reset() { service = "craft"; picked.clear(); selected = ""; where = ""; delete opts.card.dataset.service; },
  };
}
