#!/usr/bin/env bash
# backup-db.sh — dump do schema `public` do Supabase para fora do repositório.
#
# Por que existe: o plano Free não tem backup que dê para baixar, e o banco já
# sumiu três vezes (04/11, e duas vezes até 08/12/2026) sem cópia nenhuma — os
# dados reais se perderam. Rode antes de qualquer migration em produção.
#
# Uso:
#   ./scripts/backup-db.sh                 # grava em ~/Backups/alunos-sesi
#   BACKUP_DIR=/outro/lugar ./scripts/backup-db.sh
#
# Lê SUPABASE_DB_URL do ambiente ou, se vazio, do .env.local (como o db-query.sh).
# A senha vai por PGPASSWORD, nunca por argv.
#
# Saída: <stamp>.dump (pg_dump -Fc, restaura com pg_restore) e <stamp>.json, o
# manifesto. Só conta como backup o manifesto com "completo": true — ele só é
# escrito depois que o pg_restore --list leu o dump inteiro.
#
# O dump tem e-mail e hash de senha dos alunos: NUNCA dentro do repositório
# (o repo é público). Os arquivos nascem com permissão 600.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_ROOT/.env.local"
BACKUP_DIR="${BACKUP_DIR:-$HOME/Backups/alunos-sesi}"
MANTER="${MANTER:-30}"

case "$(cd "$(dirname "$BACKUP_DIR")" 2>/dev/null && pwd)/" in
  "$PROJECT_ROOT"/*) echo "ERRO: BACKUP_DIR dentro do repositório (público)." >&2; exit 1 ;;
esac

URL="${SUPABASE_DB_URL:-}"
if [[ -z "$URL" && -f "$ENV_FILE" ]]; then
  URL="$(grep -E '^SUPABASE_DB_URL=' "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"' | tr -d "'")"
fi
[[ -n "$URL" ]] || { echo "ERRO: SUPABASE_DB_URL vazio (ambiente e .env.local)." >&2; exit 1; }

eval "$(python3 - "$URL" <<'PY'
import sys, shlex, urllib.parse as u
p = u.urlparse(sys.argv[1]); dq = lambda s: "" if s is None else u.unquote(s)
print("export PGHOST="     + shlex.quote(dq(p.hostname)))
print("export PGPORT="     + shlex.quote(str(p.port or 5432)))
print("export PGUSER="     + shlex.quote(dq(p.username)))
print("export PGDATABASE=" + shlex.quote(dq((p.path or '/postgres').lstrip('/')) or 'postgres'))
print("export PGPASSWORD=" + shlex.quote(dq(p.password)))
print("export PGSSLMODE=require")
PY
)"

umask 077
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
DUMP="$BACKUP_DIR/$STAMP.dump"
MANIFESTO="$BACKUP_DIR/$STAMP.json"

# Só `public`: auth/storage do Supabase não são usados (login próprio, mídia no Blob).
# Grava em .parcial e só renomeia no fim: falha no meio não deixa .dump órfão.
trap 'rm -f "$DUMP.parcial"' EXIT
pg_dump --format=custom --schema=public --no-owner --no-privileges --file="$DUMP.parcial"
mv "$DUMP.parcial" "$DUMP"

# Prova de leitura: um dump truncado falha aqui, e aí não nasce manifesto.
OBJETOS="$(pg_restore --list "$DUMP" | grep -cv '^;')"
LINHAS="$(psql -X -tA -c "select json_object_agg(relname, n_live_tup) from pg_stat_user_tables where schemaname='public'")"

cat > "$MANIFESTO" <<JSON
{
  "completo": true,
  "criado_em": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "host": "$PGHOST",
  "usuario": "$PGUSER",
  "arquivo": "$(basename "$DUMP")",
  "bytes": $(wc -c < "$DUMP" | tr -d ' '),
  "objetos": $OBJETOS,
  "linhas_estimadas": ${LINHAS:-null}
}
JSON

# Retenção: mantém os $MANTER mais recentes (dump + manifesto).
ls -1t "$BACKUP_DIR"/*.dump 2>/dev/null | tail -n +"$((MANTER + 1))" | while read -r velho; do
  rm -f "$velho" "${velho%.dump}.json"
done

echo "ok: $DUMP ($(wc -c < "$DUMP" | tr -d ' ') bytes, $OBJETOS objetos)"
