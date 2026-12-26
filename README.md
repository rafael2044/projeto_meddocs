# CBI MedDocs — Sistema de Gestão Clínica e Hospitalar

Plataforma completa de gestão clínica, ambulatorial, internação, estoque/farmácia e financeiro, composta por:

- **Backend (`API/`):** Django 5.2 + Django REST Framework + SimpleJWT (`refresh_token` em cookie `HttpOnly`) + Uvicorn + WhiteNoise + drf-spectacular (Swagger/OpenAPI).
- **Frontend (`FrontEnd/`):** Next.js 16.4 (App Router / Turbopack) + React 19 + Chakra UI v3 + `next-themes` + presets centralizados de cores (`config/themePresets.ts`) e fontes (`config/fontPresets.ts`).

---

## Estrutura do Projeto

```text
cbi_meddocs_api_django/
├── API/                  # Backend Django REST
│   ├── apps/             # core, accounts, assistencial, estoque, internacao, financeiro
│   ├── config/           # settings.py, urls.py, asgi.py, wsgi.py
│   ├── requirements.txt
│   └── manage.py
├── FrontEnd/             # Frontend Next.js + Chakra UI v3
│   ├── app/              # Rotas (App Router)
│   ├── components/       # Componentes e modais por domínio
│   ├── config/           # themePresets.ts, fontPresets.ts, chakraTheme.ts, navigation.ts
│   ├── services/         # Cliente Axios (access_token em memória + cookie HttpOnly)
│   └── types/            # Tipagens TypeScript organizadas por domínio
└── README.md
```

---

## Pré-requisitos para Produção

- **Python** 3.12+ (recomendado 3.12–3.14)
- **Node.js** 20 LTS ou superior + `npm`
- **PostgreSQL** 15+ (recomendado para produção)
- **Proxy Reverso com HTTPS** (Nginx, Caddy ou Cloudflare)

---

## 1. Subindo o Backend (`API/`) em Produção

### 1.1. Criar ambiente virtual e instalar dependências

**Linux:**
```bash
cd API
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
pip install gunicorn   # recomendado no Linux para gerenciar workers Uvicorn
```

**Windows (PowerShell):**
```powershell
cd API
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
```

### 1.2. Configurar o arquivo `API/.env`

Crie `API/.env` com valores seguros de produção:

```env
PROJECT_NAME=MedDocs
DEBUG=False

# Gere uma chave forte (50+ caracteres):
# python -c "import secrets; print(secrets.token_urlsafe(50))"
SECRET_KEY=SUBSTITUA_POR_CHAVE_ALEATORIA_FORTE_COM_50_OU_MAIS_CARACTERES

# Domínios/IPs permitidos na API (separados por vírgula)
ALLOWED_HOSTS=api.seudominio.com.br,localhost,127.0.0.1

# URL exata do Frontend (CORS + envio de cookies HttpOnly)
FRONT_END_URL=https://app.seudominio.com.br

# Banco de dados PostgreSQL
DATABASE_URL=postgresql://usuario:senha@127.0.0.1:5432/meddocs
DB_CONN_MAX_AGE=60

# JWT e Cookie HttpOnly de Refresh Token
ACCESS_TOKEN_EXPIRE_MINUTES=120
REFRESH_TOKEN_EXPIRE_DAYS=7
REFRESH_COOKIE_NAME=meddocs_refresh_token
REFRESH_COOKIE_SECURE=True
# Use "Lax" quando API e Frontend compartilham o mesmo domínio raiz (ex: api.clinica.com e app.clinica.com)
# Use "None" se estiverem em domínios completamente diferentes (exige HTTPS / Secure=True)
REFRESH_COOKIE_SAMESITE=Lax
REFRESH_COOKIE_PATH=/api/v1/auth/

# Chave Fernet para criptografia de credenciais SMTP/WhatsApp:
# python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
ENCRYPTION_KEY=SUBSTITUA_POR_CHAVE_FERNET

# Segurança HTTPS (ativada automaticamente quando DEBUG=False)
SECURE_SSL_REDIRECT=True
SECURE_HSTS_SECONDS=31536000
```

> **Testando produção localmente sem HTTPS (`http://localhost`):** defina temporariamente `SECURE_SSL_REDIRECT=False` e `REFRESH_COOKIE_SECURE=False` no `API/.env`.

### 1.3. Banco de dados, dados iniciais e arquivos estáticos

```bash
# Aplicar migrações
python manage.py migrate

# Popular cargos, permissões (320 permissões) e dados base (idempotente)
python manage.py seed_initial_data

# Coletar arquivos estáticos (/admin e Swagger) servidos pelo WhiteNoise
python manage.py collectstatic --noinput

# Validar configurações de segurança de produção
python manage.py check --deploy
```

### 1.4. Iniciar o servidor com Uvicorn

**Windows (PowerShell):**
```powershell
.\.venv\Scripts\uvicorn.exe config.asgi:application --host 0.0.0.0 --port 8000 --workers 4 --proxy-headers --forwarded-allow-ips="*"
```

**Linux (Uvicorn direto):**
```bash
.venv/bin/uvicorn config.asgi:application --host 0.0.0.0 --port 8000 --workers 4 --proxy-headers --forwarded-allow-ips="*"
```

**Linux (Recomendado — Gunicorn gerenciando workers Uvicorn):**
```bash
.venv/bin/gunicorn config.asgi:application -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000 --workers 4 --forwarded-allow-ips="*"
```

#### Exemplo de serviço `systemd` (Linux — `/etc/systemd/system/meddocs-api.service`)

```ini
[Unit]
Description=MedDocs Django ASGI API
After=network.target postgresql.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/srv/meddocs/API
EnvironmentFile=/srv/meddocs/API/.env
ExecStart=/srv/meddocs/API/.venv/bin/gunicorn config.asgi:application \
  -k uvicorn.workers.UvicornWorker \
  --bind 127.0.0.1:8000 \
  --workers 4 \
  --forwarded-allow-ips="*"
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now meddocs-api
```

---

## 2. Subindo o Frontend (`FrontEnd/`) em Produção

### 2.1. Configurar `FrontEnd/.env.local`

```env
NEXT_PUBLIC_API_URL=https://api.seudominio.com.br
NEXT_PUBLIC_APP_NAME=MedDocs

# Personalização opcional de tema e fonte (1 linha):
# Temas: azul | teal | verde | indigo | grafite
NEXT_PUBLIC_THEME=azul
# Fontes: geist | inter | plusJakarta | roboto | dmSans | nunito
NEXT_PUBLIC_FONT=geist
```

### 2.2. Instalar dependências, compilar e iniciar

```bash
cd FrontEnd
npm ci
npm run build
npm run start
```

Por padrão, o Next.js sobe na porta **3000** (`0.0.0.0:3000`).

#### Rodando com PM2 (recomendado para manter o Frontend ativo)

```bash
npm install -g pm2
cd FrontEnd
pm2 start npm --name "meddocs-frontend" -- run start
pm2 save
pm2 startup
```

---

## 3. Exemplo de Proxy Reverso com Nginx (HTTPS)

Exemplo servindo `app.seudominio.com.br` (Next.js) e `api.seudominio.com.br` (Django/Uvicorn):

```nginx
# API Django (Uvicorn)
server {
    listen 443 ssl http2;
    server_name api.seudominio.com.br;

    ssl_certificate     /etc/letsencrypt/live/api.seudominio.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.seudominio.com.br/privkey.pem;

    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Frontend Next.js
server {
    listen 443 ssl http2;
    server_name app.seudominio.com.br;

    ssl_certificate     /etc/letsencrypt/live/app.seudominio.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.seudominio.com.br/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 4. Checklist de Atualização (Redeploy)

Sempre que publicar uma nova versão em produção:

1. **Backend (`API/`):**
   ```bash
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py seed_initial_data
   python manage.py collectstatic --noinput
   # Reiniciar o serviço Uvicorn/Gunicorn
   ```
2. **Frontend (`FrontEnd/`):**
   ```bash
   npm ci
   npm run build
   # Reiniciar o processo Next.js (ex: pm2 restart meddocs-frontend)
   ```

---

## 5. Comandos Úteis de Desenvolvimento e Validação

| Tarefa | Comando |
| :--- | :--- |
| Rodar testes da API | `cd API && .\.venv\Scripts\pytest.exe` (ou `.venv/bin/pytest`) |
| Checagem de produção Django | `cd API && python manage.py check --deploy` |
| Criar superusuário admin | `cd API && python manage.py createsuperuser` |
| Checar tipagem do Frontend | `cd FrontEnd && npx tsc --noEmit` |
| Build de produção do Frontend | `cd FrontEnd && npm run build` |
| Documentação Swagger da API | `https://api.seudominio.com.br/api/docs/` |

## 6. Múltiplos cargos por usuário

No cadastro de usuários, selecione os cargos vinculados e um cargo principal. O login inicia no principal. Quando há mais de um vínculo, o menu do usuário no header oferece **Trocar cargo**, acima de **Minha conta**.

O cargo ativo pertence à sessão: trocar em um dispositivo não muda as sessões dos outros dispositivos. Somente as permissões do cargo ativo concedem acesso; negações diretas continuam restringindo o usuário. Os demais cargos e permissões diretas de concessão não ampliam esse acesso. As trocas e os registros já auditados identificam o usuário e seu cargo ativo.

A API recebe `roles_ids` e `role_id` (principal) no cadastro. `POST /api/v1/auth/trocar-cargo/` recebe `role_id` e devolve a sessão atualizada, renovando o cookie `HttpOnly`. A resposta de autenticação identifica o cargo ativo em `user.role_id`, o principal em `user.role_principal_id` e os vínculos em `user.roles`. Tokens anteriores à troca são invalidados naquela sessão. Alterações administrativas nos vínculos revogam as sessões do usuário.

Execute as migrações ao atualizar. O cargo existente é preservado como principal; sessões anteriores a esta implementação precisam de novo login.

Teste das requisições em andamento durante a troca: `cd FrontEnd` e `node --test tests/authSession.test.cjs`.
