# Deploy da consola na homologação

A consola corre no droplet da hml, ao lado do backend, e só existe em hml. Não há deploy em produção.

| Peça                | Onde                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Container `console` | `/opt/toprontocarga/console` (projeto Compose `toprontocarga-console`), na rede `toprontocarga-hml_default` do backend |
| Domínio             | `consola.hml.toprontocarga.com`, servido pelo Caddy do backend com `basic_auth`                                        |
| Site do Caddy       | `/opt/toprontocarga/caddy/sites/console.caddy`, instalado pelo `deploy.sh`                                             |
| Utilizadores        | `/opt/toprontocarga/caddy/console-users.caddy`, criado à mão                                                           |
| Imagem              | `ghcr.io/toprontocarga/toprontocarga-integration-console`, construída pelo GitHub Actions em cada push em `develop`    |

## Preparação (uma vez)

Pré-requisitos:

- O `Caddyfile` do backend com a linha `import /etc/caddy/sites/*.caddy`, já em hml.
- O admin de serviço criado em hml com `npm run db:create-admin` (ver o `prisma/create-admin.ts` do backend).

Passos:

1. **DNS**: registo A `consola.hml` → IP do droplet, na Namecheap.
2. **Secrets do repositório** (GitHub → Settings → Secrets → Actions): `HML_SSH_HOST`, `HML_SSH_PRIVATE_KEY` e `HML_SSH_KNOWN_HOSTS`, com os mesmos valores do repositório do backend.
3. **2FA do admin de serviço**: no primeiro login, configurar o TOTP (`admin/auth/login`, depois `admin/auth/2fa/setup` com `method: "TOTP"`, depois `admin/auth/2fa/setup/confirm`) e guardar o segredo base32. Este segredo vai para o `.env` da consola e para o cofre de passwords da equipa, nunca para o repositório.
4. **`.env` da consola**, no servidor, como utilizador `deploy`:

   ```bash
   mkdir -p /opt/toprontocarga/console && cd /opt/toprontocarga/console
   umask 077
   cat > .env <<'EOF'
   CONSOLE_ADMIN_EMAIL=...
   CONSOLE_ADMIN_PASSWORD=...
   CONSOLE_ADMIN_TOTP_SECRET=...
   EOF
   ```

   Os URLs das APIs (`http://admin-api:3005` e os outros) estão no `compose.yml`.

5. **Utilizadores do `basic_auth`**, uma linha por pessoa da equipa:

   ```bash
   cd /opt/toprontocarga
   docker compose exec caddy caddy hash-password   # pede a password, sem a deixar no histórico
   # cola o hash numa linha "nome hash"
   umask 077 && nano caddy/console-users.caddy
   ```

   Exemplo de linha: `equipa-cliente $2a$14$...`. Para tirar o acesso a alguém, apaga a linha e corre `docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile`.

6. **Primeiro deploy**: push em `develop`, ou "Run workflow" no workflow Deploy com uma tag já publicada.

## O que o deploy faz

1. Puxa a imagem e arranca a consola, esperando pelo healthcheck (`/api/health`).
2. Copia o `console.caddy` para `caddy/sites/` e recarrega o Caddy.
3. Se o Caddy recusar o site, repõe o anterior, para não estragar o próximo deploy do backend.

A consola valida o env no arranque e termina se algum URL de API apontar para produção ou faltar um segredo. Nesse caso o `--wait` falha e o deploy pára com os logs.

## Rollback

```bash
cd /opt/toprontocarga/console
bash deploy.sh sha-1a2b3c4
```

Também se pode usar o workflow Deploy em Actions, com a tag pretendida.
