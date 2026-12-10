---
name: polimento-crm-10-12
description: Polimento do CRM de 10/12 — capas ilustradas, links reais nos projetos demo (029), Visão geral enxuta, faixa verde explicada
metadata:
  type: project
---

Em 2026-12-10 o Théo pediu, com 9 prints, o polimento do CRM logado.

- **Links de projeto eram todos 404:** os seeds 002/025 inventaram repositórios. A
  migration `029_links_reais_projetos_demo.sql` troca os 41 por repos públicos reais
  do mesmo tema ("aleatórios, só pra mostrar" — pedido dele), conferidos com `gh api`.
  Aplicada em produção em 10/12. Quando a turma cadastrar projetos de verdade, os
  demo saem com o resto dos `demo-*` ([[seed-demo-025-e-links-sociais]]).
- **Capa ilustrada:** projeto sem `imagem` usa `/capas/<tema>.svg` via
  `capaDoProjeto` (`src/lib/capas.ts`); a foto do aluno sempre vence.
- **A "faixa verde" sob o header** era o `body::before` da vitrine (brilho radial)
  cortado pelo header fixo do CRM. Some com `body:has(.crm-layout)::before`.
- **Regras de clique que ele fixou:** card clicável não tem botão que faz o mesmo
  (saíram "Perfil do Autor" e o "→" da tabela); a ação secundária fica num chip no
  canto da capa ("Abrir criação ↗"), não no rodapé.

**Why:** ele vai pedir de novo "tira o botão duplicado"; e quem olhar os links vai
achar que os repos são dos alunos — não são.
**How to apply:** ao criar card clicável, um destino só por área; ao semear dado
demo, use link que existe.
