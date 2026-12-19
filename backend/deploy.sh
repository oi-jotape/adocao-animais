#!/usr/bin/env bash
set -euo pipefail

# Deploy completo em 1 comando para VM Linux (Debian/Ubuntu) zerada ou já configurada:
# instala dependências (Docker/Compose, curl, python3), gera .env, sobe containers,
# popula dados de exemplo, configura Nginx + HTTPS (Certbot) e valida a API.
#
# Uso:
#   bash adocao-animais/backend/deploy.sh adocao.duckdns.org
#   bash adocao-animais/backend/deploy.sh adocao.duckdns.org https://meu-front.vercel.app
#   bash adocao-animais/backend/deploy.sh adocao.duckdns.org https://meu-front.vercel.app meu@email.com

if [[ $# -lt 1 ]] || [[ "${1:-}" == "-h" ]] || [[ "${1:-}" == "--help" ]]; then
    echo "Uso: bash backend/deploy.sh <DOMINIO> [FRONTEND_URL] [EMAIL]" >&2
    echo "Exemplo: bash backend/deploy.sh adocao.duckdns.org https://meu-app.vercel.app" >&2
    exit 1
fi

DOMAIN="$1"
FRONTEND_URL="${2:-https://seu-frontend.vercel.app}"
EMAIL="${3:-}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "==> [1/6] Verificando dependências básicas (curl, python3, ca-certificates)..."
sudo DEBIAN_FRONTEND=noninteractive apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl ca-certificates python3

echo "==> [2/6] Verificando Docker e Docker Compose..."
if ! command -v docker >/dev/null 2>&1; then
    echo "Instalando Docker..."
    curl -fsSL https://get.docker.com | sudo sh
    sudo systemctl enable --now docker
    sudo usermod -aG docker "$USER" || true
fi

if ! sudo docker compose version >/dev/null 2>&1; then
    echo "Instalando plugin docker-compose..."
    sudo DEBIAN_FRONTEND=noninteractive apt-get update -qq
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq docker-compose-plugin
fi

if docker info >/dev/null 2>&1; then
    DOCKER_COMPOSE=(docker compose)
else
    DOCKER_COMPOSE=(sudo docker compose)
fi

echo "==> [3/6] Configurando .env..."
if [[ ! -f .env ]]; then
    SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
    DB_PASSWORD="$(python3 -c 'import secrets; print(secrets.token_hex(20))')"
    cat > .env <<EOF
DEBUG=False
SECRET_KEY=${SECRET_KEY}
ALLOWED_HOSTS=${DOMAIN},localhost,127.0.0.1
DB_ENGINE=postgresql
DB_NAME=adocao_animais
DB_USER=adocao_user
DB_PASSWORD=${DB_PASSWORD}
DB_HOST=db
DB_PORT=5432
CORS_ALLOWED_ORIGINS=${FRONTEND_URL}
CSRF_TRUSTED_ORIGINS=https://${DOMAIN}
USE_HTTPS=False
NGINX_HOST_PORT=8080
EOF
    echo ".env criado automaticamente com SECRET_KEY e DB_PASSWORD gerados."
else
    echo ".env já existe — mantendo credenciais existentes."
fi

NGINX_HOST_PORT="$(grep -E '^NGINX_HOST_PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"' || true)"
NGINX_HOST_PORT="${NGINX_HOST_PORT:-8080}"

echo "==> [4/6] Subindo containers (PostgreSQL + Django/Gunicorn + Nginx)..."
"${DOCKER_COMPOSE[@]}" up -d --build

echo "Aguardando API ficar pronta em http://127.0.0.1:${NGINX_HOST_PORT}/api/health/ ..."
API_OK=0
for _ in $(seq 1 45); do
    if curl -sf --max-time 2 "http://127.0.0.1:${NGINX_HOST_PORT}/api/health/" >/dev/null 2>&1; then
        API_OK=1
        break
    fi
    sleep 2
done

if [[ "$API_OK" -ne 1 ]]; then
    echo "Erro: API não respondeu a tempo. Últimos logs:" >&2
    "${DOCKER_COMPOSE[@]}" logs --tail=50 web >&2 || true
    exit 1
fi

echo "==> [5/6] Populando dados iniciais (idempotente)..."
"${DOCKER_COMPOSE[@]}" exec -T web python manage.py popular_dados

echo "==> [6/6] Configurando Nginx da VM + HTTPS (Certbot) e validando..."
if [[ -n "$EMAIL" ]]; then
    bash configurar_https.sh "$DOMAIN" "$EMAIL"
else
    bash configurar_https.sh "$DOMAIN"
fi

echo ""
echo "==> Validando API publicada em https://${DOMAIN} ..."
python3 testar_api.py "https://${DOMAIN}"

echo ""
echo "Deploy concluído com sucesso!"
echo "  - API:     https://${DOMAIN}/api/"
echo "  - Swagger: https://${DOMAIN}/api/docs/"
echo "  - Admin:   https://${DOMAIN}/admin/"
