#!/usr/bin/env bash
# Backup do banco e dos arquivos do Nosso Sim (Supabase gratuito não faz backup automático).
# Uso:
#   SUPABASE_DB_URL='postgresql://...' ./scripts/backup/backup.sh
#   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... ./scripts/backup/backup.sh   (inclui arquivos do Storage)
# Opcional: BACKUP_DIR=/caminho/privado  BACKUP_PASSPHRASE='senha' (criptografa com gpg AES256)
# Nunca grave credenciais no repositório. Veja docs/backups.md.
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-$HOME/nosso-sim-backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$BACKUP_DIR/$STAMP"
mkdir -p "$OUT"
chmod 700 "$BACKUP_DIR" "$OUT"

if [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  if command -v pg_dump >/dev/null 2>&1; then
    echo "Exportando banco com pg_dump..."
    pg_dump "$SUPABASE_DB_URL" --schema=public --schema=private --no-owner --no-privileges --format=custom --file="$OUT/banco-public-private.dump"
    pg_dump "$SUPABASE_DB_URL" --data-only --schema=auth --table=auth.users --table=auth.identities --format=custom --file="$OUT/banco-auth-usuarios.dump" || echo "Aviso: não foi possível exportar auth.users (permissão)."
  else
    echo "pg_dump não encontrado. Instale o cliente do PostgreSQL (postgresql-client)." >&2
    exit 1
  fi
else
  echo "SUPABASE_DB_URL não definido: pulando exportação do banco." >&2
fi

if [[ -n "${SUPABASE_URL:-}" && -n "${SUPABASE_SERVICE_ROLE_KEY:-}" ]]; then
  echo "Baixando arquivos do Storage..."
  mkdir -p "$OUT/storage"
  for bucket in fotos-casamento album-convidados; do
    node "$(dirname "$0")/download-storage.mjs" "$bucket" "$OUT/storage/$bucket"
  done
else
  echo "SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY não definidos: pulando arquivos do Storage." >&2
fi

ARCHIVE="$BACKUP_DIR/nosso-sim-backup-$STAMP.tar.gz"
tar -czf "$ARCHIVE" -C "$BACKUP_DIR" "$STAMP"
rm -rf "$OUT"

if [[ -n "${BACKUP_PASSPHRASE:-}" ]]; then
  gpg --batch --yes --symmetric --cipher-algo AES256 --passphrase "$BACKUP_PASSPHRASE" --output "$ARCHIVE.gpg" "$ARCHIVE"
  rm -f "$ARCHIVE"
  ARCHIVE="$ARCHIVE.gpg"
fi
chmod 600 "$ARCHIVE"
echo "Backup criado: $ARCHIVE"
