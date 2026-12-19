# Adoção de Animais

Plataforma web e API REST para divulgação de animais de um abrigo, gestão de pedidos de adoção com fluxo completo de aprovação e publicação de histórias de adoção.

## Endereços publicados

> Preencha após o deploy na VM Azure e na Vercel:

- **API (serviço):** `https://<seu-dominio>/api/`
- **Documentação Swagger:** `https://<seu-dominio>/api/docs/`
- **Admin Django:** `https://<seu-dominio>/admin/`
- **Aplicação Web (cliente):** `https://<seu-frontend>.vercel.app`

## Credenciais de teste (geradas por `popular_dados`)

| Perfil | E-mail (`username`) | Senha |
|--------|---------------------|-------|
| Administrador (`is_staff=True`) | `admin@abrigopatas.com` | `Admin@2026` |
| Adotante 1 (possui pedido aprovado sem história — pronto para testar D4) | `maria@email.com` | `Adotante@2026` |
| Adotante 2 | `joao@email.com` | `Adotante@2026` |
| Adotante 3 | `ana@email.com` | `Adotante@2026` |
| Adotante 4 | `carlos@email.com` | `Adotante@2026` |

## Estrutura do repositório

```
backend/     # API Django REST Framework + Docker/Nginx/Certbot para produção
frontend/    # App React (Vite) — próxima etapa
README.md
```

## Como rodar o backend localmente

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py popular_dados
python manage.py runserver
```

Acesse `http://127.0.0.1:8000/api/docs/` para explorar a API pelo Swagger.

## Como publicar o backend em produção (VM Linux / Azure)

1. Libere as portas **80** e **443** no grupo de segurança de rede da VM e configure o nome DNS (Azure DNS ou DuckDNS).
2. No diretório `backend/`, crie o `.env` a partir de `.env.example` com uma `SECRET_KEY` aleatória, senha forte do PostgreSQL e os domínios corretos (`ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`).
3. Suba a stack e popule o banco:
   ```bash
   cd backend
   docker compose up -d --build
   docker compose exec web python manage.py popular_dados
   ```
4. Ative Nginx + HTTPS (Certbot):
   ```bash
   bash configurar_https.sh seu-dominio.brazilsouth.cloudapp.azure.com seu@email.com
   ```
5. Valide o serviço publicado com o script de smoke test:
   ```bash
   python3 testar_api.py https://seu-dominio.brazilsouth.cloudapp.azure.com
   ```
