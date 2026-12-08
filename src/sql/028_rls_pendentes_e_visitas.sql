-- 028_rls_pendentes_e_visitas.sql — a RLS passa a ser a barreira, não o `.eq`.
--
-- 1. `alunos_leitura` era `using (true)` (001:137): a anon key, que está no
--    bundle de qualquer visitante, lia o aluno PENDENTE de moderação (nome,
--    e-mail, sala) direto no REST. Quem escondia era só o `.eq("aprovado", true)`
--    do `listarAlunos`. Agora a anon só vê aprovado; quem precisa do pendente
--    (fila do ADM, sessão do próprio dono) lê pelo service_role — `listarAlunos`
--    com `incluirPendentes` e `alunoPorId` em `src/lib/dados.ts`.
--    As páginas públicas (/u, /alunos, /validar, /api/visita) já tratavam
--    pendente como 404; agora recebem `null` e dão o mesmo 404.
--    A view `retrato_salas` é security_invoker e já filtrava aprovado (017).
--
-- 2. `visitas_insercao` deixava qualquer um com a anon key inserir visita
--    direto no REST, sem cookie nem rate limit: o contador do perfil era
--    inflável de fora. A gravação passa a sair só do servidor (/api/visita,
--    que valida o cookie assinado), via service_role. A leitura continua
--    anon — é o número mostrado na vitrine.
--
-- 3. Índice em `usuarios.aluno_id`: única FK de `public` sem índice (consulta
--    no catálogo em 08/12/2026). O `sessaoDe` e o `alunoIdDoUsuario` filtram
--    por ela, e o `on delete` de `alunos` varre `usuarios` por ela.
--
-- Rollback:
--   drop policy if exists alunos_leitura on public.alunos;
--   create policy alunos_leitura on public.alunos for select to anon, authenticated using (true);
--   grant insert on public.visitas_perfil to anon;
--   create policy visitas_insercao on public.visitas_perfil for insert to anon with check (true);
--   drop index if exists public.usuarios_aluno_id_idx;

drop policy if exists alunos_leitura on public.alunos;
create policy alunos_leitura on public.alunos
  for select to anon, authenticated using (aprovado);

drop policy if exists visitas_insercao on public.visitas_perfil;
revoke insert on public.visitas_perfil from anon, authenticated;

create index if not exists usuarios_aluno_id_idx on public.usuarios (aluno_id);
