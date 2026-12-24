# Consola de integração — TOPRONTO Carga

Ferramenta interna para as equipas das apps de cliente e de motorista enquanto integram com o backend (`toprontocarga-backend`). Só existe em homologação (`consola.hml.toprontocarga.com`, atrás de `basic_auth`). O plano está em [`docs/plano-repositorio-consola-integracao.md`](docs/plano-repositorio-consola-integracao.md).

A consola não tem lógica de negócio. Chama, a partir do servidor, as mesmas rotas que as apps e o backoffice usam, como:

- uma conta admin de serviço (`SUPER_ADMIN` com 2FA por TOTP, código gerado a partir do segredo no env);
- personas de teste de cliente e de motorista (a partir da F4).

Os tokens nunca chegam ao browser. A consola recusa arrancar se algum URL de API apontar para produção.

## Antes de escrever código

Lê o [`SKILL.md`](SKILL.md) e a reference da área em [`references/`](references/). O estilo visual está em [`style-guide.md`](style-guide.md).

## Trabalhar localmente

Requisitos: Node 22 ou mais recente e pnpm 11 (`corepack enable` ou `npm i -g pnpm@11.9.0`).

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Há duas formas de correr:

- **Contra o backend local**: as 4 APIs nas portas 3002 a 3005 e um admin com TOTP configurado. Cria o admin com `npm run db:create-admin` no backend e configura o TOTP no primeiro login.
- **Sem backend**: `API_MOCKING=enabled` no `.env.local`. Os handlers MSW de `tests/mocks/` respondem às chamadas.

## Scripts

| Script                                             | O quê                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`                                         | Servidor de desenvolvimento                                                    |
| `pnpm build`                                       | Build de produção (`standalone`); sem segredos, usa `SKIP_ENV_VALIDATION=true` |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | Qualidade                                                                      |
| `pnpm test`, `pnpm test:coverage`                  | Vitest + Testing Library + MSW                                                 |
| `pnpm test:e2e`                                    | Playwright, com o backend simulado pelo MSW                                    |

## Deploy

Push em `develop` → CI → imagem no GHCR → deploy no droplet da hml. Ver [`deploy/README.md`](deploy/README.md).
