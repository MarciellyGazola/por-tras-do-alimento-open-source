# Por Trás do Alimento

Sistema web de gestão de inspeção sanitária de alimentos: cadastro de estabelecimentos, inspeções, não conformidades, planos de ação, relatórios e acompanhamento de prazos.

## Edição pública sanitizada

Este repositório é a edição pública open source do projeto, publicada em dezembro de 2026. Ele contém apenas código-fonte, testes, esquema de banco de dados e dados demonstrativos fictícios.

Não contém dados de clientes ou estabelecimentos, preços comerciais, backups, documentos internos, contatos pessoais nem credenciais. Seeds e bases de conhecimento proprietárias foram omitidos; configure sua própria instância.

## Estrutura

- `app/` — aplicação React + TypeScript + Vite, com testes.
- `supabase/migrations/` — migrações de esquema (PostgreSQL/Supabase, RLS).
- `.github/` — integração contínua e Dependabot.

## Desenvolvimento

```bash
cd app
npm install
cp .env.example .env
npm run dev
```

Preencha `.env` com as credenciais da sua própria instância do Supabase. Nunca versione arquivos `.env` reais nem chaves `service_role`.

## Licença

Distribuído sob a licença MIT. Veja o arquivo `LICENSE`.

Mantenedora: Marcielly Borba Gazola.
