import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../src/sql/028_rls_pendentes_e_visitas.sql", import.meta.url), "utf8")
  .replace(/--[^\n]*/g, "");
const dados = readFileSync(new URL("../src/lib/dados.ts", import.meta.url), "utf8");

/** Corpo de `export async function <nome>` até a próxima função exportada. */
function corpo(nome) {
  const inicio = dados.search(new RegExp(`(export )?async function ${nome}\\(`));
  assert.ok(inicio >= 0, `${nome} sumiu de dados.ts`);
  const fim = dados.slice(inicio + 1).search(/\n(export )?(async function|const) /);
  return dados.slice(inicio, fim < 0 ? undefined : inicio + 1 + fim);
}

test("028: anon só lê aluno aprovado", () => {
  assert.match(sql, /create policy alunos_leitura on public\.alunos\s+for select to anon, authenticated using \(aprovado\)/);
});

test("028: anon perde o insert em visitas_perfil", () => {
  assert.match(sql, /drop policy if exists visitas_insercao on public\.visitas_perfil/);
  assert.match(sql, /revoke insert on public\.visitas_perfil from anon/);
});

test("028: índice na FK usuarios.aluno_id", () => {
  assert.match(sql, /create index if not exists \w+ on public\.usuarios \(aluno_id\)/);
});

test("quem precisa de pendente ou grava visita usa o service_role", () => {
  assert.match(corpo("alunoPorId"), /clienteAdmin\(\)/);
  assert.match(corpo("registrarVisita"), /clienteAdmin\(\)/);
  assert.match(corpo("listarAlunos"), /incluirPendentes \? clienteAdmin\(\) : clientePublico\(\)/);
});

test("vitrine pública continua na anon key (a RLS é a barreira)", () => {
  assert.match(corpo("buscarAlunoPorSlug"), /clientePublico\(\)/);
  assert.doesNotMatch(corpo("buscarAlunoPorSlug"), /clienteAdmin/);
  assert.match(corpo("contarVisitas"), /clientePublico\(\)/);
});

test("alunoPorSlug é memoizado por render (o signal do teto desliga a memoização do Next)", () => {
  assert.match(dados, /export const alunoPorSlug = cache\(buscarAlunoPorSlug\)/);
});
