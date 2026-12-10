# Memória do projeto

Índice dos fatos. Uma linha por fato — o conteúdo está no arquivo.

- [O design-theo foi aplicado](design-theo-aplicado.md) — PR #158 (03/11): a paleta Céu chegou, o acento deixou de ser teal, 9 selects nativos morreram; e a armadilha de portar nome de classe do Atlas

- [Rotacionar os tokens do transcript](rotacionar-tokens-do-transcript.md) — quatro tokens (Vercel ×2, Supabase, PAT do GitHub) passaram pelo chat e nenhum foi rotacionado; a varredura do git de 15/10 mostrou que o repo está limpo
- [O segundo app não foi definido](segundo-app-nao-definido.md) — o Théo falou em "dois apps"; só a Vitrine foi entregue
- [O alternador de tema voltou](alternador-de-tema-voltou.md) — PR #147 (19/10): tinta da View Transitions + números que contam; R1 atualizada com a chave `sesi.tema.v2`, não desfeita
- [A direção visual Frutiger Aero](direcao-visual-tabelas.md) — PR #150 + fix (19/10): o Frutiger completo foi rejeitado no mesmo dia ("ficou demais"); a direção real é flat simples, sem sombra — padrão em `.aba-tabelas` e `.tb-*`
- [Supabase fora e pente fino de 08/12](supabase-fora-e-pente-fino-08-12.md) — caiu de novo; voltou no `ggubodccagdpjbapgfbm` (conta SESI do Théo, sa-east-1); #167–#169 no ar, RLS/backup pendentes
- [Infra e deploy](infra-deploy.md) — onde o app está publicado, onde vivem as chaves e qual URL usar no smoke test
- [Pendências de decisão](pendencias-de-decisao.md) — o gate de moderação é intencional e já foi removido uma vez; o que mais fechou e o que segue aberto
- [As decisões são do Théo](decisoes-sao-do-theo.md) — neste projeto não há Ruan nem Daniel para decidir: recomendar e executar, não parar
- [Acesso por código](acesso-por-codigo.md) — o aluno da planilha assume o perfil com um código ditado em voz alta; 12 dos 15 ainda esperam
- [Showcase de design A|B](design-showcase.md) — Etapa 2 (port ao app) executada com B como alvo em 10 PRs; escolha por tela e Etapa 3 seguem abertas
- [Feedback do PDF "Plataforma sesi"](feedback-pdf-plataforma-sesi.md) — 23 anotações do Théo (06/10); frente 1 (currículo + crachá) fechada, o resto é fix de design ou feature a decidir
- [Auditoria visual das 16 telas](auditoria-visual-16-telas.md) — 60+ achados (08-09/10); em 15-16/10 fecharam o sticker do cartão (#122) e parte do contraste do claro (#123/#124), e o "ícone invisível" do ADM se provou falso
- [Tabela cortada e o falso "pesado"](tabela-corte-e-o-falso-peso.md) — o corte da coluna de ações (fix #119) e a medição que não achou lentidão nenhuma; a porta 3000 desta máquina é de outro projeto
- [Visão geral escolar](visao-geral-escolar.md) — a home "Visão geral" virou a porta do CRM (20/10), e vitrine/turma ganharam cabeçalho e métricas; cursos/aulas/calendário ainda não têm dado
- [O peso das imagens (Giphy)](peso-das-imagens-stickers.md) — o "pesado" de 16/10 era real: GIFs do Giphy no original a 44px (5,9MB no modal); por que o Resource Timing não mostrava, e o fix da rendição #126
- [notFound() devolve 200](notfound-devolve-200.md) — sistêmico no Next 16.3.5 (página dinâmica), pré-existente, não é o loading nem o proxy; impacto baixo porque os perfis são noindex
- [Seed demo 025 e links sociais](seed-demo-025-e-links-sociais.md) — a demo de 19/10 em 3 PRs: seed, turma com acento que dava 404 (`params` chega encoded) e polimento ao vivo; os 37 alunos de exemplo ficam até a demo do Théo; 7 achados menores seguem em aberto
- [Token do Supabase autorizado](token-supabase-autorizado.md) — PAT da conta SESI liberado para sempre; mora em ~/.claude/.env.tokens, nunca no repo; não pedir revogação
- [Tema claro nos domínios e oráculo de CSS](css-tema-claro-e-oraculo.md) — sem claro-*.css desde 08/12; como provar refactor de CSS sem mudar pixel
- [Polimento do CRM de 10/12](polimento-crm-10-12.md) — capas por tema, 029 com links reais nos demo, faixa verde era o body::before da vitrine
