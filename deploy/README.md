# Deploy da consola na homologação

A consola corre no droplet da hml, ao lado do backend, e só existe em hml. Não há deploy em produção.

| Peça                | Onde                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Container `console` | `/opt/toprontocarga/console` (projeto Compose `toprontocarga-console`), na rede `toprontocarga-hml_default` do backend |
| Domínio             | `consola.hml.toprontocarga.com`, servido pelo Caddy do backend                                                         |
| Site do Caddy       | `/opt/toprontocarga/caddy/sites/console.caddy`, instalado pelo `deploy.sh`                                             |
| Utilizadores        | `CONSOLE_USERS` no `.env` da consola (login da própria consola, sessão de 12 h)                                        |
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
   CONSOLE_USERS=...
   CONSOLE_SESSION_SECRET=...
   EOF
   ```

   Os URLs das APIs (`http://admin-api:3005` e os outros) estão no `compose.yml`.

5. **Utilizadores da consola** (`CONSOLE_USERS`): pares `utilizador:hash` separados por vírgulas, um por equipa (`equipa-cliente`, `equipa-motorista`, `backend`). O hash gera-se com `pnpm hash-password` numa cópia do repositório, ou no próprio container da consola, sem a senha ficar no histórico:

   ```bash
   read -rs SENHA && printf '%s' "$SENHA" | docker exec -i toprontocarga-console-console-1 node -e '
     const { randomBytes, scrypt } = require("node:crypto");
     let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () => {
       const salt = randomBytes(16);
       scrypt(s.normalize("NFKC"), salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
         (e, k) => console.log(`scrypt.${salt.toString("base64url")}.${k.toString("base64url")}`));
     });'; unset SENHA
   ```

   `CONSOLE_SESSION_SECRET` assina o cookie da sessão: `openssl rand -hex 32`. Mudá-lo termina todas as sessões.

   Para tirar o acesso a alguém, retira o par de `CONSOLE_USERS`; para mudar a senha, troca o hash. Em ambos os casos corre `docker compose -f compose.yml up -d` na pasta da consola: as sessões abertas com a senha antiga deixam de valer. Ao fim de 5 senhas erradas, o utilizador fica bloqueado 15 minutos nesse endereço.

6. **Primeiro deploy**: push em `develop`, ou "Run workflow" no workflow Deploy com uma tag já publicada.

## O que o deploy faz

1. Puxa a imagem e arranca a consola, esperando pelo healthcheck (`/api/health`).
2. Copia o `console.caddy` para `caddy/sites/` e recarrega o Caddy.
3. Se o Caddy recusar o site, repõe o anterior, para não estragar o próximo deploy do backend.

A consola valida o env no arranque e termina se algum URL de API apontar para produção ou faltar um segredo (incluindo `CONSOLE_USERS` e `CONSOLE_SESSION_SECRET`). Nesse caso o `--wait` falha e o deploy pára com os logs.

Cada login, saída e alteração enviada ao backend fica no log da consola com o utilizador (`level: "audit"`): `docker compose -f compose.yml logs console | grep audit`.

## Rollback

```bash
cd /opt/toprontocarga/console
bash deploy.sh sha-1a2b3c4
```

Também se pode usar o workflow Deploy em Actions, com a tag pretendida.
