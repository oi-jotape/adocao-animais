# Backend — Adoção de Animais (Django REST Framework)

API REST completa para o projeto **Adoção de Animais**, pronta para desenvolvimento local (SQLite) e produção (Docker Compose + PostgreSQL + Gunicorn + Nginx + HTTPS/Certbot).

## Desenvolvimento local (SQLite)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

python manage.py migrate
python manage.py popular_dados
python manage.py runserver
```

Endereços locais:
- API: `http://127.0.0.1:8000/api/`
- Documentação interativa (Swagger): `http://127.0.0.1:8000/api/docs/`
- Healthcheck: `http://127.0.0.1:8000/api/health/`
- Django Admin: `http://127.0.0.1:8000/admin/`

## Testes automatizados

```bash
python manage.py test
```

Validação ponta a ponta com servidor rodando:

```bash
python testar_api.py http://127.0.0.1:8000
```

## Produção (VM Linux com Docker Compose + Nginx + HTTPS)

1. Copie `.env.example` para `.env` e preencha `SECRET_KEY`, credenciais do PostgreSQL, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` e `CSRF_TRUSTED_ORIGINS`:
   ```bash
   cd backend
   cp .env.example .env
   python3 -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
   ```
2. Suba os containers:
   ```bash
   docker compose up -d --build
   ```
3. Popule os dados iniciais (com as 15 fotos de animais + 3 fotos das histórias em `seed_images/`):
   ```bash
   docker compose exec web python manage.py popular_dados
   ```
4. Configure o proxy reverso Nginx da VM e o certificado HTTPS (Let's Encrypt) em um comando:
   ```bash
   bash configurar_https.sh seu-dominio.brazilsouth.cloudapp.azure.com seu@email.com
   ```
5. Para atualizar após novos commits:
   ```bash
   git pull
   docker compose up -d --build
   ```
