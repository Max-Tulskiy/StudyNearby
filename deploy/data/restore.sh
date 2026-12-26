#!/bin/bash
# Restores /data/postupay.dump into the database TARGET_DB on the server PGHOST, gives the
# read-only role of the API access to it, and checks it holds what data.json promises. Exits
# non-zero on any problem, leaving the current database untouched; the agent then keeps it.
#
# Environment: the host's db.env as it is (`--env-file`: POSTGRES_USER, POSTGRES_PASSWORD,
# POSTGRES_READER_PASSWORD), TARGET_DB, and optionally PGHOST (default db).
set -euo pipefail
: "${POSTGRES_USER:?}" "${POSTGRES_PASSWORD:?}" "${POSTGRES_READER_PASSWORD:?}" "${TARGET_DB:?}"
export PGHOST="${PGHOST:-db}" PGUSER="$POSTGRES_USER" PGPASSWORD="$POSTGRES_PASSWORD" PGDATABASE=postgres
READER_ROLE=postupay_reader

case "$TARGET_DB" in
  postupay_[0-9a-z_]*) ;;
  *) echo "refusing an unexpected database name: $TARGET_DB" >&2; exit 2 ;;
esac

# A half-restored database of an earlier failed run is not reused.
psql -v ON_ERROR_STOP=1 -q -c "DROP DATABASE IF EXISTS \"$TARGET_DB\""
psql -v ON_ERROR_STOP=1 -q -c "CREATE DATABASE \"$TARGET_DB\""
pg_restore --no-owner --no-privileges --exit-on-error -d "$TARGET_DB" /data/postupay.dump

# The API only reads. Its role is created once, and gets SELECT on every new database.
psql -X -v ON_ERROR_STOP=1 -q -v role="$READER_ROLE" <<'SQL'
\getenv password POSTGRES_READER_PASSWORD
-- Keep password changes out of statement logs and statistics.
SET log_statement = 'none';
SET log_min_error_statement = 'panic';
SET log_min_duration_statement = -1;
SET log_min_duration_sample = -1;
SET log_transaction_sample_rate = 0;
SET pg_stat_statements.track = 'none';
SELECT format('CREATE ROLE %I LOGIN', :'role')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'role') \gexec
ALTER ROLE :"role" WITH LOGIN PASSWORD :'password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
SQL
psql -v ON_ERROR_STOP=1 -q -d "$TARGET_DB" -v role="$READER_ROLE" -v db="$TARGET_DB" <<'SQL'
REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO :"role";
GRANT USAGE ON SCHEMA public TO :"role";
GRANT SELECT ON ALL TABLES IN SCHEMA public TO :"role";
SQL

# The dump must hold what Harvester counted when it made it: a cut-off or wrong file stops here.
expected() { sed -n "s/.*\"$1\": *\([0-9]*\).*/\1/p" /data/data.json; }
count() { psql -d "$TARGET_DB" -tA -c "$1"; }
fail=0
for check in \
  "institutions|SELECT count(*) FROM institutions WHERE active AND published" \
  "programs|SELECT count(*) FROM programs WHERE active AND published" \
  "admission_stats|SELECT count(*) FROM admission_stats WHERE published"; do
  name="${check%%|*}"; sql="${check#*|}"
  want="$(expected "$name")"; got="$(count "$sql")"
  if [ -z "$want" ] || [ "$got" != "$want" ]; then
    echo "check $name: expected ${want:-?}, found $got" >&2
    fail=1
  else
    echo "check $name: $got"
  fi
done
[ "$fail" -eq 0 ] || exit 1
echo "restored into $TARGET_DB"
