#!/usr/bin/env bash
# Build i pokretanje aplikacije. Pokrece se kao root na serveru:
#   bash /srv/hjkgd/deploy/deploy.sh              redovito azuriranje
#   bash /srv/hjkgd/deploy/deploy.sh --first-run  prvi put (napuni bazu)
set -euo pipefail

APP_USER=hjkgd
APP_DIR=/srv/hjkgd
DATA_DIR=/var/lib/hjkgd
ENV_FILE=/etc/hjkgd.env
FIRST_RUN=0
[ "${1:-}" = "--first-run" ] && FIRST_RUN=1

cd "$APP_DIR"

echo "==> Podaci izvan checkouta"
# Baza i uploadi NE smiju zivjeti u mapi koja se prepisuje pri deployu.
# Aplikacija ih nalazi preko HJKGD_DATA_DIR, a NE preko symlinka:
# Turbopack pri buildu obilazi mapu projekta, slijedi symlink izvan
# korijena i pukne s "leaves the filesystem root".
if [ -e data ]; then
  if [ -L data ]; then
    rm -f data
  else
    echo "    selim zatecen data/ u $DATA_DIR"
    cp -rn data/. "$DATA_DIR"/ 2>/dev/null || true
    rm -rf data
  fi
fi

mkdir -p "$DATA_DIR/uploads"
grep -q '^HJKGD_DATA_DIR=' "$ENV_FILE" || echo "HJKGD_DATA_DIR=$DATA_DIR" >> "$ENV_FILE"
chown -R "$APP_USER:$APP_USER" "$DATA_DIR"

echo "==> Ovisnosti"
npm ci --no-audit --no-fund

echo "==> Build"
set -a; . "$ENV_FILE"; set +a
npm run build

if [ "$FIRST_RUN" = "1" ]; then
  echo "==> Prvo punjenje baze"
  if [ -f "$DATA_DIR/hjkgd.db" ]; then
    echo "    baza vec postoji — preskacem seed (ne zelim pregaziti sadrzaj)"
    echo
    echo "    PAZNJA: seed je preskocen, pa lozinka iz HJKGD_ADMIN_PASSWORD"
    echo "    NIJE primijenjena. Korisnik u bazi nosi lozinku s mjesta"
    echo "    odakle je baza prenesena. Ako se ne mozes prijaviti:"
    echo "        cd $APP_DIR && set -a && . $ENV_FILE && set +a && npm run admin:password"
    echo
  else
    npm run seed
  fi
fi

chown -R "$APP_USER:$APP_USER" "$APP_DIR" "$DATA_DIR"

echo "==> Servis"
install -m 644 "$APP_DIR/deploy/hjkgd.service" /etc/systemd/system/hjkgd.service
systemctl daemon-reload
systemctl enable hjkgd
systemctl restart hjkgd
sleep 3
systemctl --no-pager --lines=15 status hjkgd || true

echo "==> Provjera"
for i in $(seq 1 10); do
  if curl -fsS -o /dev/null http://127.0.0.1:3000/hr; then
    echo "    aplikacija odgovara na :3000"
    break
  fi
  [ "$i" = "10" ] && { echo "    NE ODGOVARA — pogledaj: journalctl -u hjkgd -n 50"; exit 1; }
  sleep 2
done

echo
echo "Gotovo."
