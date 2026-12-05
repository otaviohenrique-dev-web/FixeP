import { sslForDatabase } from "../src/db/index.js";

const check = (name: string, ok: boolean) => { if (!ok) throw new Error(name); console.log(`PASS  ${name}`); };
const ca = "-----BEGIN CERTIFICATE-----\nTEST\n-----END CERTIFICATE-----";

check("localhost não exige TLS", sslForDatabase("postgresql://localhost/db", { NODE_ENV: "production" }) === false);
check("produção exige DATABASE_CA para banco externo", (() => {
  try { sslForDatabase("postgresql://db.example/db", { NODE_ENV: "production" }); return false; } catch (e) { return e instanceof Error && e.message.includes("DATABASE_CA obrigatório"); }
})());
const seguro = sslForDatabase("postgresql://db.example/db", { NODE_ENV: "production", DATABASE_CA: ca }) as { ca: string; rejectUnauthorized: boolean };
check("produção valida o certificado com a CA informada", seguro.ca.includes("BEGIN CERTIFICATE") && seguro.rejectUnauthorized === true);
check("desenvolvimento preserva compatibilidade sem CA", (sslForDatabase("postgresql://db.example/db", { NODE_ENV: "development" }) as { rejectUnauthorized: boolean }).rejectUnauthorized === false);
