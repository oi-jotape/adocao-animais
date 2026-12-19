# Adoção de Animais

Plataforma web e API REST para divulgação de animais de um abrigo, gestão de pedidos de adoção com fluxo completo de aprovação e publicação de histórias de adoção.

## Endereços publicados

- **API (serviço):** https://adocao.duckdns.org/api/
- **Documentação Swagger:** https://adocao.duckdns.org/api/docs/
- **Admin Django:** https://adocao.duckdns.org/admin/
- **Aplicação Web (cliente):** https://adocao-animais-rho.vercel.app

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
frontend/    # App React (Vite + React Router + Material UI)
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

## Como rodar o frontend localmente

```bash
cd frontend
npm install
npm run dev
```

Por padrão o cliente aponta para `http://127.0.0.1:8000/api`. Para apontar para outra URL, crie um arquivo `frontend/.env` baseado em `frontend/.env.example` definindo `VITE_API_URL`.

Acesse `http://127.0.0.1:5173/`.

## Como publicar o frontend na Vercel

1. Importe este repositório na Vercel e configure **Root Directory** como `frontend`.
2. Em **Environment Variables**, defina `VITE_API_URL` com o endereço HTTPS da API (ex.: `https://seu-dominio/api`).
3. O arquivo `frontend/vercel.json` já redireciona todas as rotas do React Router para `/index.html`, garantindo recarregamento sem erro 404.
4. No servidor do backend, inclua o domínio publicado da Vercel em `CORS_ALLOWED_ORIGINS` no `.env`.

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
