#!/usr/bin/env bash
# Jednokratna priprema praznog Ubuntu 24.04 dropleta za HJKGD.
# Pokrece se kao root:   bash setup-server.sh
set -euo pipefail

APP_USER=hjkgd
APP_DIR=/srv/hjkgd
DATA_DIR=/var/lib/hjkgd
ENV_FILE=/etc/hjkgd.env

# Nista ne smije traziti potvrdu niti samo restartati servise. Bez ovoga
# apt na Ubuntu 24.04 restarta sshd nasred instalacije i prekine vezu.
export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a
export NEEDRESTART_SUSPEND=1

echo "==> 1/7  Sustav"

# Svjez droplet sam pokrece unattended-upgrades, koji drzi apt lock.
echo "    cekam da se oslobodi apt..."
for i in $(seq 1 60); do
  if ! fuser /var/lib/dpkg/lock-frontend /var/lib/apt/lists/lock >/dev/null 2>&1; then
    break
  fi
  sleep 5
done

apt-get update -y
# Namjerno BEZ 'apt-get upgrade': na svjezem dropletu povuce i jezgru i
# openssh, restarta sshd i prekine deploy. Sigurnosne zakrpe ionako
# postavlja unattended-upgrades sam.
apt-get install -y --no-install-recommends \
  curl git ufw ca-certificates debian-keyring debian-archive-keyring apt-transport-https

echo "==> 2/7  Swap (build trazi ~2 GB, droplet od 1 GB ga bez ovoga ne izdrzi)"
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  # Koristi swap tek kad stvarno zatreba, da ne usporava rad servera.
  sysctl -w vm.swappiness=10
  grep -q '^vm.swappiness' /etc/sysctl.conf || echo 'vm.swappiness=10' >> /etc/sysctl.conf
  echo "    swap: ukljucen"
else
  echo "    swap: vec postoji"
fi

echo "==> 3/7  Node 24"
# Node 24 je OBAVEZAN: aplikacija koristi ugradjeni node:sqlite,
# koji na starijim verzijama trazi zastavicu ili uopce ne postoji.
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 24 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi
node -v
node -e 'require("node:sqlite"); console.log("    node:sqlite radi")'

echo "==> 4/7  Caddy (HTTPS se sam rjesava)"
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi

echo "==> 5/7  Korisnik i mape"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$APP_DIR" "$DATA_DIR/uploads"
chown -R "$APP_USER:$APP_USER" "$APP_DIR" "$DATA_DIR"

echo "==> 6/7  Tajne"
if [ ! -f "$ENV_FILE" ]; then
  SECRET=$(openssl rand -base64 48 | tr -d '\n')
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
PORT=3000
# Potpisuje kolacice prijave. Ako se promijeni, sve sesije prestaju vrijediti.
HJKGD_SESSION_SECRET=$SECRET
# Koristi se samo pri prvom 'npm run seed'.
HJKGD_ADMIN_EMAIL=admin@hjkgd.hr
HJKGD_ADMIN_PASSWORD=$(openssl rand -base64 12 | tr -d '\n/+=')
EOF
  chmod 600 "$ENV_FILE"
  chown root:root "$ENV_FILE"
  echo "    napravljen $ENV_FILE"
  echo "    LOZINKA ZA CMS:"
  grep HJKGD_ADMIN_PASSWORD "$ENV_FILE"
else
  echo "    $ENV_FILE vec postoji, ne diram ga"
fi

echo "==> 7/7  Vatrozid"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status

echo
echo "Gotovo. Dalje:"
echo "  1. dovuci kod u $APP_DIR (vidi DEPLOY.md)"
echo "  2. bash $APP_DIR/deploy/deploy.sh --first-run"
