---
name: supabase-fora-e-pente-fino-08-12
description: Em 08/12 o Supabase novo também sumiu do DNS (provável pausa do Free); o que saiu no ar (#167–#169) e o que espera o banco voltar
metadata:
  type: project
---

Em 2026-12-08 o projeto `cqohdhkvosopzmqzmvkw` (o criado em 04/11) deu o **mesmo
sintoma** do antigo: NXDOMAIN no `*.supabase.co` e `tenant/user … not found` no
pooler. A CLI `supabase` desta máquina está com token inválido e `supabase login`
é bloqueado pelo kit, então o estado só se vê no dashboard.

**Hipótese não confirmada:** pausa do plano Free por inatividade (7 dias), que é
restaurável pelo dashboard. Se for isso, o "deixou de existir" de 04/11
([[infra-deploy]]) pode ter sido pausa também — o `adzauecsqoxgnvidrcfm` da org
`Templates` pode guardar os dados reais. Conferir antes de dar dado por perdido.

**No ar em 08/12, com o banco ainda fora:**
- #167: `db.retry: false` + fetch com teto de 5s nos dois clientes
  (`src/lib/supabase/limite.ts`). Sem isso o postgrest-js refaz o GET 3× (1+2+4s):
  produção foi de 8,9s → 0,9s no `/api/health` e 8,3s → 0,3–0,7s no `/alunos`.
  O teste usa um `setTimeout` para segurar o loop: o timer do
  `AbortSignal.timeout` não segura, e o runner cancela o teste em silêncio
  (`npm test` mostra `fail 0` com `cancelled 5`; olhe a linha `cancelled`).
- #168: `TopProjetosTurma` órfão + ~280 linhas de CSS só dele, `MAX_CARACTERES_URL`.
- #169: `MeuPerfilModal` e `PainelAdmIntegrado` por `next/dynamic` — o login
  baixava o painel do ADM. Boot JS do `/` em produção: 979 KB → 749 KB.

**Atualização do mesmo dia:** o banco voltou num projeto novo,
`ggubodccagdpjbapgfbm`, na conta SESI do Théo (detalhes em [[infra-deploy]]).
Produção: `/api/health` 200 com 44–149 ms de banco. A Fase 4 abaixo agora pode
seguir, e o backup passou a ser urgente.

**Fase 4 feita em 08/12 (#172):** 028 aplicada (anon só lê aprovado, perdeu o
insert em `visitas_perfil`, índice em `usuarios.aluno_id`), conferida pela REST
com a anon key e pelo fluxo real de `/api/visita` (201, depois 204).
`scripts/backup-db.sh` → `~/Backups/alunos-sesi` (primeiro dump: 08/12, só seed).
Agendado no Mac do Théo: `~/Library/LaunchAgents/com.alunos-sesi.backup.plist`
roda todo dia 12:00 (ou no próximo despertar), log em `~/Backups/alunos-sesi/backup.log`.
Lê o `SUPABASE_DB_URL` do `.env.local` — se o log mostrar `tenant not found`, o
`.env.local` está com o projeto velho. Só roda com o Mac ligado: não é backup externo.

**Texto original da pendência (referência):** conferir 026/027 em produção;
migration 028 com `alunos_leitura` → `using (aprovado)` (antes, mover
`listarAlunos({incluirPendentes})` e `alunoPorId` para `clienteAdmin`), revogar o
insert anon em `visitas_perfil`, índice em `usuarios.aluno_id`; `pg_dump`
agendado (não existe backup nenhum). Hipóteses de perf sem número ainda:
consultas em série em `page.tsx`/`turmas`/`u`/`validar`, `React.cache` no
`alunoPorSlug`, `/turmas` filtrando em JS, GIFs das abas escondidas. Abrir o
editor e a aba ADM com sessão real também prova o #169.

**Why:** a próxima sessão vai achar o banco fora de novo e repetir o
diagnóstico; e as hipóteses de perf acima vieram de leitura de código, não de
medição.

**How to apply:** comece pelo dashboard (Restore), depois `db-query.sh --psql
"select 1"`. Ver [[pendencias-de-decisao]].

**Perf medido em 08/12, banco novo (produção, n=30, mediana):** piso de rede
(`robots.txt`) ~62 ms; `/alunos`, `/u`, `/alunos/<slug>`, `/validar`, `/turmas/<nome>`
todos entre 116 e 126 ms, `gru1::gru1`, sem cache da Vercel (dinâmicas).
- **Armadilha que o #167 criou:** `signal` no `fetch` desliga a memoização do Next
  (`node_modules/next/dist/docs/.../fetch.md#memoization`), então metadata + página
  repetiam a consulta. #175 pôs `React.cache` no `alunoPorSlug`: 20 → 10 consultas
  por 10 visitas (`pg_stat_statements`), TTFB sem mudança medida. Qualquer outra
  leitura chamada 2× no mesmo render precisa de `cache()` pelo mesmo motivo.
- **Descartadas por número, não feitas:** paralelizar `listarSalas` (tem cache em
  memória de 5 min, quase nunca vai ao banco) e filtrar `/turmas` por `sala_id`
  (a rota já está no mesmo patamar das outras). Sobram ~55 ms de servidor por página,
  a maior parte render. GIFs `loading="lazy"` no `StickerCanvas` seguem **não medidos**
  (é custo do navegador; precisa de Playwright com sessão real).
- Instrumento que funciona: delta de `sum(calls)` no `pg_stat_statements` antes/depois
  de N visitas. O endpoint de logs da Management API mudou (`logs.all` removido; o
  novo `logs` usa ClickHouse e não tem `edge_logs`).
