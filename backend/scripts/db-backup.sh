#!/usr/bin/env sh
set -eu

output_dir="${1:-./backups}"
mkdir -p "$output_dir"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
output="$output_dir/club-$timestamp.dump"

docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-club}" -d "${POSTGRES_DB:-club}" -Fc > "$output"
test -s "$output"
chmod 600 "$output"
printf '%s\n' "$output"
