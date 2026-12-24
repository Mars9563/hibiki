#!/usr/bin/env bash
# Applies any supabase/migrations/*.sql files not yet recorded on the database, in filename
# (timestamp) order. Safe to re-run: versions already applied are skipped.
set -euo pipefail

. "$(dirname "${BASH_SOURCE[0]}")/_db-url.sh"
MIGRATIONS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../migrations" && pwd)"

db() { psql "$SUPABASE_DB_URL" -X -q -v ON_ERROR_STOP=1 "$@"; }

# The same table the Supabase CLI keeps, so `supabase migration list` agrees with this script.
db -c "SET client_min_messages = warning;
       CREATE SCHEMA IF NOT EXISTS supabase_migrations;
       CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations
         (version text PRIMARY KEY, statements text[], name text);"
applied_versions="$(db -tA -c 'SELECT version FROM supabase_migrations.schema_migrations')"

for file in "$MIGRATIONS_DIR"/*.sql; do
  base=$(basename "$file")
  version="${base%%_*}"
  name="${base#*_}"
  name="${name%.sql}"

  if grep -qx "$version" <<< "$applied_versions"; then
    echo "skip  $base (already applied)"
    continue
  fi

  echo "apply $base"
  # One transaction for the migration AND its bookkeeping row: either both land or
  # neither does (ON_ERROR_STOP + --single-transaction rolls everything back on error).
  {
    cat "$file"
    printf "\nINSERT INTO supabase_migrations.schema_migrations (version, name) VALUES ('%s', '%s');\n" "$version" "$name"
  } | db --single-transaction -o /dev/null
  echo "done  $base"
done
