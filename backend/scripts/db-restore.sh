#!/usr/bin/env sh
set -eu

if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then
  printf '%s\n' "Usage: $0 /path/to/club.dump" >&2
  exit 2
fi

docker compose exec -T postgres pg_restore -U "${POSTGRES_USER:-club}" -d "${POSTGRES_DB:-club}" --clean --if-exists < "$1"
