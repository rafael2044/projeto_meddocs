# CBI MedDocs — Frontend

Interface Next.js para acesso à API e administração das unidades. A API centraliza a autenticação e seleciona o banco operacional conforme a unidade ativa da sessão.

## Navegação

- **Administração de unidades** em `/administracao/unidades`, com cadastro, teste de conexão, preparação de tabelas e gestão de acessos.
- **Estoque → Pedidos de Materiais**, com filtro de produtos por materiais ou medicamentos no novo pedido.
- **Farmácia → Dispensação** e **Tratamentos Ativos**, com acompanhamento das prescrições e acesso à carta de antimicrobiano.
- **Cadastros da Unidade → Faturamento**, com páginas de Categorias de Despesa, Tipos de Material, Centros de Custo e Outros Beneficiários.

Os menus e as ações disponíveis dependem das permissões do usuário na unidade.

## Instalação em produção

Use Node.js 22 e npm em um servidor com proxy reverso HTTPS. Execute na raiz deste repositório:

```bash
cp .env.local.example .env.local
npm ci
```

Edite `.env.local` antes de compilar:

| Variável | Valor em produção |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Origem pública HTTPS da API, como `https://api.meddocs.example.com`, sem `/api/v1`. |
| `NEXT_PUBLIC_APP_NAME` | Nome exibido na interface. |
| `NEXT_PUBLIC_CLINIC_NAME`, `NEXT_PUBLIC_CLINIC_ADDRESS`, `NEXT_PUBLIC_CLINIC_CNPJ`, `NEXT_PUBLIC_CIDADE_UF` | Dados públicos usados como padrão em telas e documentos. Revise os valores para a instalação. |

As variáveis `NEXT_PUBLIC_*` entram no código entregue ao navegador. Use apenas informações públicas e refaça o build sempre que alterá-las.

```bash
npm run build
npm start
```

Mantenha o processo sob um supervisor como systemd. Publique a origem do site em HTTPS e encaminhe as requisições ao Next.js na porta 3000. Restrinja o acesso direto à porta interna. No backend, configure `FRONT_END_URL` com essa origem exata e `AUTH_COOKIE_SECURE=true`. Prefira subdomínios do mesmo domínio, por exemplo `meddocs.example.com` e `api.meddocs.example.com`, para facilitar o uso do cookie de sessão.

## Criar o banco de cada unidade

1. Siga a seção **Criar o banco de cada unidade** do README do backend para criar um banco PostgreSQL e um usuário dedicado.
2. Com a API e o frontend disponíveis, entre com o SUPERADMIN criado no backend e abra **Administrar unidades** em `/administracao/unidades`.
3. Cadastre a unidade como inativa com a URL PostgreSQL e a senha no campo separado. Teste a conexão e use **Preparar tabelas**.
4. Ative a unidade, conceda o vínculo de acesso e valide o login e a seleção dessa unidade.

Configure a URL pública da API no frontend e informe as credenciais PostgreSQL apenas no backend ou no formulário administrativo autorizado.

Versione `.env.local.example` e mantenha `.env.local` fora do Git.

## Desenvolvimento local

```bash
cp .env.local.example .env.local
npm ci
npm run dev
```

Com a API local na porta 8000, abra `http://localhost:3000`. Se usar outra origem, ajuste `NEXT_PUBLIC_API_URL` no frontend e `FRONT_END_URL` no backend. Para verificar o lint, execute `npm run lint`.
