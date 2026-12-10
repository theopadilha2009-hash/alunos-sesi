import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TEMAS_CAPA, capaDoProjeto, temaDoProjeto } from "../src/lib/capas.ts";

test("a foto do aluno sempre vence a capa ilustrada", () => {
  assert.equal(
    capaDoProjeto({ titulo: "Robô FLL", imagem: "https://x.test/foto.webp" }),
    "https://x.test/foto.webp",
  );
});

test("o tema sai do título e da descrição, sem acento e sem caixa", () => {
  assert.equal(temaDoProjeto({ titulo: "Robô seguidor de linha" }), "robotica");
  assert.equal(temaDoProjeto({ titulo: "Estufa automatizada com ESP32" }), "iot");
  assert.equal(temaDoProjeto({ titulo: "Jogo da cobrinha em C" }), "jogo");
  assert.equal(temaDoProjeto({ titulo: "App de tarefas em Flutter" }), "app");
  assert.equal(temaDoProjeto({ titulo: "Dashboard de frequência" }), "dados");
  assert.equal(temaDoProjeto({ titulo: "Redesign do cardápio da cantina" }), "design");
  assert.equal(temaDoProjeto({ titulo: "Site do grêmio estudantil" }), "web");
  assert.equal(temaDoProjeto({ titulo: "Algo sem pista" }), "geral");
});

test("palavra dentro de outra não conta (\"app\" em \"apple\")", () => {
  assert.equal(temaDoProjeto({ titulo: "Apple pie" }), "geral");
});

test("todo tema tem o arquivo da capa em public/capas", () => {
  for (const tema of TEMAS_CAPA) {
    const arquivo = fileURLToPath(new URL(`../public/capas/${tema}.svg`, import.meta.url));
    assert.ok(existsSync(arquivo), `falta public/capas/${tema}.svg`);
  }
});
