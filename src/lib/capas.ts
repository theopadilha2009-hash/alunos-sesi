/**
 * A capa de um projeto que não tem foto própria.
 *
 * Antes, projeto sem `imagem` mostrava uma pasta cinza com "Projeto SESI", e
 * todos os cards ficavam iguais. Agora o tema sai do título e da descrição e
 * aponta para uma ilustração em `public/capas/`. A foto do aluno sempre vence.
 */

export const TEMAS_CAPA = [
  "robotica",
  "iot",
  "jogo",
  "app",
  "dados",
  "design",
  "web",
  "geral",
] as const;

export type TemaCapa = (typeof TEMAS_CAPA)[number];

// A ordem importa: "app de reservas do laboratório" é app, não web; "estufa
// com ESP32" é IoT antes de ser "site". O primeiro tema que casa leva.
const PALAVRAS: [TemaCapa, string[]][] = [
  ["robotica", ["robo", "fll", "ftc", "braco", "seguidor", "chassi", "spike", "combate"]],
  ["iot", ["esp32", "arduino", "iot", "sensor", "rfid", "raspberry", "estufa", "tomada", "termometro", "semaforo", "medidor", "iluminacao", "estacao", "automacao"]],
  ["jogo", ["jogo", "game", "quiz", "cobrinha", "snake", "adivinhacao"]],
  ["app", ["app", "flutter", "mobile", "android", "carona", "reserva", "chatbot"]],
  ["dados", ["dashboard", "relatorio", "dados", "frequencia", "notas", "classificador", "python", "calculadora", "conversor", "api"]],
  ["design", ["design", "redesign", "ui", "ux", "componentes", "figma", "cardapio"]],
  ["web", ["site", "web", "portal", "pagina", "portfolio", "html", "biblioteca", "plataforma"]],
];

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function temaDoProjeto(projeto: { titulo?: string; descricao?: string }): TemaCapa {
  const texto = normalizar(`${projeto.titulo ?? ""} ${projeto.descricao ?? ""}`);
  const palavras = new Set(texto.split(/[^a-z0-9]+/).filter(Boolean));
  for (const [tema, chaves] of PALAVRAS) {
    if (chaves.some((c) => palavras.has(c))) return tema;
  }
  return "geral";
}

export function capaDoProjeto(projeto: {
  titulo?: string;
  descricao?: string;
  imagem?: string;
}): string {
  return projeto.imagem || `/capas/${temaDoProjeto(projeto)}.svg`;
}
