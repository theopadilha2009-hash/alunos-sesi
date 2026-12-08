/**
 * Teto de espera das chamadas ao Supabase.
 *
 * Com o banco fora do ar, o postgrest-js refaz sozinho o GET que falha por
 * rede (1s + 2s + 4s) e o fetch não tem timeout: a página ficava ~8s pendurada
 * antes de mostrar o erro. `retry: false` desliga o refazer e `comLimite` corta
 * a chamada que passa do teto. Os dois juntos: o `TimeoutError` não é
 * `AbortError`, e com o retry ligado a chamada cortada seria refeita.
 */

export const TETO_MS = 5000;

type Fetch = typeof fetch;

export function comLimite(base: Fetch, tetoMs: number = TETO_MS): Fetch {
  return (entrada, init) =>
    base(entrada, { ...init, signal: init?.signal ?? AbortSignal.timeout(tetoMs) });
}

export const OPCOES_RESILIENCIA = {
  db: { retry: false },
  global: { fetch: comLimite((entrada, init) => fetch(entrada, init)) },
} as const;
