---
name: css-tema-claro-e-oraculo
description: Tema claro mora no fim de cada arquivo de domínio (sem claro-*.css desde 08/12/2026) e como provar refactor de CSS sem mudar pixel
metadata:
  type: project
---

Desde 08/12/2026 (#183, #184) não existem mais `claro-*.css`: o claro de cada domínio é o bloco "TEMA CLARO" no fim do próprio arquivo (`crm.css`, `vitrine.css`, `cracha.css`, `curriculo.css`, `estudio.css`, `desafios.css`, `cargos-badges.css`). Botões por papel em `botoes-2026.css` (#181).

**Why:** a ordem dos `@import` no `globals.css` é a cascata; mover regra muda pixel se, entre a posição antiga e a nova, houver regra de MESMA especificidade na mesma propriedade (maior especificidade ou `!important` vence nas duas ordens).

**How to apply:** refactor de CSS se prova com oráculo de `getComputedStyle` (todo elemento + ::before/::after, claro e escuro, build local `next start`), validado com duas rodadas (ruído 0) e uma sonda proposital. Armadilhas medidas:
- dump inteiro em JSON passa do limite de string do Node (513 MB): grave JSONL gzip, valores numa ordem fixa de chaves;
- ignore `title/meta/link/next-route-announcer` (ruído);
- o contador "N visitas" do perfil público sobe a cada passagem e aparece como diferença de largura;
- o banco só tem o usuário `admin`; telas de aluno (editor, crachá, estúdio) exigem sessão de aluno assinada localmente com `SESSAO_SEGREDO` (payload `{id, username, role:"aluno", alunoId, iat, exp}`, HKDF `sesi-sessao-v1`/`sesi.usuario`). Só local, apague o token depois;
- seletor sem elemento nos estados → checagem estática de concorrentes de especificidade igual entre as duas posições.

Feito depois (08/12): hex repetidos viraram a paleta fixa `--p-*` no topo de `tokens.css` (#186, prova de ida e volta + oráculo 0); botões em três tamanhos, só em `botoes-2026.css` (#187, escolha 1A). Trocar `--p-*` por token semântico (`--text`, `--accent`) muda pixel nas ilhas, que redefinem esses tokens: é decisão visual, não refactor. Ver [[supabase-fora-e-pente-fino-08-12]].
