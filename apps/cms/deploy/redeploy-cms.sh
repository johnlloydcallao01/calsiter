#!/bin/bash
set -euo pipefail

APP_DIR="${APP_DIR:-/home/opc/calsiter}"
REPO_URL="${REPO_URL:?Set REPO_URL to the independent Calsiter repository URL}"
BRANCH="${BRANCH:-main}"
ENV_FILE="${ENV_FILE:-/home/opc/calsiter-cms.env}"
SYSTEMD_SERVICE="${SYSTEMD_SERVICE:-calsiter-cms}"

log() {
  echo "[redeploy-cms] $*"
}

if [[ "$APP_DIR" =~ [Tt][Aa][Pp]2[Gg][Oo] || "$REPO_URL" =~ [Tt][Aa][Pp]2[Gg][Oo] || "$ENV_FILE" =~ [Tt][Aa][Pp]2[Gg][Oo] ]]; then
  log "Refusing to use a Tap2Go path or repository."
  exit 1
fi

ensure_repo() {
  if [ -d "$APP_DIR/.git" ]; then
    git -C "$APP_DIR" remote set-url origin "$REPO_URL"
    return
  fi

  log "Bootstrapping git repository in $APP_DIR"
  git -C "$APP_DIR" init
  git -C "$APP_DIR" remote add origin "$REPO_URL"
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" branch -M "$BRANCH"
  git -C "$APP_DIR" reset "origin/$BRANCH"
}

restore_env() {
  if [ ! -f "$ENV_FILE" ]; then
    log "Missing env file: $ENV_FILE"
    exit 1
  fi

  cp "$ENV_FILE" "$APP_DIR/apps/cms/.env"
}

deploy() {
  log "Fetching latest code from GitHub"
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" reset --hard "origin/$BRANCH"
  git -C "$APP_DIR" clean -fdx

  restore_env

  cd "$APP_DIR"
  log "Installing dependencies"
  pnpm install --frozen-lockfile

  log "Building apps/cms"
  pnpm --filter @calsiter/cms build

  log "Restarting $SYSTEMD_SERVICE"
  sudo systemctl restart "$SYSTEMD_SERVICE"
  sudo systemctl is-active "$SYSTEMD_SERVICE" >/dev/null
}

ensure_repo
deploy

log "Redeploy complete"
