// Unitários dos canais de chat: atalhos digitados, validação de canal e alcance do Local (funções puras de shared/chat_canais.ts).
// Uso: npx tsx test/chat-canais.unit.ts
import { lerComandoChat, canalValido, noAlcanceLocal, nomeChave, CHAT_LOCAL_RADIUS } from "@frixep/shared";

const results: boolean[] = [];
const check = (name: string, ok: boolean, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };
const j = (x: unknown) => JSON.stringify(x);

check("texto comum não é comando", lerComandoChat("olá mundo") === null && lerComandoChat("não é /g isso") === null);
check("/g e /global = global", lerComandoChat("/g oi")?.canal === "global" && lerComandoChat("/global oi")?.texto === "oi");
check("/l e /local = local", lerComandoChat("/l oi")?.canal === "local" && lerComandoChat("/local")?.canal === "local");
check("/p e /grupo = grupo", lerComandoChat("/p oi")?.canal === "grupo" && lerComandoChat("/grupo oi")?.canal === "grupo");
check("/pt nome = convite", j(lerComandoChat("/pt Fulano")) === j({ canal: "convite", texto: "Fulano" }));
check("/w nome texto = sussurro", j(lerComandoChat("/w Ana  tudo bem?")) === j({ canal: "sussurro", para: "Ana", texto: "tudo bem?" }), j(lerComandoChat("/w Ana  tudo bem?")));
check("/w sem nome = sussurro vazio", lerComandoChat("/w")?.para === "" && lerComandoChat("/w Ana")?.texto === "");
check("comando desconhecido cai como texto", lerComandoChat("/xyz oi") === null);
check("canal válido só os 4", ["global", "local", "grupo", "sussurro"].every(canalValido) && !canalValido("admin") && !canalValido(undefined) && !canalValido("__proto__"));
check("local: perto entra, longe não", noAlcanceLocal(10, 10, 10 + CHAT_LOCAL_RADIUS, 10) && !noAlcanceLocal(10, 10, 10 + CHAT_LOCAL_RADIUS + 1, 10));
check("local: coordenada inválida não entra", !noAlcanceLocal(NaN, 0, 0, 0) && !noAlcanceLocal(0, 0, Infinity, 0));
check("nome: sem diferença de caixa e espaços", nomeChave("  AnA ") === "ana" && nomeChave(5) === "");

const falhas = results.filter((r) => !r).length;
console.log(`\n${results.length - falhas}/${results.length} verificações passaram`);
if (falhas) process.exit(1);
