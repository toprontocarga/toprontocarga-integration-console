#!/usr/bin/env bash
# Deploy da consola na homologação. Chamado pelo pipeline, mas também serve à mão:
#   bash deploy.sh sha-1a2b3c4   -> publica (ou faz rollback para) essa imagem
#   bash deploy.sh               -> volta a aplicar a última versão publicada
set -euo pipefail

cd "$(dirname "$0")"

# Pasta do Caddy do backend, montada no container como /etc/caddy
BACKEND_DIR=/opt/toprontocarga
CADDY_DIR="$BACKEND_DIR/caddy"
SITE_FILE="$CADDY_DIR/sites/console.caddy"

if [ ! -f .env ]; then
  echo "Falta o ficheiro .env em $(pwd) (ver deploy/README.md da consola)." >&2
  exit 1
fi
# Sem utilizadores a consola não arranca; avisar já, antes de puxar a imagem
for name in CONSOLE_USERS CONSOLE_SESSION_SECRET; do
  if ! grep -qE "^${name}=.+" .env; then
    echo "Falta ${name} no .env da consola (ver deploy/README.md)." >&2
    exit 1
  fi
done

IMAGE_TAG="${1:-$(cat .release 2>/dev/null || echo hml)}"
export IMAGE_TAG

compose() {
  docker compose -f compose.yml "$@"
}

caddy_reload() {
  docker compose -f "$BACKEND_DIR/compose.yml" --project-directory "$BACKEND_DIR" \
    exec -T caddy caddy reload --config /etc/caddy/Caddyfile
}

on_error() {
  echo "Deploy de ${IMAGE_TAG} falhou. Estado e últimos logs:" >&2
  compose ps >&2 || true
  compose logs --tail 60 console >&2 || true
}
trap on_error ERR

echo "==> A publicar ${IMAGE_TAG}"
compose pull --quiet

# Arranca e espera pelo healthcheck. Com um env inválido (ex.: URL de produção) a consola
# termina no arranque e o deploy falha aqui.
echo "==> Consola"
compose up -d --remove-orphans --wait --wait-timeout 120

echo "==> Caddy"
install -d "$CADDY_DIR/sites"
previous_site=""
[ -f "$SITE_FILE" ] && previous_site="$(cat "$SITE_FILE")"
cp console.caddy "$SITE_FILE"
if ! caddy_reload; then
  # Um site inválido não pode ficar para o próximo deploy do backend
  if [ -n "$previous_site" ]; then printf '%s\n' "$previous_site" > "$SITE_FILE"; else rm -f "$SITE_FILE"; fi
  caddy_reload || true
  echo "O Caddy recusou o site da consola; foi reposto o anterior." >&2
  exit 1
fi

echo "${IMAGE_TAG}" > .release

echo "==> ${IMAGE_TAG} publicado"
compose ps
