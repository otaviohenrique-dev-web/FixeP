/** Verifica a disponibilidade do banco sem revelar detalhes da conexão na resposta HTTP. */
export async function databaseHealthy(query: () => Promise<unknown>, timeoutMs = 2_000): Promise<boolean> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      query(),
      new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error("health timeout")), timeoutMs); }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
