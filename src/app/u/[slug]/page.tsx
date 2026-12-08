import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Roseta } from "@/components/Roseta";
import {
  IconeCracha,
  IconeDownload,
  IconeEscudo,
  IconeEstrela,
  IconeLinkExterno,
  IconeProjetos,
} from "@/components/Icones";
import { IconeGitHub, IconeInstagram, IconeLinkedIn } from "@/components/RedesBadges";
import { VideoEmbed } from "@/components/VideoEmbed";
import { BadgeDestaque, BadgeFixado } from "@/components/CargosBadges";
import { NumeroAnimado } from "@/components/NumeroAnimado";
import { alunoPorSlug, listarSalas } from "@/lib/dados";
import { LIMITES_STICKERS, MAX_VIDEOS } from "@/lib/limites";

type Props = {
  params: Promise<{ slug: string }>;
};

// Sem indexação: esta página é alcançada pelo cartão NFC, não por busca, e
// expõe contato e redes do aluno. Fica fora do sitemap também.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const aluno = await alunoPorSlug(slug);

  if (!aluno || !aluno.aprovado) {
    return {
      title: "Cartão Estudantil NFC | SESI SC Joinville",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${aluno.nome} · Cartão Digital & Bio | SESI SC Joinville`,
    description: `${aluno.nome} · Portfólio, conexões e projetos no SESI SENAI Joinville.`,
    robots: { index: false, follow: false },
  };
}

export default async function PaginaCartaoNfcBio({ params }: Props) {
  const { slug } = await params;
  const aluno = await alunoPorSlug(slug);

  if (!aluno || !aluno.aprovado) {
    notFound();
  }

  const salas = await listarSalas();
  const sala = salas.find((s) => s.id === aluno.sala_id)?.nome ?? "SESI Joinville";

  // O aluno escolhe onde cada sticker fica: no banner (o hero abaixo) ou preso
  // a um projeto específico. Mostrar os dois no hero movia de lugar o que ele
  // posicionou no Estúdio.
  const stickers = Array.isArray(aluno.stickers) ? aluno.stickers : [];
  // A vitrine de projetos desta página corta em três. O sticker preso ao quarto
  // não tem onde aparecer, e sumir calado seria pior que o desvio antigo: ele cai
  // no banner, que é onde estava antes de o aluno prendê-lo a um projeto.
  const projetosNaTela = new Set((aluno.projetos ?? []).slice(0, 3).map((p) => p.id));
  const stickersDoBanner = stickers.filter(
    (st) => st.alvo !== "projeto" || !projetosNaTela.has(st.projetoId ?? ""),
  );
  const stickersDoProjeto = (projetoId: string) =>
    stickers.filter((st) => st.alvo === "projeto" && st.projetoId === projetoId);

  const votos = aluno.habilidades_votos || {};
  // Já resolvida pela camada de dados — re-derivar aqui com o regex da bio
  // mostraria competência que o aluno tirou do perfil, ou esconderia a que ele
  // declarou e nunca escreveu na bio.
  const habilidades = aluno.habilidades ?? [];
  // O editor do Estúdio já limita em `MAX_VIDEOS`; o slice aqui é defesa contra
  // payload antigo ou maior. O filtro descarta item sem id — a coluna é JSON
  // cru, e um `{ tipo: "youtube" }` sem id viraria um iframe apontando para
  // lugar nenhum. O embed em si (`VideoEmbed`) é client component: entra nesta
  // página de servidor como qualquer outro, sem trazer o `"use client"` para cá.
  const videos = (aluno.videos ?? []).filter((v) => v.id).slice(0, MAX_VIDEOS);

  return (
    <main className="nfc-bio-layout">
      {/* Background ambiente minimalista */}
      <div className="nfc-bio-bg-glow" aria-hidden="true" />

      <div className="nfc-bio-container">
        {/* Topo institucional sutil */}
        <header className="nfc-bio-header">
          <div className="nfc-bio-brand">
            <Roseta tamanho={22} />
            <span>SESI SC · JOINVILLE</span>
          </div>
          <Link href={`/validar/${aluno.slug}`} className="nfc-badge-verificado" title="Documento Estudantil Oficial">
            <IconeEscudo tamanho={13} />
            <span>Matrícula Validada</span>
          </Link>
        </header>

        {/* Hero Card do Estudante com Stickers / GIFs Flutuantes */}
        <section
          className="nfc-hero-card"
          style={
            aluno.banner_url
              ? {
                  backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.35) 0%, rgba(15, 23, 42, 0.72) 100%), url("${aluno.banner_url}")`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          {/* Stickers / GIFs decorativos posicionados estilo Canva */}
          {stickersDoBanner.map((st) => (
            <div
              key={st.id}
              className="nfc-sticker-item"
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                width: `${st.tamanho || LIMITES_STICKERS.tamanhoPadrao}px`,
                // O MESMO transform do Estúdio (`StickerCanvas`): sem o
                // `translate(-50%, -50%)` junto do `rotate`, o `transform` inline
                // sobrescreve o do CSS e o CANTO do sticker (não o centro) caía no
                // ponto escolhido — a posição pública saía diferente da que o
                // aluno viu ao arrastar.
                transform: `translate(-50%, -50%) rotate(${st.rotacao || 0}deg)`,
              }}
              title={st.rotulo || undefined}
            >
              {/* Sem rótulo é decoração pura: `alt` vazio evita um "Sticker" repetido. */}
              <img src={st.url} alt={st.rotulo || ""} className="nfc-sticker-img" />
            </div>
          ))}

          <div className="nfc-avatar-wrapper">
            <Avatar nome={aluno.nome} foto={aluno.foto_url} className="nfc-avatar" />
            <div className="nfc-pulse-ring" />
          </div>

          <h1 className="nfc-nome">{aluno.nome}</h1>
          <p className="nfc-subtitulo">
            <span className="nfc-sala-tag">{sala}</span>
            <span className="nfc-dot">·</span>
            <span className="nfc-escola-tag">SESI SENAI SC</span>
          </p>

          {aluno.bio ? <p className="nfc-bio-texto">{aluno.bio}</p> : null}

          {/* Reconhecimentos rápidos */}
          <div className="nfc-reconhecimentos">
            <span className="nfc-stat-item">
              <IconeEstrela preenchida tamanho={13} />
              <strong><NumeroAnimado valor={aluno.estrelas} /></strong> reconhecimentos
            </span>
            {aluno.fixado ? <BadgeFixado tamanho="pequeno" /> : null}
            {aluno.destaque ? <BadgeDestaque tamanho="pequeno" /> : null}
          </div>
        </section>

        {/* Competências com contadores de apoio (+1) */}
        {habilidades.length > 0 ? (
          <section className="nfc-habilidades-bloco">
            <span className="nfc-bloco-titulo">Competências Chave</span>
            <div className="nfc-skills-lista">
              {habilidades.map((hab) => {
                const qtd = votos[hab] || 0;
                return (
                  <span key={hab} className="nfc-skill-pill">
                    <span>{hab}</span>
                    {qtd > 0 ? <span className="nfc-skill-count">+{qtd}</span> : null}
                  </span>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Links Principais (Estilo Linktree Minimalista & Otimizado para Toque) */}
        <section className="nfc-links-lista">
          {/* Link Oficial do Portfólio / Crachá */}
          <Link href={`/alunos/${aluno.slug}`} className="nfc-link-btn nfc-link-destaque">
            <span className="nfc-link-icone">
              <IconeCracha tamanho={18} />
            </span>
            <div className="nfc-link-corpo">
              <span className="nfc-link-label">Ver crachá digital e portfólio</span>
              <span className="nfc-link-sub">Projetos, mídias e detalhes completos</span>
            </div>
            <IconeLinkExterno tamanho={15} />
          </Link>

          {/* Validação de Matrícula Oficial */}
          <Link href={`/validar/${aluno.slug}`} className="nfc-link-btn nfc-link-oficial">
            <span className="nfc-link-icone">
              <IconeEscudo tamanho={18} />
            </span>
            <div className="nfc-link-corpo">
              <span className="nfc-link-label">Selo Oficial de Matrícula Ativa</span>
              <span className="nfc-link-sub">Validação SESI SENAI Joinville</span>
            </div>
            <IconeLinkExterno tamanho={15} />
          </Link>

          {/* LinkedIn */}
          {aluno.linkedin ? (
            <a
              href={aluno.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="nfc-link-btn"
            >
              <span className="nfc-link-icone nfc-icone-linkedin">
                <IconeLinkedIn tamanho={18} />
              </span>
              <div className="nfc-link-corpo">
                <span className="nfc-link-label">Conectar no LinkedIn</span>
                <span className="nfc-link-sub">Perfil e rede profissional</span>
              </div>
              <IconeLinkExterno tamanho={15} />
            </a>
          ) : null}

          {/* GitHub */}
          {aluno.github ? (
            <a
              href={`https://github.com/${aluno.github.replace(/^@/, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nfc-link-btn"
            >
              <span className="nfc-link-icone nfc-icone-github">
                <IconeGitHub tamanho={18} />
              </span>
              <div className="nfc-link-corpo">
                <span className="nfc-link-label">Ver Códigos no GitHub</span>
                <span className="nfc-link-sub">Repositórios e contribuições</span>
              </div>
              <IconeLinkExterno tamanho={15} />
            </a>
          ) : null}

          {/* Instagram */}
          {aluno.instagram ? (
            <a
              href={`https://instagram.com/${aluno.instagram.replace(/^@/, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nfc-link-btn"
            >
              <span className="nfc-link-icone nfc-icone-instagram">
                <IconeInstagram tamanho={18} />
              </span>
              <div className="nfc-link-corpo">
                <span className="nfc-link-label">Seguir no Instagram</span>
                <span className="nfc-link-sub">@{aluno.instagram.replace(/^@/, "")}</span>
              </div>
              <IconeLinkExterno tamanho={15} />
            </a>
          ) : null}

          {/* Botão para Gerar Currículo A4 */}
          <Link href={`/alunos/${aluno.slug}?curriculo=1`} className="nfc-link-btn">
            <span className="nfc-link-icone">
              <IconeDownload tamanho={18} />
            </span>
            <div className="nfc-link-corpo">
              <span className="nfc-link-label">Minicurrículo de uma página (A4)</span>
              <span className="nfc-link-sub">PDF pronto para estágios e processos seletivos</span>
            </div>
            <IconeLinkExterno tamanho={15} />
          </Link>
        </section>

        {/* Projetos em Destaque (se houver) */}
        {aluno.projetos && aluno.projetos.length > 0 ? (
          <section className="nfc-projetos-preview">
            <span className="nfc-bloco-titulo">Projetos em Destaque</span>
            <div className="nfc-projetos-grid">
              {aluno.projetos.slice(0, 3).map((p, idx) => (
                <div key={idx} className="nfc-projeto-card">
                  {/* O sticker fica preso ao cartão deste projeto, na posição
                      escolhida no Estúdio — não no hero do perfil. */}
                  {stickersDoProjeto(p.id).map((st) => (
                    <div
                      key={st.id}
                      className="nfc-projeto-sticker"
                      style={{
                        left: `${st.x}%`,
                        top: `${st.y}%`,
                        width: `${st.tamanho || LIMITES_STICKERS.tamanhoPadrao}px`,
                        // Mesmo par do Estúdio, pela mesma razão do sticker do
                        // banner logo acima — a `.nfc-projeto-sticker` nem declara
                        // transform próprio, então ele tem que vir inteiro daqui.
                        transform: `translate(-50%, -50%) rotate(${st.rotacao || 0}deg)`,
                      }}
                      title={st.rotulo || undefined}
                    >
                      <img src={st.url} alt={st.rotulo || ""} className="nfc-sticker-img" />
                    </div>
                  ))}

                  <div className="nfc-proj-header">
                    <IconeProjetos tamanho={14} />
                    <strong>{p.titulo}</strong>
                  </div>
                  {p.descricao ? <p className="nfc-proj-desc">{p.descricao}</p> : null}
                  {p.link ? (
                    <a
                      href={p.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nfc-proj-link"
                    >
                      <span>Acessar demonstração</span>
                      <IconeLinkExterno tamanho={12} />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Vídeos. Por último antes do rodapé porque o vídeo é o fecho: quem
            rolou até aqui já viu as competências e os projetos. A seção some
            quando não há vídeo — um bloco vazio marcaria a ausência. */}
        {videos.length > 0 ? (
          <section className="port-videos">
            <span className="nfc-bloco-titulo">Vídeos do Aluno</span>
            <div className="port-videos-grade">
              {videos.map((v) => (
                <VideoEmbed key={`${v.tipo}-${v.id}`} video={v} />
              ))}
            </div>
          </section>
        ) : null}

        {/* Rodapé institucional com link para o sistema geral */}
        <footer className="nfc-bio-footer">
          <Link href="/alunos" className="nfc-footer-logo">
            <Roseta tamanho={18} />
            <span>Alunos SESI SC · Joinville</span>
          </Link>
          <p className="nfc-footer-copy">
            Identidade Estudantil Digital por Aproximação NFC / QR Code · 2026
          </p>
        </footer>
      </div>
    </main>
  );
}
