#!/usr/bin/env bash
set -euo pipefail

# Configura Nginx na VM + Certbot (HTTPS) + .env + Docker Compose em um comando.
# Uso:
#   bash backend/configurar_https.sh seu-dominio.brazilsouth.cloudapp.azure.com
#   bash backend/configurar_https.sh seu-dominio.duckdns.org seu@email.com

if [[ $# -lt 1 ]] || [[ "${1:-}" == "-h" ]] || [[ "${1:-}" == "--help" ]]; then
    echo "Uso: bash backend/configurar_https.sh <DOMINIO> [EMAIL]" >&2
    echo "Exemplo: bash backend/configurar_https.sh adocao.brazilsouth.cloudapp.azure.com admin@exemplo.com" >&2
    exit 1
fi

DOMAIN="$1"
EMAIL="${2:-}"
SITE_NAME="adocao-de-animais"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [[ ! -f .env ]]; then
    echo "Erro: arquivo .env não encontrado em $SCRIPT_DIR" >&2
    echo "Crie o .env a partir de .env.example antes de executar este script." >&2
    exit 1
fi

# Lê NGINX_HOST_PORT do .env se definido (padrão 8080)
NGINX_HOST_PORT="$(grep -E '^NGINX_HOST_PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"' || true)"
NGINX_HOST_PORT="${NGINX_HOST_PORT:-8080}"

if docker info >/dev/null 2>&1; then
    DOCKER_COMPOSE=(docker compose)
else
    DOCKER_COMPOSE=(sudo docker compose)
fi

echo "==> [1/6] Subindo containers (container nginx em 127.0.0.1:${NGINX_HOST_PORT})..."
"${DOCKER_COMPOSE[@]}" up -d --build

for _ in $(seq 1 20); do
    if curl -sS -o /dev/null --max-time 2 "http://127.0.0.1:${NGINX_HOST_PORT}/api/health/" 2>/dev/null; then
        break
    fi
    sleep 1
done

echo "==> [2/6] Instalando nginx e certbot na VM..."
sudo DEBIAN_FRONTEND=noninteractive apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y nginx certbot python3-certbot-nginx

if command -v ufw >/dev/null 2>&1 && sudo ufw status | grep -q "Status: active"; then
    sudo ufw allow 'Nginx Full' >/dev/null || true
fi

echo "==> [3/6] Configurando proxy reverso no nginx da VM para ${DOMAIN}..."
SITE_AVAIL="/etc/nginx/sites-available/${SITE_NAME}"
SITE_ENAB="/etc/nginx/sites-enabled/${SITE_NAME}"

if [[ ! -f "$SITE_AVAIL" ]] || ! grep -q "managed by Certbot" "$SITE_AVAIL" || ! grep -q "$DOMAIN" "$SITE_AVAIL"; then
    sudo tee "$SITE_AVAIL" >/dev/null <<EOF
server {
    listen 80;
    server_name ${DOMAIN};
    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:${NGINX_HOST_PORT};
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF
fi

sudo ln -sf "$SITE_AVAIL" "$SITE_ENAB"
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

echo "==> [4/6] Emitindo e aplicando certificado HTTPS com Certbot..."
CERTBOT_ARGS=(
    --nginx
    -d "$DOMAIN"
    --non-interactive
    --agree-tos
    --no-eff-email
    --redirect
    --keep-until-expiring
)
if [[ -n "$EMAIL" ]]; then
    CERTBOT_ARGS+=(--email "$EMAIL")
else
    CERTBOT_ARGS+=(--register-unsafely-without-email)
fi
sudo certbot "${CERTBOT_ARGS[@]}"

echo "==> [5/6] Atualizando .env (ALLOWED_HOSTS, CSRF_TRUSTED_ORIGINS, USE_HTTPS=True) e recriando containers..."
python3 - "$DOMAIN" <<'PYEOF'
from pathlib import Path
import sys

domain = sys.argv[1]
env_path = Path('.env')
raw_lines = env_path.read_text(encoding='utf-8').splitlines()


def merge_csv(existing: str, item: str) -> str:
    cleaned = existing.strip().strip('"').strip("'")
    parts = [p.strip() for p in cleaned.split(',') if p.strip()]
    if item not in parts:
        parts.append(item)
    return ','.join(parts)


seen: set[str] = set()
out: list[str] = []

for line in raw_lines:
    stripped = line.strip()
    if not stripped or stripped.startswith('#') or '=' not in line:
        out.append(line)
        continue
    key, value = line.split('=', 1)
    key_clean = key.strip()
    if key_clean == 'ALLOWED_HOSTS':
        out.append(f'ALLOWED_HOSTS={merge_csv(value, domain)}')
        seen.add('ALLOWED_HOSTS')
    elif key_clean == 'CSRF_TRUSTED_ORIGINS':
        out.append(f'CSRF_TRUSTED_ORIGINS={merge_csv(value, f"https://{domain}")}')
        seen.add('CSRF_TRUSTED_ORIGINS')
    elif key_clean == 'USE_HTTPS':
        out.append('USE_HTTPS=True')
        seen.add('USE_HTTPS')
    else:
        out.append(line)

if 'ALLOWED_HOSTS' not in seen:
    out.append(f'ALLOWED_HOSTS={domain}')
if 'CSRF_TRUSTED_ORIGINS' not in seen:
    out.append(f'CSRF_TRUSTED_ORIGINS=https://{domain}')
if 'USE_HTTPS' not in seen:
    out.append('USE_HTTPS=True')

env_path.write_text('\n'.join(out) + '\n', encoding='utf-8')
PYEOF

"${DOCKER_COMPOSE[@]}" up -d --build

echo "==> [6/6] Verificando redirecionamento, HTTPS, certbot e Django check --deploy..."
sleep 3

echo "--- Redirecionamento HTTP -> HTTPS ---"
curl -sS -I "http://${DOMAIN}" | head -n 5 || true

echo "--- Resposta HTTPS (/api/docs/) ---"
curl -sS -I "https://${DOMAIN}/api/docs/" | head -n 5 || true

echo "--- Timer de renovação automática ---"
systemctl list-timers certbot.timer --no-pager || true

echo "--- Teste de renovação (dry-run) ---"
sudo certbot renew --dry-run || true

echo "--- Django check --deploy ---"
"${DOCKER_COMPOSE[@]}" exec -T web python manage.py check --deploy || true

echo ""
echo "HTTPS configurado com sucesso!"
echo "  - API Docs: https://${DOMAIN}/api/docs/"
echo "  - Health:   https://${DOMAIN}/api/health/"
echo "  - Admin:    https://${DOMAIN}/admin/"
