import { databaseHealthy } from "../src/health.js";

const check = (name: string, ok: boolean) => { if (!ok) throw new Error(name); console.log(`PASS  ${name}`); };

check("banco disponível mantém health saudável", await databaseHealthy(async () => ({ rows: [{ one: 1 }] })));
check("erro de banco deixa health indisponível", !(await databaseHealthy(async () => { throw new Error("conexão perdida"); })));
check("consulta travada deixa health indisponível no prazo", !(await databaseHealthy(() => new Promise(() => {}), 10)));
