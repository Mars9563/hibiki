# Sourced by the scripts in this folder. Sets SUPABASE_DB_URL, from the environment or from
# supabase/.env (git-ignored). Use the project's "Session pooler" address (dashboard > Connect):
# the direct address is IPv6-only on the free plan.
if [ -z "${SUPABASE_DB_URL:-}" ]; then
  env_file="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/.env"
  if [ -f "$env_file" ]; then
    SUPABASE_DB_URL="$(sed -nE 's/^SUPABASE_DB_URL=//p' "$env_file" | tail -1)"
    SUPABASE_DB_URL="${SUPABASE_DB_URL#[\"\']}"; SUPABASE_DB_URL="${SUPABASE_DB_URL%[\"\']}"
  fi
fi
: "${SUPABASE_DB_URL:?set SUPABASE_DB_URL in the environment or in supabase/.env}"
export SUPABASE_DB_URL
