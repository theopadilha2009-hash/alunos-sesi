---
name: token-supabase-autorizado
description: O Théo autorizou de forma permanente o uso do PAT do Supabase (conta SESI) — mora em ~/.claude/.env.tokens, nunca no repo
metadata:
  type: feedback
---

Em 2026-12-08 o Théo deu **autorização explícita e permanente** para usar o
token pessoal (PAT) do Supabase da conta SESI dele em qualquer operação deste
projeto: Management API (`api.supabase.com/v1`), CLI `supabase`, criar/pausar
projeto, rodar SQL, ler chaves.

- O valor fica em `~/.claude/.env.tokens` como `SUPABASE_ACCESS_TOKEN` (fora do
  repo, permissão 600). Leia de lá: `T=$(grep '^SUPABASE_ACCESS_TOKEN=' ~/.claude/.env.tokens | cut -d= -f2-)`.
- Ele alcança só a org `sesi` (`sujfhgdtjgdqghgkaysb`) — ver [[infra-deploy]].
- **Nunca** escrever o valor em arquivo do repo, memória, PR, commit ou env da Vercel.
- Ele pediu para **não** revogar: não repetir a recomendação de rotacionar este
  token (os outros de [[rotacionar-tokens-do-transcript]] continuam valendo).

**Why:** cada sessão perdia tempo pedindo token e esbarrando no "Invalid access
token" da CLI. **How to apply:** DDL/destrutivo em produção continua pedindo o
rito (backup do dia, ensaio, confirmação); a autorização é para usar o token, não
para pular o rito.
