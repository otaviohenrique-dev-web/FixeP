// Skills do Arqueiro (Fase 2B): dados, ligação com os slots E/D/R/F e efeitos novos. Uso: npx tsx test/arqueiro-skills.unit.ts (a partir de packages/server)
import { CLASS_DEFS, classAction, skillDoSlot, slotProvisorio, opcoesDaPeca, ARMA_E, skillTooltip, SKILL_TEXT, ITEMS, setDaPeca, SLOTS_PECA, type SlotPeca } from "@frixep/shared";

let falhas = 0;
const check = (nome: string, ok: boolean, detalhe = "") => { if (!ok) falhas++; console.log(`${ok ? "PASS" : "FAIL"}  ${nome}${detalhe ? "  -> " + detalhe : ""}`); };
const A = CLASS_DEFS.archer.actions;

console.log("== E por arma");
check("Arco Longo = Salva Final", A[ARMA_E.arco_longo.skill].name === "Salva Final" && !ARMA_E.arco_longo.todo2b);
check("Arco Curto = Chuva (acelera o ataque 60% por 4 s)", A[ARMA_E.arco_curto.skill].name === "Chuva" && A[ARMA_E.arco_curto.skill].hasteAtkPct === 60 && A[ARMA_E.arco_curto.skill].hasteS === 4);
const v = A[ARMA_E.besta.skill];
check("Besta = Virote Explosivo (blast, dano alto, definitiva)", v.name === "Virote Explosivo" && v.kind === "blast" && (v.blast ?? 0) > 2 && (v.dmg ?? 0) >= 40 && !ARMA_E.besta.todo2b);

console.log("\n== Peças: 3 opções definitivas por slot");
const nomes: Record<SlotPeca, string[]> = { d: ["Olhar de Águia", "Flecha de Rede", "Disparo de Aviso"], r: ["Cura de Emergência", "Rajada Rápida", "Cobertura de Folhas"], f: ["Rolamento Longo", "Passo Fantasma", "Estrepes"] };
for (const s of SLOTS_PECA) {
  const ops = opcoesDaPeca("archer", s);
  check(`slot ${s.toUpperCase()}: ${nomes[s].join(" / ")}`, ops.length === 3 && ops.every((o, i) => classAction("archer", o.skill).name === nomes[s][i] && !o.todo2b), ops.map((o) => classAction("archer", o.skill).name).join(", "));
}
const todas = Object.keys(A).filter((k) => k.startsWith("x_"));
check("todas as skills x_* têm texto de dica", todas.every((k) => !!SKILL_TEXT[A[k as keyof typeof A].name]?.desc));
check("custos e recargas dentro da faixa (peça: 20–40 de Foco e 8–25 s; ultimate de arma 35–45 s)", todas.filter((k) => k !== "x_virote").every((k) => { const d = A[k as keyof typeof A]; return (d.cost ?? 0) >= 20 && (d.cost ?? 0) <= 40 && d.cd >= 8 && d.cd <= 25; }) && A.x_virote.cd >= 35 && A.x_virote.cd <= 45);

console.log("\n== Efeitos");
check("Olhar de Águia: crítico + alcance, 5 s", A.x_olhar_aguia.kind === "selfBuff" && (A.x_olhar_aguia.critPct ?? 0) > 0 && A.x_olhar_aguia.critS === 5 && (A.x_olhar_aguia.rangePct ?? 0) > 0);
check("Marca do Caçador: +15% de dano por 6 s", A.x_marca.shredPct === 15 && A.x_marca.shredS === 6 && A.x_marca.kind === "projectile");
check("Disparo de Aviso: atordoa 0,8 s", A.x_aviso.stunS === 0.8);
check("Tiro Certeiro: projétil único, dano > Perfurar e > Salva", A.x_tiro_certeiro.kind === "projectile" && !A.x_tiro_certeiro.pierce && (A.x_tiro_certeiro.dmg ?? 0) > (A.skill1.dmg ?? 0) * 3);
check("Rajada Rápida: +80% por 4 s", A.x_rajada.hasteAtkPct === 80 && A.x_rajada.hasteS === 4);
check("Cobertura de Folhas: -40% de dano por 3 s", A.x_cobertura_folhas.reduction === 0.4 && A.x_cobertura_folhas.buffS === 3);
check("Rolamento Longo: deslocamento longo com invulnerabilidade", A.x_rolamento.kind === "dodge" && (A.x_rolamento.dash ?? 0) > 5 && (A.x_rolamento.invulnS ?? 0) > 0);
check("Passo Fantasma: corrida que purifica (não é um 2º rolamento)", A.x_passo.cleanse === true && A.x_passo.kind === "selfBuff" && (A.x_passo.moveHastePct ?? 0) > 0);
check("Flecha de Rede: projétil que enraíza (a Cilada só lentifica)", A.x_rede.kind === "projectile" && (A.x_rede.rootS ?? 0) > 0);
check("Estrepes: rastro que lentifica (não é uma 2ª armadilha)", A.x_estrepes.kind === "trail" && (A.x_estrepes.slowPct ?? 0) > 0);
check("Armadilha Veloz: cilada instantânea sob os pés", A.x_armadilha.kind === "trap" && A.x_armadilha.armS === 0 && A.x_armadilha.placeRange === 0);
check("classAction resolve as chaves x_* e a dica mostra os números", classAction("archer", "x_olhar_aguia").critPct === 20 && skillTooltip(A.x_olhar_aguia, "Foco").stats.some((t) => /Crítico/.test(t)));
check("as outras classes seguem iguais (sem x_ do arqueiro)", !Object.keys(CLASS_DEFS.warrior.actions).some((k) => k === "x_marca"));

console.log("\n== Ligação com os slots (equipamento real)");
const arma = (w: string) => Object.values(ITEMS).find((i) => i.kind === "weapon" && i.wtype === w)?.id ?? null;
const peca = (kind: "helmet" | "armor" | "boots") => Object.values(ITEMS).find((i) => i.kind === kind && i.cls === "archer" && setDaPeca(i.id))?.id ?? null;
const eq = { weapon: arma("besta"), helmet: peca("helmet"), armor: peca("armor"), boots: peca("boots") };
check("há besta e peças de set do arqueiro no catálogo", Object.values(eq).every(Boolean), JSON.stringify(eq));
check("E com besta dispara x_virote", skillDoSlot("archer", "e", eq, {}) === "x_virote");
check("D/R/F seguem a escolha", skillDoSlot("archer", "d", eq, { d: 2 }) === "x_aviso" && skillDoSlot("archer", "r", eq, {}) === "pc_emergencia" && skillDoSlot("archer", "f", eq, { f: 1 }) === "x_passo");
check("nenhuma skill do arqueiro é mais provisória", (["e", "d", "r", "f"] as const).every((s) => !slotProvisorio("archer", s, eq, {})));

console.log(falhas ? `\n${falhas} falha(s)` : "\nok");
process.exit(falhas ? 1 : 0);
