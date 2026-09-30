#!/usr/bin/env bash
# Sigurnosna kopija baze i uploada.
#   bash /srv/hjkgd/deploy/backup.sh
# Za dnevnu kopiju u 3:30:
#   (crontab -l 2>/dev/null; echo "30 3 * * * bash /srv/hjkgd/deploy/backup.sh") | crontab -
set -euo pipefail

DATA_DIR=/var/lib/hjkgd
DEST=/var/backups/hjkgd
KEEP_DAYS=30
STAMP=$(date +%F-%H%M)

mkdir -p "$DEST"

# VACUUM INTO daje konzistentnu kopiju i dok aplikacija pise.
# Obicno kopiranje datoteke u WAL nacinu moze uhvatiti polovicnu transakciju.
if [ -f "$DATA_DIR/hjkgd.db" ]; then
  if command -v sqlite3 >/dev/null; then
    sqlite3 "$DATA_DIR/hjkgd.db" "VACUUM INTO '$DEST/hjkgd-$STAMP.db'"
  else
    node -e "
      const {DatabaseSync}=require('node:sqlite');
      const d=new DatabaseSync('$DATA_DIR/hjkgd.db');
      d.exec(\"VACUUM INTO '$DEST/hjkgd-$STAMP.db'\");
    "
  fi
  gzip -f "$DEST/hjkgd-$STAMP.db"
  echo "baza  -> $DEST/hjkgd-$STAMP.db.gz"
else
  echo "upozorenje: baza nije nadjena na $DATA_DIR/hjkgd.db"
fi

if [ -d "$DATA_DIR/uploads" ]; then
  tar -czf "$DEST/uploads-$STAMP.tar.gz" -C "$DATA_DIR" uploads
  echo "uploadi -> $DEST/uploads-$STAMP.tar.gz"
fi

find "$DEST" -type f -mtime "+$KEEP_DAYS" -delete
echo "zadrzano zadnjih $KEEP_DAYS dana:"
ls -lh "$DEST" | tail -n 6
