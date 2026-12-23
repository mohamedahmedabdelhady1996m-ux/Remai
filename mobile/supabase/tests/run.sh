#!/usr/bin/env bash
# Runs the database checks on a throwaway local Postgres database.
# Needs PGHOST/PGUSER/PGPASSWORD of a superuser on a LOCAL server.
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${1:-remai_test}
psql -qX -d postgres -c "drop database if exists $DB" -c "create database $DB"
for f in tests/shim.sql migrations/*.sql; do psql -qX -v ON_ERROR_STOP=1 -1 -d "$DB" -f "$f"; done
[ "${2:-}" = "--no-checks" ] || psql -qXt -d "$DB" -f tests/store_test.sql 2>&1 | grep -E 'ok  |FAILED|ERROR|PASSED'
