---
name: infra-deploy
description: Onde o app está publicado e onde vivem as chaves — Supabase, Vercel e o link do ADM
metadata:
  type: reference
---

Verificado em 2026-09-17, depois do primeiro deploy de produção:

- **Produção**: https://alunos-sesi.vercel.app (projeto `alunos-sesi`, escopo
  pessoal `theopadilha2009-5085`; o `orgId` é `team_NZSAr4PoQtmbTxc2MxkMpKUu`).
- **A função roda em `gru1`** (São Paulo), fixado em `vercel.json`. Verificado
  em 2026-09-25: sem esse arquivo o projeto fica no `iad1` e cada query
  atravessa o Atlântico até o Supabase em `sa-east-1`. Corrigir levou o TTFB de
  `/alunos` de 0,536s para 0,167s (−69%, n=3×30). O `x-vercel-id` diz onde a
  função está: `gru1::iad1` é longe do banco, `gru1::gru1` é perto.
- **O projeto está ligado ao GitHub**: todo merge na `main` publica sozinho em
  produção (~30s) e toda branch ganha preview. O alias
  `alunos-sesi-git-main-…` é o deploy automático; `alunos-sesi.vercel.app` pode
  apontar para um deploy manual, já que o CLI também cria alias de produção.
  Descoberto em 2026-09-17 — antes disso eu tinha dito ao Théo que não havia
  integração, e estava errado.
- **Repo**: https://github.com/theopadilha2009-hash/alunos-sesi (público).
- **Supabase**: projeto `ggubodccagdpjbapgfbm` desde 2026-12-08, org `sesi`
  **da conta SESI do Théo** (o e-mail institucional de estudante), região
  `sa-east-1` — histórico das trocas no fim desta nota. O schema é a sequência numerada de `src/sql/001…N`, e **cada
  mudança de schema é um arquivo novo** nessa pasta — nunca editar um já aplicado,
  porque o CI reproduz o banco do zero por ela (`scripts/checar-migrations.sh`) e
  o resultado tem que ser o mesmo nos dois caminhos. Aplicar em produção é
  `scripts/db-query.sh`: `--check` (lint offline), `--dry-run` (roda dentro de uma
  transação e faz ROLLBACK), `--psql` (aplica de verdade). O script lê
  `SUPABASE_DB_URL` do `.env.local` e passa a senha por variável de ambiente,
  nunca por argv. Aplicado em 30/09/2026: **017, 018 e 019 estão em produção**.
  A ordem é migration **antes** do deploy — o código novo pode depender da coluna
  nova e a vitrine inteira cai (ver [[pendencias-de-decisao]]).
- **O link do ADM** é `<produção>/adm/<ADM_CHAVE>`. O valor da `ADM_CHAVE` está no
  `.env.local` e nas env vars da Vercel; a rota não é linkada e não é indexada.
- **As chaves do app** (Supabase URL, anon, service_role e `ADM_CHAVE`) estão
  cadastradas como *Sensitive* em Production na Vercel. `SUPABASE_DB_URL` e
  `VERCEL_TOKEN` **não** sobem: são só da máquina, usados pelos scripts.
- **O store de mídia** é `alunos-sesi-midia` (`store_6IwQQvygqSqI5bLH`), região
  `gru1`, acesso **público**, criado em 2026-09-27. O host de um arquivo é
  `<storeId>.public.blob.vercel-storage.com` — o id do store é o subdomínio, e a
  CSP casa host exato (ver `midia.md`). A env **`BLOB_READ_WRITE_TOKEN`** está em
  Production, Preview e Development; **o OIDC do projeto não a substitui**:
  `handleUpload` exige o token, e sem ele a rota `/api/upload` não assina nada.
  No CI o valor é um literal de mentira (`vercel_blob_rw_de-mentira`), só para o
  build não quebrar na validação do módulo. O projeto está no plano **Hobby**:
  dentro dos limites o Blob é grátis e **não cobra excedente** — ao estourar, ele
  para de funcionar até o próximo ciclo. Cadastrar env nova continua sendo passo
  manual no dashboard, pelo mesmo motivo do `SESSAO_SEGREDO`.

  Verificado em 2026-09-24: o app passou a exigir **`SESSAO_SEGREDO`** (mestre do
  HMAC das sessões, com HKDF por propósito; a `ADM_CHAVE` só abre `/adm/<chave>`).
  Sem ela a vitrine sobe, mas `segredo()` lança e **login e link do ADM quebram**.
  O `scripts/vercel-env.sh` do repo só faz `pull`/`list`/`deploy` — não tem `add`,
  e `vercel login` está no deny do kit, então cadastrar env nova é passo manual no
  dashboard. Rotacionar o valor mata todos os `sesi.*`: os visitantes ganham id
  novo e podem estrelar de novo os mesmos alunos.

**Why:** o endereço de produção não é adivinhável a partir do código, e o
`alunos-sesi-theopadilha2009-5085s-projects.vercel.app` (o domínio do time) está
atrás de Deployment Protection — abre uma tela de login da Vercel e devolve 200
para qualquer rota, o que engana quem testa por ali achando que é o app.

**How to apply:** para smoke test em produção use sempre
`https://alunos-sesi.vercel.app`, nunca a URL do time. `npm run typecheck` roda
`next typegen` antes do `tsc` de propósito — sem isso o CI quebra num clone limpo,
porque `PageProps` e `RouteContext` só existem depois que o Next gera os tipos de
rota. Ver [[segundo-app-nao-definido]] e [[rotacionar-tokens-do-transcript]].

## 2026-11-04 — o projeto Supabase foi substituído

O `adzauecsqoxgnvidrcfm` **deixou de existir**: o subdomínio não resolvia nem no DNS
público (NXDOMAIN) e o pooler respondia `tenant/user … not found`. Não era rede nem
credencial.

- **Projeto novo:** `cqohdhkvosopzmqzmvkw`, org **`sesi`** (`ydsdkwkuiocmeicqbfgd`),
  região `sa-east-1`, plano free. Criado pela Management API com o token pessoal do Théo.
- **Host do pooler é `aws-1-sa-east-1.pooler.supabase.com`**, não `aws-0`: copiar o
  `aws-0` do projeto antigo dá o mesmo `tenant not found` e parece falha de senha.
- **Restore:** as 25 migrations de `src/sql` aplicadas em ordem pelo endpoint
  `POST /v1/projects/<ref>/database/query` (ele aceita SQL multi-statement; o
  `db-query.sh --psql` também serve, mas precisa do `.env.local` já correto).
- **Senha do `theo1234` (super_adm) não vem do repo** — a migration grava
  `!bloqueado` de propósito. Ela foi definida em 04/11 por
  `NOVA_SENHA=… npm run senha -- --usuario theo1234` (stdin/`NOVA_SENHA`, nunca argv);
  o script recusa stdin que não é terminal.
- **Env da Vercel atualizada** em Production: `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. O PATCH em lote dá 404;
  a API é por variável (`/env/<id>`).
- **Os dados reais se perderam:** voltaram só o schema e o seed de demonstração
  (002 e 025). A vitrine mostrou 37 perfis, muitos `demo-*`.

## 2026-12-08 — terceiro projeto, agora na conta SESI do Théo

O `cqohdhkvosopzmqzmvkw` sumiu do mesmo jeito (NXDOMAIN + `tenant not found`). O
token que o Théo passou em 08/12 é da **conta SESI dele** e só enxerga a org
`sesi` `sujfhgdtjgdqghgkaysb`, que é **outra org** com o mesmo nome da
`ydsdkwkuiocmeicqbfgd` de 04/11. Nem o `cqohdhkvosopzmqzmvkw` nem a org
`Templates` aparecem nela, então não dá para dizer daqui se estão pausados em outra
conta ou apagados.

- **Projeto atual:** `ggubodccagdpjbapgfbm`, org `sesi` (`sujfhgdtjgdqghgkaysb`),
  `sa-east-1`, Free, Postgres 17. Criado pela Management API.
- O Théo tinha criado `angnirhiznxepvrrvwnx` em **`us-east-1`** minutos antes. Ficou
  **pausado e vazio**: o Free permite 2 projetos ativos por dono, e região não muda
  depois de criado (`us-east-1` somaria ~120 ms em cada ida e volta a partir do `gru1`).
- **Pooler deste projeto é `aws-0-sa-east-1`** (testado: `aws-1` dá `tenant not
  found`). O host muda por projeto: pegue em `GET /v1/projects/<ref>/config/database/pooler`.
- 001–027 aplicadas pelo `/database/query`, uma por chamada, todas 201. RLS ligada nas
  9 tabelas de `public`. Seed: 37 alunos, 13 salas, 4 desafios, `theo1234` super_adm
  com `!bloqueado`.
- Vercel: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` agora são tipo
  **Config** (a CLI 66 recusa `NEXT_PUBLIC_*` como Secret, e Secret não vira Config:
  é `env rm --confirm-name` + `env add`); `SUPABASE_SERVICE_ROLE_KEY` segue Secret.
  Os três em Production, Preview e Development. Redeploy obrigatório: `NEXT_PUBLIC_*`
  entra no bundle no build.

**Why:** é a terceira vez que o banco some; o Free pausa com 7 dias sem uso e não
existe backup. **How to apply:** se cair de novo, abra o dashboard da conta SESI
(org `sesi`) antes de criar outro projeto — pausado se restaura com os dados.

Fechado em 08/12: `.env.local` trocado pelo Claude (só as 4 chaves do Supabase,
sem ler o resto), senha do `theo1234` redefinida por `NOVA_SENHA=… npm run senha`
(entregue ao Théo fora do repo) e **login testado em produção com Playwright**:
senha errada não cria sessão; certa cria `sesi.usuario` + `sesi.adm` e abre o CRM
com "Painel ADM SUPER"; a aba ADM baixa 2 chunks sob demanda (prova o #169).
O backup agendado rodou com exit 0 lendo o `.env.local` novo.

**08/12, a pedido do Théo:** o super_adm foi renomeado de `theo1234` para
**`admin`** (`update usuarios set username='admin'`, mesmo id e `aluno_id`) e a
senha trocada pela que ele escolheu (está com ele, não no repo). Testado em
produção: `admin` entra com sessão de ADM; `theo1234` não entra mais.
Num banco recriado do zero, a 003 volta a nascer `theo1234` com `!bloqueado` —
renomeie de novo e rode `npm run senha -- --usuario admin`.

**10/12, conta do Théo recriada:** o banco de 08/12 nasceu só com o `admin`, então
`theo_padilha@estudante.sesisenai.org.br` não existia e nenhuma senha entrava. Criado
aluno `theo-padilha` (DSM3, aprovado) + usuário com esse username, `super_adm`, senha
por `NOVA_SENHA=… npm run senha`. Login testado em produção com Playwright (sessão
`sesi.usuario` + `sesi.adm`). Banco recriado de novo → recriar esta conta também.
