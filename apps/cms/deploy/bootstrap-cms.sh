#!/bin/bash
set -euo pipefail

APP_DIR="${APP_DIR:-/home/opc/calsiter}"
ENV_FILE="${ENV_FILE:-/home/opc/calsiter-cms.env}"
REPO_URL="${REPO_URL:?Set REPO_URL to the independent Calsiter repository URL}"
CMS_DOMAIN="${CMS_DOMAIN:?Set CMS_DOMAIN to the Calsiter CMS hostname}"
SERVICE_NAME="${SERVICE_NAME:-calsiter-cms}"

log() { echo "[bootstrap-cms] $*"; }

if [[ "$APP_DIR" =~ [Tt][Aa][Pp]2[Gg][Oo] || "$REPO_URL" =~ [Tt][Aa][Pp]2[Gg][Oo] || "$ENV_FILE" =~ [Tt][Aa][Pp]2[Gg][Oo] ]]; then
  log "Refusing to use a Tap2Go path or repository."
  exit 1
fi

if [[ ! "$CMS_DOMAIN" =~ ^[A-Za-z0-9.-]+$ ]]; then
  log "CMS_DOMAIN must be a hostname without a scheme, path, or port."
  exit 1
fi

if [ "$(id -u)" -eq 0 ]; then
  log "Run this as the 'opc' user, not root"
  exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
  log "ERROR: $ENV_FILE not found."
  log "Upload your local env file first from Windows:"
  log "Upload the independent Calsiter CMS environment file to: $ENV_FILE"
  exit 1
fi

log "Installing system packages"
sudo apt-get update -y
sudo apt-get install -y nginx postgresql postgresql-contrib git curl ufw

log "Installing Node.js 22 LTS and pnpm"
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pnpm@9.12.3

log "Configuring firewall"
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

log "Creating Postgres role and database from CALSITER_DATABASE_URI"
DB_URI=$(grep -E '^CALSITER_DATABASE_URI=' "$ENV_FILE" | head -n1 | cut -d= -f2- | tr -d '"' | tr -d "'")
DB_USER=$(echo "$DB_URI" | sed -E 's#^[a-z]+://([^:]+):.*#\1#')
DB_PASS=$(echo "$DB_URI" | sed -E 's#^[a-z]+://[^:]+:([^@]+)@.*#\1#')
DB_NAME=$(echo "$DB_URI" | sed -E 's#.*/([^/?]+)(\?.*)?$#\1#')
log "Parsed DB_USER=$DB_USER DB_NAME=$DB_NAME (verify these are correct)"
sudo systemctl enable --now postgresql
sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE ROLE \"$DB_USER\" LOGIN PASSWORD '$DB_PASS';"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 || \
  sudo -u postgres createdb -O "$DB_USER" "$DB_NAME"

log "Cloning repository"
if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO_URL" "$APP_DIR"
fi

NEW_IP=$(curl -s http://169.254.169.254/opc/v2/vnics/ | grep -o '"publicIp": *"[^"]*"' | head -n1 | cut -d'"' -f4 || true)
log "Detected public IP: ${NEW_IP:-unknown}"

log "Installing nginx site"
NGINX_HTTP_CONFIG=$(mktemp)
sed "s/__CMS_DOMAIN__/$CMS_DOMAIN/g" "$APP_DIR/apps/cms/deploy/calsiter-cms.nginx.http-only.conf" > "$NGINX_HTTP_CONFIG"
sudo install -m 0644 "$NGINX_HTTP_CONFIG" /etc/nginx/sites-available/$SERVICE_NAME.conf
rm -f "$NGINX_HTTP_CONFIG"
sudo ln -sf /etc/nginx/sites-available/$SERVICE_NAME.conf /etc/nginx/sites-enabled/$SERVICE_NAME.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo mkdir -p /var/www/acme
sudo nginx -t
sudo systemctl reload nginx

log "Installing systemd service"
SERVICE_CONFIG=$(mktemp)
sed "s|__APP_DIR__|$APP_DIR|g" "$APP_DIR/apps/cms/deploy/calsiter-cms.service" > "$SERVICE_CONFIG"
sudo install -m 0644 "$SERVICE_CONFIG" /etc/systemd/system/$SERVICE_NAME.service
rm -f "$SERVICE_CONFIG"
sudo systemctl daemon-reload
sudo systemctl enable $SERVICE_NAME

log "Running first deploy (git pull, pnpm install, build, start)"
APP_DIR="$APP_DIR" ENV_FILE="$ENV_FILE" REPO_URL="$REPO_URL" \
  SYSTEMD_SERVICE="$SERVICE_NAME" "$APP_DIR/apps/cms/deploy/redeploy-cms.sh"

PUBLIC_IP=$(curl -s https://api.ipify.org || echo "<your-ip>")
log "Bootstrap complete. CMS should be live on port 80 at http://$PUBLIC_IP"
log "Next: point DNS $CMS_DOMAIN -> $PUBLIC_IP, then run:"
log "  sudo apt-get install -y certbot python3-certbot-nginx"
log "  sudo certbot --nginx -d $CMS_DOMAIN"
