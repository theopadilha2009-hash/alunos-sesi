import { timingSafeEqual } from "node:crypto";
// A extensão `.ts` é obrigatória aqui: este módulo é carregado cru pelo
// `node --experimental-strip-types` dos testes (tests/seguranca.test.mjs), e o
// resolvedor do Node não completa caminho relativo sem extensão. O resto de
// `src/` fica sem extensão porque só o bundler lê — este arquivo é a exceção.
import {
  DOMINIO_EMAIL_ESCOLA,
  LIMITES_STICKERS,
  MAX_DATA_URL_CAPA,
  MAX_DATA_URL_FOTO,
  MAX_CARACTERES_DESCRICAO_PROJETO,
  MAX_CARACTERES_TITULO_PROJETO,
  MAX_CARACTERES_URL,
  MAX_DATA_URL_IMAGEM,
  MAX_EMAIL_LOCAL,
  MAX_HABILIDADES,
  MAX_MIDIAS,
  MAX_PROJETOS,
  MAX_VIDEOS,
  type Descarte,
  type MotivoDescarte,
} from "./limites.ts";
import { CORES_SALA } from "./cores.ts";
import { normalizarNomeHabilidade } from "./habilidades.ts";
import type { RepoGithub } from "./github.ts";
import { normalizarVideo } from "./video.ts";
import type { MidiaAluno, ProjetoAluno, StickerPerfil, VideoAluno } from "./tipos.ts";

// Os tetos agora moram em limites.ts, que não importa `node:crypto` e por isso
// pode ser lido pelo client component que barra o arquivo grande antes de subir.
// Segue reexportado daqui porque é API pública deste módulo.
export { LIMITES_STICKERS };

/**
 * Utilitários de Segurança e Sanitização.
 *
 * Previne XSS, Timing Attacks, Bloat de Dados e Brute-Force.
 */

// ── 1. Comparação em Tempo Constante ──────────────────────────────────────────

export function compararTempoConstante(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// ── 2. URLs Seguras ─────────────────────────────────────────────────────────

const PROTOCOLOS_PERMITIDOS = /^https?:\/\//i;
const REGEX_DATA_IMAGE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Valida se uma URL é segura para navegação (links externos de projetos, github, etc.).
 * Rejeita veementemente javascript:, vbscript:, data: ou strings maliciosas.
 */
export function urlSegura(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const limpa = url.trim();
  if (!limpa || limpa.length > MAX_CARACTERES_URL) return null;

  // Rejeita tentativas de injeção de script
  if (/^(javascript|vbscript|data|file):/i.test(limpa)) {
    return null;
  }

  if (PROTOCOLOS_PERMITIDOS.test(limpa)) {
    return limpa;
  }

  return null;
}

/**
 * Valida URLs de imagem e capas. Permite HTTP/HTTPS e data URLs de imagens
 * leves (até 1.5MB de base64). Rejeita scripts ou data:text/html.
 *
 * `maxDataUrl` deixa quem chama apertar o teto do data URL — sticker tem
 * limite bem menor que mídia de perfil.
 */
export function urlImagemSegura(url: unknown, maxDataUrl = MAX_DATA_URL_IMAGEM): string | null {
  if (typeof url !== "string") return null;
  const limpa = url.trim();
  if (!limpa) return null;

  if (PROTOCOLOS_PERMITIDOS.test(limpa)) {
    return limpa.length <= MAX_CARACTERES_URL ? limpa : null;
  }

  // Permite data URL somente de imagens válidas com tamanho sob controle
  if (limpa.startsWith("data:image/") && limpa.length <= maxDataUrl) {
    if (REGEX_DATA_IMAGE.test(limpa)) {
      return limpa;
    }
  }

  return null;
}

/**
 * Por que `urlImagemSegura` recusou. Data URL de imagem que passou do teto é
 * "grande-demais" — o caso que o aluno resolve trocando o arquivo; o resto é
 * endereço inválido.
 */
function motivoDaImagem(bruta: unknown, teto: number): Descarte["motivo"] {
  const s = typeof bruta === "string" ? bruta.trim() : "";
  return s.startsWith("data:image/") && s.length > teto ? "grande-demais" : "url-invalida";
}

// ── 3. Sanitização de Textos ────────────────────────────────────────────────

/**
 * Limpa strings de entrada, remove caracteres de controle e tags potencialmente perigosas,
 * e limita ao comprimento máximo permitido.
 */
export function sanitizarTexto(texto: unknown, maxLen = 280): string {
  if (typeof texto !== "string") return "";
  let s = texto
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "") // remove caracteres de controle
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") // remove tags script
    .replace(/<[^>]+>/g, "") // remove tags HTML simples
    .trim();

  if (s.length > maxLen) {
    s = s.slice(0, maxLen).trim();
  }

  return s;
}

// ── 3b. E-mail institucional ────────────────────────────────────────────────

const SUFIXO_EMAIL = `@${DOMINIO_EMAIL_ESCOLA}`;

/**
 * Parte antes do `@`: começa e termina em letra ou dígito, e no meio aceita
 * ponto, hífen e underscore — os separadores que nome de aluno de verdade usa.
 */
const REGEX_LOCAL_EMAIL = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/;

/**
 * O e-mail da escola, ou `null` se não for um.
 *
 * `null` aqui significa "não é e-mail da escola" — e o formulário usa isso tanto
 * para recusar lixo quanto para reconhecer o campo vazio, que é remoção
 * deliberada do próprio e-mail, não erro.
 *
 * A checagem é `endsWith` do sufixo COMPLETO, com o `@` dentro, e depois a parte
 * local tem que passar no regex — que rejeita `@`. É o par que fecha
 * `aluno@estudante.sesisenai.org.br.evil.com` (não termina com o sufixo) e
 * `aluno@outro.com@estudante.sesisenai.org.br` (termina, mas a parte local tem
 * um `@`). Só checar o final da string deixaria o segundo passar.
 */
export function sanitizarEmail(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;

  const limpo = bruto.trim().toLowerCase();
  if (!limpo.endsWith(SUFIXO_EMAIL)) return null;

  const local = limpo.slice(0, -SUFIXO_EMAIL.length);
  if (local.length === 0 || local.length > MAX_EMAIL_LOCAL) return null;
  if (!REGEX_LOCAL_EMAIL.test(local)) return null;

  return limpo;
}

// ── 4. Rate Limiter em Memória ──────────────────────────────────────────────

type RegistroTentativas = {
  contagem: number;
  primeiraTentativa: number;
  bloqueadoAte?: number;
};

const mapaTentativas = new Map<string, RegistroTentativas>();

// Limpeza periódica de memória a cada 10 minutos
if (typeof setInterval !== "undefined") {
  const limpezaInterval = setInterval(() => {
    const agora = Date.now();
    for (const [chave, reg] of mapaTentativas.entries()) {
      if (reg.bloqueadoAte && reg.bloqueadoAte < agora) {
        mapaTentativas.delete(chave);
      } else if (agora - reg.primeiraTentativa > 15 * 60 * 1000) {
        mapaTentativas.delete(chave);
      }
    }
  }, 10 * 60 * 1000);
  if (limpezaInterval.unref) limpezaInterval.unref();
}

/**
 * Proteção contra força-bruta e abuso de requisições.
 * Devolve { permitido: true } ou { permitido: false, tempoRestanteMs: number }.
 */
export function verificarRateLimit(
  chave: string,
  maxTentativas: number,
  janelaMs: number,
  tempoBloqueioMs: number = janelaMs,
): { permitido: boolean; tempoRestanteMs?: number } {
  const agora = Date.now();
  const reg = mapaTentativas.get(chave);

  if (!reg) {
    mapaTentativas.set(chave, {
      contagem: 1,
      primeiraTentativa: agora,
    });
    return { permitido: true };
  }

  // Verifica se está no período de bloqueio
  if (reg.bloqueadoAte && reg.bloqueadoAte > agora) {
    return {
      permitido: false,
      tempoRestanteMs: reg.bloqueadoAte - agora,
    };
  }

  // Se a janela expirou, reinicia a contagem
  if (agora - reg.primeiraTentativa > janelaMs) {
    reg.contagem = 1;
    reg.primeiraTentativa = agora;
    delete reg.bloqueadoAte;
    return { permitido: true };
  }

  // Incrementa tentativas dentro da janela
  reg.contagem++;
  if (reg.contagem > maxTentativas) {
    reg.bloqueadoAte = agora + tempoBloqueioMs;
    return {
      permitido: false,
      tempoRestanteMs: tempoBloqueioMs,
    };
  }

  return { permitido: true };
}

export function resetarRateLimit(chave: string): void {
  mapaTentativas.delete(chave);
}

// ── 5. Validação de Estruturas JSON (Projetos & Mídias) ──────────────────────

/**
 * Só link do próprio GitHub entra, na forma `github.com/<user>/<repo>`.
 *
 * `urlSegura` valida o ESQUEMA, não o destino — ela aceita qualquer host
 * http(s) de propósito, porque serve a links que o aluno digita. Aqui o dado
 * vem de fora, então o host faz parte da regra: `github.com.evil.com` é do
 * atacante, e `http://` num perfil público é downgrade gratuito.
 */
const RE_URL_GITHUB = /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

/**
 * Converte a resposta de `/users/:u/repos` do GitHub em `RepoGithub[]`.
 *
 * Nunca lança e nunca confia: item estranho é descartado em silêncio e a lista
 * pode voltar vazia. Quem chama decide o que dizer ao aluno.
 *
 * `name`, `description` e `language` são texto livre que qualquer pessoa escreve
 * no próprio repositório — daí passarem por `sanitizarTexto` como qualquer outro
 * texto que vem de fora.
 */
export function sanitizarReposGithub(bruto: unknown): RepoGithub[] {
  if (!Array.isArray(bruto)) return [];

  const repos: RepoGithub[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;

    // Fork não é criação do aluno — quem fez foi outra pessoa. Sem esta linha,
    // importar o perfil de quem forka muito enche o portfólio de repositório
    // alheio, que é justamente o que menos representa o trabalho dele.
    if (r.fork === true) continue;

    const nome = sanitizarTexto(r.name, 100);
    if (!nome) continue;

    // O `id` é a identidade do item na tela: é a `key` do React e o que o
    // checkbox marca e desmarca. Inventar um valor para quem não tem faria dois
    // repositórios dividirem a mesma identidade — marcar um mexeria no outro.
    // Resposta da API sempre traz `id`, então item sem ele é dado estranho.
    if (typeof r.id !== "number") continue;

    const url = urlSegura(r.html_url);
    if (!url || !RE_URL_GITHUB.test(url)) continue;

    // `sanitizarTexto` devolve "" e nunca null: sem esta conversão, repositório
    // sem linguagem sairia com `linguagem: ""`, contra o tipo declarado — e
    // quem for ler o campo amanhã checando `!== null` acha que tem valor.
    const linguagem = sanitizarTexto(r.language, 30);

    repos.push({
      id: r.id,
      nome,
      descricao: sanitizarTexto(r.description, 200),
      url,
      linguagem: linguagem || null,
      estrelas: typeof r.stargazers_count === "number" ? r.stargazers_count : 0,
      atualizadoEm: typeof r.pushed_at === "string" ? r.pushed_at : "",
    });
  }
  return repos;
}

/**
 * `descartes` é opcional e recebe o que foi rejeitado, para quem chama poder
 * avisar o aluno em vez de sumir com o item calado. Item que não é objeto
 * segue silencioso de propósito: formulário legítimo não manda isso, só POST
 * montado à mão — e não há o que dizer a quem fez isso.
 */
export function sanitizarProjetos(bruto: unknown[], descartes?: Descarte[]): ProjetoAluno[] {
  if (!Array.isArray(bruto)) return [];

  const lista = bruto.slice(0, MAX_PROJETOS);

  // O id vem do cliente e é o que amarra o sticker de projeto ao projeto
  // (`sanitizarStickers` casa por `projetoId`): repetido, o mesmo sticker
  // aparece em dois projetos. O primeiro fica, o repetido sai avisado.
  //
  // Os ids do cliente são reservados ANTES de gerar qualquer um, porque o
  // gerado não pode roubar um nome que um projeto adiante vai usar. Numa
  // passada só, `[{sem id}, {id: "proj-1"}]` dava `proj-1` ao primeiro e
  // descartava o segundo como duplicado — o projeto legítimo caía por causa de
  // um nome que nós é que escolhemos.
  //
  // Por índice, não por referência: a mesma lista pode trazer o mesmo objeto
  // duas vezes, e aí o `Set` de referências marcaria os dois como repetidos.
  const reservados = new Set<string>();
  const repetidos = new Set<number>();
  for (let i = 0; i < lista.length; i++) {
    const item = lista[i];
    if (!item || typeof item !== "object") continue;
    const brutoId = (item as Record<string, unknown>).id;
    if (typeof brutoId !== "string" || !brutoId) continue;

    const id = brutoId.slice(0, 50);
    if (reservados.has(id)) repetidos.add(i);
    else reservados.add(id);
  }

  const sanitizados: ProjetoAluno[] = [];
  const idsUsados = new Set(reservados);

  for (let i = 0; i < lista.length; i++) {
    const item = lista[i];
    if (!item || typeof item !== "object") continue;
    const p = item as Record<string, unknown>;

    const titulo = sanitizarTexto(p.titulo, MAX_CARACTERES_TITULO_PROJETO);
    if (!titulo) {
      descartes?.push({ motivo: "sem-titulo", campo: "projetos" });
      continue;
    }

    const descricao = sanitizarTexto(p.descricao, MAX_CARACTERES_DESCRICAO_PROJETO);
    const link = urlSegura(p.link);
    const imagem = urlImagemSegura(p.imagem);

    // Nem o link nem a capa derrubam o projeto: ele entra sem um, sem outro, ou
    // sem os dois. Nos dois casos o aluno precisa saber — antes sumiam calados.
    if (p.link && !link) {
      descartes?.push({ motivo: "link-invalido", campo: "projetos" });
    }
    if (p.imagem && !imagem) {
      descartes?.push({ motivo: motivoDaImagem(p.imagem, MAX_DATA_URL_IMAGEM), campo: "projetos" });
    }

    if (repetidos.has(i)) {
      descartes?.push({ motivo: "duplicado", campo: "projetos" });
      continue;
    }

    // Se veio do cliente, entra com o próprio id; se não, recebe o primeiro
    // `proj-<n>` livre — que nunca é um nome de cliente, porque todos eles já
    // entraram em `idsUsados` na passada de reserva.
    let id = typeof p.id === "string" && p.id ? p.id.slice(0, 50) : null;
    if (!id) {
      let n = sanitizados.length + 1;
      while (idsUsados.has(`proj-${n}`)) n++;
      id = `proj-${n}`;
    }
    idsUsados.add(id);

    sanitizados.push({
      id,
      titulo,
      descricao,
      link: link ?? undefined,
      imagem: imagem ?? undefined,
    });
  }

  // O `slice` acima corta o excedente sem avisar; aqui ele vira descarte.
  for (let i = MAX_PROJETOS; i < bruto.length; i++) {
    descartes?.push({ motivo: "acima-do-limite", campo: "projetos" });
  }

  return sanitizados;
}

export function sanitizarMidias(bruto: unknown[], descartes?: Descarte[]): MidiaAluno[] {
  if (!Array.isArray(bruto)) return [];

  const sanitizadas: MidiaAluno[] = [];

  for (const item of bruto.slice(0, MAX_MIDIAS)) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;

    const url = urlImagemSegura(m.url);
    if (!url) {
      descartes?.push({ motivo: motivoDaImagem(m.url, MAX_DATA_URL_IMAGEM), campo: "midias" });
      continue;
    }

    const tipo = m.tipo === "gif" ? "gif" : "imagem";
    const legenda = m.legenda ? sanitizarTexto(m.legenda, 100) : undefined;

    sanitizadas.push({
      url,
      tipo,
      legenda,
    });
  }

  for (let i = MAX_MIDIAS; i < bruto.length; i++) {
    descartes?.push({ motivo: "acima-do-limite", campo: "midias" });
  }

  return sanitizadas;
}

/**
 * Vídeos do perfil.
 *
 * O que entra é `{ id, tipo }` normalizado, nunca a URL colada. `normalizarVideo`
 * é allowlist fechada de host — o oposto deliberado de `urlImagemSegura`, que
 * aceita qualquer `https:`. A diferença é o que o valor vira na página: imagem
 * é `<img>`, vídeo é `<iframe>`, e um iframe de origem arbitrária dentro do
 * nosso documento é justamente o que o `frame-src` existe para impedir.
 */
export function sanitizarVideos(bruto: unknown[], descartes?: Descarte[]): VideoAluno[] {
  if (!Array.isArray(bruto)) return [];

  const sanitizados: VideoAluno[] = [];

  for (const item of bruto.slice(0, MAX_VIDEOS)) {
    if (!item || typeof item !== "object") continue;
    const v = item as Record<string, unknown>;

    // Aceita as duas formas: o que o editor manda é a URL crua que o aluno
    // colou; o que já está no banco é `{ id, tipo }`. Sem o segundo ramo, um
    // salvamento sem tocar nos vídeos apagaria todos eles.
    const video = normalizarVideo(v.url) ?? normalizarVideo(urlDoGravado(v));

    if (!video) {
      descartes?.push({ motivo: "url-invalida", campo: "videos" });
      continue;
    }

    const titulo = v.titulo ? sanitizarTexto(v.titulo, 80) : undefined;
    sanitizados.push({ ...video, ...(titulo ? { titulo } : {}) });
  }

  for (let i = MAX_VIDEOS; i < bruto.length; i++) {
    descartes?.push({ motivo: "acima-do-limite", campo: "videos" });
  }

  return sanitizados;
}

/**
 * Reconstrói a URL a partir do que já está gravado, para o `normalizarVideo`.
 *
 * O vídeo no banco é `{ id, tipo }`; o normalizador só lê URL. Em vez de um
 * segundo caminho de validação (que poderia divergir do primeiro), remonta-se
 * a URL canônica e passa-se pelo MESMO validador. Se o id gravado não passar
 * no regex dele, o vídeo cai — que é o certo para um registro corrompido.
 */
function urlDoGravado(v: Record<string, unknown>): unknown {
  if (typeof v.id !== "string") return null;
  if (v.tipo === "youtube") return `https://youtu.be/${v.id}`;
  if (v.tipo === "vimeo") return `https://vimeo.com/${v.id}`;
  return null;
}

// ── 6. Stickers do perfil (Estúdio) ─────────────────────────────────────────
// LIMITES_STICKERS vem de ./limites (reexportado no topo deste arquivo).

function numeroLimitado(valor: unknown, min: number, max: number, padrao: number): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return padrao;
  return Math.round(Math.min(max, Math.max(min, valor)) * 100) / 100;
}

/** Normaliza para -180..180. `720` vira `0`, `200` vira `-160`. */
function rotacaoNormalizada(valor: unknown): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return 0;
  const resto = valor % 360;
  const normalizado = resto > 180 ? resto - 360 : resto < -180 ? resto + 360 : resto;
  return Math.round(normalizado * 100) / 100;
}

/**
 * Sanitiza os stickers do Estúdio. Sem isto o aluno gravava JSON arbitrário no
 * JSONB — inclusive URL fora do allowlist de imagem, coordenada absurda e
 * centenas de entradas.
 *
 * Sticker de projeto que aponta para projeto inexistente é **descartado**, não
 * realocado para o banner: mudar de lugar o que o aluno posicionou é pior que
 * sumir.
 */
export function sanitizarStickers(
  bruto: unknown[],
  projetoIdsPermitidos: readonly string[] = [],
  descartes?: Descarte[],
): StickerPerfil[] {
  if (!Array.isArray(bruto)) return [];

  const sanitizados: StickerPerfil[] = [];
  const idsUsados = new Set<string>();
  let bytesAcumulados = 0;

  // Os dois `break` abaixo largam o item atual E tudo que vem depois; sem isto
  // o corte no teto sumia calado, igual ao descarte item a item.
  const registrarCorte = (aPartirDe: number, motivo: MotivoDescarte) => {
    if (!descartes) return;
    for (let j = aPartirDe; j < bruto.length; j++) {
      descartes.push({ motivo, campo: "stickers" });
    }
  };

  for (let i = 0; i < bruto.length; i++) {
    if (sanitizados.length >= LIMITES_STICKERS.max) {
      registrarCorte(i, "acima-do-limite");
      break;
    }
    const item = bruto[i];
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;

    const url = urlImagemSegura(s.url, LIMITES_STICKERS.maxDataUrlBytes);
    if (!url) {
      descartes?.push({
        motivo: motivoDaImagem(s.url, LIMITES_STICKERS.maxDataUrlBytes),
        campo: "stickers",
      });
      continue;
    }

    const alvo: StickerPerfil["alvo"] = s.alvo === "projeto" ? "projeto" : "banner";
    let projetoId: string | undefined;
    if (alvo === "projeto") {
      const candidato = typeof s.projetoId === "string" ? s.projetoId : "";
      if (!candidato || !projetoIdsPermitidos.includes(candidato)) {
        descartes?.push({ motivo: "projeto-inexistente", campo: "stickers" });
        continue;
      }
      projetoId = candidato;
    }

    // A contagem de bytes vem DEPOIS do descarte acima de propósito: cobrar
    // orçamento por item que não entra na lista faria um data URL de projeto
    // inválido derrubar os stickers de banner válidos que vêm depois.
    if (url.startsWith("data:")) {
      bytesAcumulados += url.length;
      if (bytesAcumulados > LIMITES_STICKERS.maxTotalBytes) {
        // Só este estourou o orçamento. Os seguintes nem chegaram a ser
        // medidos, então acusá-los de "grande demais" seria falso — eles caem
        // por limite, não por tamanho.
        descartes?.push({ motivo: "grande-demais", campo: "stickers" });
        registrarCorte(i + 1, "acima-do-limite");
        break;
      }
    }

    // O id vem do cliente e vira `key` do React: repetido, duplica a chave.
    const id = typeof s.id === "string" && s.id ? s.id.slice(0, 50) : `st-${sanitizados.length + 1}`;
    if (idsUsados.has(id)) {
      descartes?.push({ motivo: "duplicado", campo: "stickers" });
      continue;
    }
    idsUsados.add(id);

    sanitizados.push({
      id,
      url,
      tipo: s.tipo === "gif" ? "gif" : "sticker",
      rotulo: (s.rotulo ? sanitizarTexto(s.rotulo, LIMITES_STICKERS.maxRotulo) : "") || undefined,
      x: numeroLimitado(s.x, 0, 100, 50),
      y: numeroLimitado(s.y, 0, 100, 50),
      tamanho: numeroLimitado(
        s.tamanho,
        LIMITES_STICKERS.tamanhoMin,
        LIMITES_STICKERS.tamanhoMax,
        LIMITES_STICKERS.tamanhoPadrao,
      ),
      rotacao: rotacaoNormalizada(s.rotacao),
      alvo,
      projetoId,
    });
  }

  return sanitizados;
}

// ── 7. Competências declaradas e foto do perfil ─────────────────────────────

/**
 * As competências que o aluno escolheu, na ordem em que escolheu.
 *
 * Aceita as dez da lista e também o nome que o aluno escreveu à mão, desde que
 * passe em `normalizarNomeHabilidade` (teto de tamanho e allowlist de
 * caracteres). O que continua fechado é o **endosso**: só as dez conhecidas
 * recebem +1, porque a PK de `public.endossos` é o nome exato da competência e
 * abrir o texto livre ali criaria lixo no banco (`apoiarHabilidadeAction`
 * segue checando por `habilidadePermitida`).
 *
 * A normalização também traz a forma canônica da lista — "python" digitado
 * vira "Python" —, o que mantém um chip só por competência e o endosso
 * alcançando o que o aluno escreveu.
 *
 * Deduplica porque para quem lê a lista é um conjunto. Não devolve descarte: o
 * excedente só chegaria por POST montado à mão (o editor trava no teto), e a
 * partir de seis chips o aviso vira ruído — mesmo critério do item que não é
 * objeto em `sanitizarStickers`.
 */
export function sanitizarHabilidades(bruto: unknown[]): string[] {
  if (!Array.isArray(bruto)) return [];

  const escolhidas: string[] = [];
  // Deduplica por caixa: "Python" e "python" são a mesma competência para quem
  // lê o perfil, mesmo sendo chaves diferentes para o Postgres.
  const vistas = new Set<string>();

  for (const item of bruto) {
    const nome = normalizarNomeHabilidade(item);
    if (!nome) continue;

    const chave = nome.toLowerCase();
    if (vistas.has(chave)) continue;
    if (escolhidas.length >= MAX_HABILIDADES) break;
    vistas.add(chave);
    escolhidas.push(nome);
  }

  return escolhidas;
}

/**
 * A foto de perfil — ou `null`, que significa "sem foto".
 *
 * `null` não distingue "não mandou o campo" de "mandou vazio" de propósito: o
 * editor tem um input só, e esvaziá-lo é a única forma de tirar a foto. Quem
 * decide se a coluna sequer é tocada é o formulário, não esta função.
 *
 * Vazio não gera descarte: apagar a foto é uma escolha, não uma perda — avisar
 * seria ruído. Foto que passou do teto, sim: aí o aluno perdeu algo sem querer.
 */
function sanitizarImagemUnica(
  bruto: unknown,
  campo: "foto" | "capa",
  teto: number,
  descartes?: Descarte[],
): string | null {
  const url = urlImagemSegura(bruto, teto);
  if (url) return url;

  if (typeof bruto === "string" && bruto.trim()) {
    descartes?.push({ motivo: motivoDaImagem(bruto, teto), campo });
  }
  return null;
}

export function sanitizarFoto(bruto: unknown, descartes?: Descarte[]): string | null {
  return sanitizarImagemUnica(bruto, "foto", MAX_DATA_URL_FOTO, descartes);
}

/** A capa do perfil. Mesmo contrato da foto, teto e campo próprios. */
export function sanitizarCapa(bruto: unknown, descartes?: Descarte[]): string | null {
  return sanitizarImagemUnica(bruto, "capa", MAX_DATA_URL_CAPA, descartes);
}

/**
 * A cor de destaque — uma da paleta, ou `null` para "usa a cor da sala".
 *
 * Allowlist sobre `CORES_SALA`, não regex de hex: cor livre deixaria o aluno
 * pintar o próprio nome de amarelo claro sobre fundo claro e sumir da tela. A
 * paleta é a mesma que a escola já usa nas turmas, então a escolha nunca sai da
 * identidade visual — e o CHECK `alunos_cor_perfil_paleta` no banco repete a lista.
 *
 * Normaliza a caixa e devolve SEMPRE a forma canônica da paleta: aceitar
 * `#3fc2bc` e gravar assim quebraria o `IN` do CHECK, que é case-sensitive.
 */
export function sanitizarCor(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const s = bruto.trim().toUpperCase();
  if (!s) return null;
  return CORES_SALA.find((c) => c === s) ?? null;
}
