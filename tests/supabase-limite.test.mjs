import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { comLimite, OPCOES_RESILIENCIA } from "../src/lib/supabase/limite.ts";

/**
 * Banco fora do ar não pode pendurar a página.
 *
 * Em 08/12 o projeto Supabase sumiu do DNS e `/alunos` levou 8s para mostrar o
 * erro: o postgrest-js refaz sozinho o GET que falha por rede (1s + 2s + 4s,
 * `DEFAULT_MAX_RETRIES = 3`) e nenhum cliente tinha timeout. O `retry: false`
 * desliga o refazer; o `comLimite` põe teto na espera de cada chamada. Os dois
 * são necessários: o `TimeoutError` do `AbortSignal.timeout` não é `AbortError`,
 * então com o retry ligado a chamada cortada seria refeita mais três vezes.
 */

test("corta a chamada que passa do teto", async () => {
  const lento = (_url, init) =>
    new Promise((_, rejeitar) => {
      init.signal.addEventListener("abort", () => rejeitar(init.signal.reason));
    });
  // O timer do AbortSignal.timeout não segura o event loop; no servidor o loop
  // vive por conta própria, aqui o runner sairia antes do abort disparar.
  const segura = setTimeout(() => {}, 2000);
  try {
    const inicio = Date.now();
    await assert.rejects(comLimite(lento, 50)("http://x"), { name: "TimeoutError" });
    assert.ok(Date.now() - inicio < 1000);
  } finally {
    clearTimeout(segura);
  }
});

test("respeita o signal que quem chama já passou", async () => {
  let recebido;
  const espiao = async (_url, init) => {
    recebido = init.signal;
    return new Response("ok");
  };
  const meu = new AbortController().signal;
  await comLimite(espiao, 50)("http://x", { signal: meu });
  assert.equal(recebido, meu);
});

test("preserva o resto do init", async () => {
  let recebido;
  const espiao = async (_url, init) => {
    recebido = init;
    return new Response("ok");
  };
  await comLimite(espiao, 50)("http://x", { method: "POST", headers: { a: "1" } });
  assert.equal(recebido.method, "POST");
  assert.deepEqual(recebido.headers, { a: "1" });
  assert.ok(recebido.signal instanceof AbortSignal);
});

test("as opções desligam o retry do postgrest", () => {
  assert.equal(OPCOES_RESILIENCIA.db.retry, false);
  assert.equal(typeof OPCOES_RESILIENCIA.global.fetch, "function");
});

test("os dois clientes usam as opções de resiliência", () => {
  for (const arquivo of ["publico.ts", "admin.ts"]) {
    const fonte = readFileSync(new URL(`../src/lib/supabase/${arquivo}`, import.meta.url), "utf8");
    assert.match(fonte, /OPCOES_RESILIENCIA/, `${arquivo} sem OPCOES_RESILIENCIA`);
  }
});
