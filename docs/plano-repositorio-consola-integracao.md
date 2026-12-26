# Plano — novo repositório da consola de integração (Next.js)

> Data: 2026-12-24 · Repositório: `toprontocarga-integration-console`.
> Para quem: as equipas das apps de cliente (`toprontocarga-client`) e de motorista (`toprontocarga-driver`), enquanto integram com o backend.
> Backend: continua a ser o `toprontocarga-backend`. O que falta lá está em `docs/plano-backend-consola-integracao.md` desse repositório, referido abaixo como "plano do backend".
> Padrões obrigatórios: o skill `nextjs-standards` (`SKILL.md`) e as references de `toprontocarga-enterprise/references/`.
> Design: os ecrãs do portal da empresa (EM-01, EM-04, EM-13) servem só de referência visual (marca, cores, tipografia, layout com menu lateral). O portal da empresa fica para mais tarde.

---

## 1. O que a consola faz

| Para quem           | O quê                                                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ambas as equipas    | Ver os SMS e emails enviados (códigos de registo, login, recuperação e entrega); encontrar a sua conta de teste e ver o estado (KYC, carteira, motorista, veículos, fretes)                       |
| Equipa do cliente   | Aprovar o KYC; confirmar ou falhar carregamentos; ter um **motorista simulado** que aceita o frete, faz avançar os estados, envia GPS, responde no chat e avalia                                  |
| Equipa do motorista | Aprovar documentos e veículo; ter um **cliente simulado** que cria fretes junto à posição do motorista, mostra o código de entrega, confirma a receção e avalia; aprovar ou simular levantamentos |
| Ambas               | Responder no suporte, mudar o estado de disputas, ver incidentes e o chat de um frete, mudar configurações operacionais                                                                           |

A consola **não tem lógica de negócio**. Chama as mesmas rotas que as apps e o backoffice usam, para que os estados que as apps veem sejam reais.

## 2. Acesso

- **Quem usa a consola é a equipa, não utilizadores finais.** Há um utilizador por equipa (`equipa-cliente`, `equipa-motorista`, `backend`), definidos no env (`CONSOLE_USERS`), sem base de dados.
- **O domínio de hml é público e a consola tem poderes de admin**, por isso o URL não pode ficar aberto. Proteção: ecrã de login da própria consola, com sessão num cookie assinado (12 h) e bloqueio após tentativas falhadas. Até 2026-12-25 era `basic_auth` no Caddy; passou a login para não aparecer o pedido do navegador e para os logs dizerem quem fez cada alteração.
- **Por trás, o servidor da consola age com três identidades:**
  - uma **conta admin de serviço** `SUPER_ADMIN`: entra com 2FA por TOTP e gera o código sozinho a partir do segredo no env;
  - **personas de teste de cliente**, com tokens emitidos pelo `admin/dev/personas/:id/tokens`;
  - **personas de teste de motorista**, da mesma forma.
- **Os tokens ficam só no servidor.** O browser nunca os vê.
- **A consola recusa arrancar se algum URL de API apontar para produção.** O `env.ts` valida-o no arranque.

## 3. Padrões: o que se copia para o repositório novo

No primeiro commit entram:

- `SKILL.md` e `references/`: cópia do enterprise, sem alterações.
- `style-guide.md`.
- `AGENTS.md`:
  - o bloco gerado pelo `next dev`;
  - uma linha que manda ler o `SKILL.md` e a reference da área antes de escrever código.

Regras do skill que guiam o plano:

- Server Components por defeito; `"use client"` só no mínimo interativo.
- Organização feature-first.
- TypeScript estrito, sem `any`.
- Zod em todas as fronteiras: formulários, env e respostas das APIs.
- Server Actions devolvem `{ data } | { error }`.
- `error.tsx` e `loading.tsx` nos segmentos críticos.
- Código em inglês; texto de UI em português.
- Componentes não triviais divididos em `.tsx`, `.types.ts` e `.styles.ts`.
- SOLID, com inversão de dependências nos serviços externos (APIs, mapa).

## 4. Stack

| Área              | Escolha                                                                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework         | Next.js 16 (App Router), React 19, TypeScript `strict`                                                                                             |
| UI                | Tailwind 4, shadcn/ui, `cva` + `cn()`, `next/font`, `next/image`, `sonner`; tokens tirados do design (verde da marca, tipografia, raios, logótipo) |
| Formulários       | React Hook Form + Zod + Server Actions                                                                                                             |
| Estado            | React Query (polling da caixa de saída, das ofertas e do estado do frete); Zustand (sessão do simulador ativo, preferências de UI)                 |
| Mapa              | Leaflet atrás de uma interface em `lib/map`, como no enterprise                                                                                    |
| TOTP              | `otplib` (código do admin de serviço, só no servidor)                                                                                              |
| Env               | `@t3-oss/env-nextjs`                                                                                                                               |
| Testes            | Vitest + Testing Library + MSW; Playwright                                                                                                         |
| Qualidade         | ESLint, Prettier, Husky + lint-staged, commitlint                                                                                                  |
| Gestor de pacotes | pnpm                                                                                                                                               |

## 5. Camada de dados

As references usam `db` (Prisma). Aqui a fonte são as APIs do backend, chamadas sempre a partir do servidor:

- **`src/lib/api/`** é o único sítio que fala HTTP.
  - `http-client.ts`: `fetch` com timeout, leitura do envelope `{ message, data }`, erros tipados e mensagens em português num só sítio.
  - `admin-client.ts`: sessão do admin de serviço (login, verificação TOTP, refresh antes dos 10 minutos).
  - `persona-client.ts`: pede e guarda em memória os tokens de cada persona, e renova-os quando expiram. Chama o customer-api ou o driver-api conforme o papel.
- **Leitura**: `page.tsx` → `features/<f>/queries/get-*.ts` → `lib/api`, com a resposta validada pelo schema Zod da feature.
- **Mutação**: Server Action em `features/<f>/actions/*.ts` → `lib/api` → `revalidatePath`.
- **Polling**: React Query no cliente chama Route Handlers em `app/api/*`, que reencaminham para o backend. Valores: caixa de saída a 5 s, ofertas e estado do frete a 5 s.
- **GPS do motorista simulado**: um temporizador num Client Component chama um Route Handler a cada 3 a 5 s, que faz `PATCH driver/location`. Os pontos são interpolados em linha reta entre a posição atual e o destino da etapa. Corre enquanto o separador estiver aberto. A alternativa no backend (bot) é a decisão D3 do plano do backend.
- **Dinheiro e datas**: como no enterprise. Montantes em cêntimos inteiros a partir da fronteira Zod e `formatCurrency` só na apresentação. UTC na rede, `Africa/Luanda` no ecrã.

## 6. Estrutura de pastas

```
src/
  app/
    (console)/
      layout.tsx                    # menu lateral ao estilo do design + selo "HML" + saúde das APIs
      page.tsx                      # Visão geral: saúde das 4 APIs, atalhos, últimos códigos
      outbox/page.tsx               # Caixa de saída (SMS e email)
      users/page.tsx                # Pesquisa por telefone ou email
      users/[id]/page.tsx           # Estado da conta + ações
      personas/page.tsx
      approvals/page.tsx            # ?queue=customer-kyc|driver-kyc|documents|vehicles|companies|withdrawals
      payments/page.tsx             # depósitos e levantamentos simulados
      simulators/driver/page.tsx    # motorista simulado (para a equipa do cliente)
      simulators/customer/page.tsx  # cliente simulado (para a equipa do motorista)
      freights/page.tsx
      freights/[id]/page.tsx        # histórico de estados, chat, incidentes, disputas
      support/page.tsx
      disputes/page.tsx
      incidents/page.tsx
      settings/page.tsx             # operacionais, comissão, limites de carteira
      guides/page.tsx               # como usar a consola, por equipa; links para /reference e Postman
    api/
      outbox/route.ts
      simulators/driver/location/route.ts
      simulators/driver/offers/route.ts
      freights/[id]/status/route.ts
      health/route.ts
    layout.tsx  error.tsx  not-found.tsx
  features/
    outbox/  users/  personas/  approvals/  payments/  driver-simulator/  customer-simulator/
    freights/  support/  disputes/  incidents/  platform-settings/  api-health/  guides/
      # cada uma: components/ hooks/ actions/ queries/ schemas/ types.ts index.ts
  components/
    ui/          # shadcn/ui
    layout/      # ConsoleSidebar, ConsoleTopbar, EnvironmentBadge, PageHeader
    providers/   # QueryProvider, Toaster
  lib/
    api/         # http-client, admin-client, persona-client, erros
    map/         # interface + Leaflet
    geo/         # interpolação de pontos, distância
    utils.ts  logger.ts
  constants/
    routes.ts  navigation.ts
  env.ts
tests/
  e2e/  fixtures/  mocks/   # MSW
```

## 7. Ecrã → backend

| Ecrã                          | Rotas                                                                                                                                                            | Backend                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Visão geral                   | `GET /health` das 4 APIs                                                                                                                                         | pronto                                                             |
| Aprovações                    | `admin/customers/kyc/*`, `admin/drivers/:id/kyc/*`, `admin/drivers/documents/*`, `admin/drivers/vehicles/*`, `admin/companies/*`, `admin/payments/withdrawals/*` | pronto                                                             |
| Pagamentos                    | `admin/payments/deposits/simulate`, `admin/payments/withdrawals/simulate`                                                                                        | pronto (a referência do depósito é escrita à mão até ao PR2)       |
| Caixa de saída                | `GET admin/dev/outbox`                                                                                                                                           | PR1 do plano do backend                                            |
| Utilizadores                  | `GET admin/dev/users`                                                                                                                                            | PR2                                                                |
| Fretes                        | `GET admin/dev/freights`, `GET admin/freights/:id/chat`                                                                                                          | PR2 (o chat já existe)                                             |
| Personas                      | `admin/dev/personas/*`                                                                                                                                           | PR3                                                                |
| Motorista simulado            | tokens de persona + `driver/status/*`, `driver/location`, `driver/freights/*`                                                                                    | PR3 (as rotas do driver-api já existem)                            |
| Cliente simulado              | tokens de persona + `customer/addresses/*`, `customer/pricing/calculate`, `customer/freights/*`                                                                  | PR3 + PR2 (posição do motorista alvo)                              |
| Suporte, disputas, incidentes | `admin/support/*` (+ gateway `admin-support`), `admin/disputes/*`, `admin/incidents/*`                                                                           | pronto                                                             |
| Configurações                 | `admin/settings/operational`, `admin/payments/settings/commission-rate`, `admin/payments/wallet-limits`                                                          | pronto                                                             |
| Catálogos (leitura)           | `GET customer/pricing/catalog` (customer-api, público)                                                                                                           | pronto                                                             |
| Catálogos (edição)            | `admin/catalog/*`                                                                                                                                                | PR-C1 a PR-C4 (`docs/plano-backend-catalogos-admin.md` do backend) |

## 8. Os dois simuladores

### Motorista simulado, para a equipa do cliente

1. Escolher uma persona de motorista e a posição inicial no mapa; ficar online.
2. Ver as ofertas (polling) e aceitar o frete criado na app do cliente.
3. Ter um botão por etapa, e só a etapa válida para o estado atual fica ativa:
   - ir para a recolha;
   - chegada;
   - prova de recolha (imagem de exemplo);
   - iniciar viagem;
   - entrega com código.
4. O código de entrega é preenchido a partir da caixa de saída.
5. A reprodução de GPS em cada trajeto tem controlo de velocidade.
6. Chat como motorista e avaliação do cliente.

### Cliente simulado, para a equipa do motorista

1. Escolher uma persona de cliente e o motorista alvo (pesquisa por telefone). A consola lê a posição e o tipo de veículo desse motorista.
2. A consola propõe a recolha a cerca de 500 m do motorista; o destino escolhe-se no mapa.
3. Cotação e criação do frete. A oferta chega à app do motorista.
4. Acompanhar o estado, ver o código de entrega na caixa de saída, confirmar a receção, conversar como cliente e avaliar o motorista.

## 9. Fases

Cada fase passa por dev, code review e QA antes da seguinte. A F1 só precisa do `APP_ENV` do PR1 (sem ele, as simulações de pagamento ficam bloqueadas em hml) e de `PAYMENT_SIMULATION_ENABLED=true` no `.env` da hml, por isso as equipas ganham valor desde a primeira semana.

| Fase                             | Conteúdo                                                                                                                                                                                                                                                                                              | Depende de                                      | Pronto quando                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------- |
| F0 Fundação                      | Repositório, cópia do skill, das references e do style guide; tooling; `env.ts` com a guarda contra produção; shadcn com os tokens do design; layout com menu lateral; `lib/api` com a sessão do admin de serviço; saúde das APIs; CI; Dockerfile (`standalone`); deploy em hml atrás de `basic_auth` | Conta admin de serviço em hml                   | A consola abre em hml, mostra a saúde das 4 APIs e tem sessão admin ativa |
| F1 Aprovações e pagamentos       | Filas de aprovação com aprovar e recusar; confirmar ou falhar depósito pela referência; aprovar, recusar e simular levantamentos; recuperação de conta                                                                                                                                                | PR1 (`APP_ENV`, para as simulações)             | A equipa do cliente aprova o seu KYC e carrega a carteira sem ajuda       |
| F1b Configurações base           | Parâmetros operacionais por grupo (só os alterados vão ao backend), comissão, limites de carteira por tipo com histórico de versões; catálogos ativos só para leitura. A edição dos catálogos entra depois de cada PR-C do backend                                                                    | —                                               | As configurações que as apps leem mudam-se na consola, sem SQL            |
| F2 Caixa de saída                | Lista com polling, filtro por telefone ou email, copiar código, destaque das mensagens novas                                                                                                                                                                                                          | PR1 e `DEV_TOOLS_ENABLED=true` no `.env` da hml | Os registos nas duas apps fazem-se sem olhar para logs                    |
| F3 Utilizadores e fretes         | Pesquisa por telefone ou email; estado da conta com ações no contexto; lista e detalhe de fretes com histórico e chat                                                                                                                                                                                 | PR2                                             | Cada equipa encontra a sua conta e vê porque está bloqueada               |
| F4 Personas                      | Criar e listar personas de cliente e de motorista                                                                                                                                                                                                                                                     | PR3                                             | Uma persona de cada tipo criada em hml, pronta a usar                     |
| F5 Motorista simulado            | Secção 8                                                                                                                                                                                                                                                                                              | PR3                                             | E2E: frete criado como cliente e levado até à entrega pelo simulador      |
| F6 Cliente simulado              | Secção 8                                                                                                                                                                                                                                                                                              | PR2, PR3                                        | A app do motorista recebe a oferta e completa a entrega com o código      |
| F7 Suporte, disputas, incidentes | Responder no suporte (tempo real pelo gateway `admin-support`), mudar o estado de disputas, ver incidentes (as configurações passaram para a F1b)                                                                                                                                                     | —                                               | Conversas de suporte das apps respondidas na consola                      |
| F8 Guias                         | Página "como usar" por equipa, links para `/reference` de cada API e para a coleção Postman                                                                                                                                                                                                           | —                                               | As equipas usam a consola sem perguntar ao backend                        |

## 10. Testes e qualidade

Seguem as references:

- **Cobertura mínima (`testing.md`)**: unit 80%, componentes 70%, integração 70%, E2E 100% dos fluxos críticos.
- **Testes por tipo de ficheiro**:
  - schemas Zod;
  - Server Actions com o `lib/api` mockado;
  - Client Components com Testing Library;
  - MSW para as rotas do backend.
- **Fluxos críticos E2E (Playwright)**:
  - aprovar KYC;
  - confirmar depósito;
  - ciclo completo do motorista simulado;
  - criação de frete pelo cliente simulado.

  Correm contra hml, com personas, e nunca contra produção.

- **Componentes (`components.md`)**:
  - ordem interna obrigatória;
  - dividir a partir de cerca de 200 linhas;
  - acessibilidade mínima.
- **Performance (`performance.md`)**: o mapa entra por `dynamic import`.

## 11. CI/CD e deploy

- **GitHub Actions como em `tooling.md`**: `quality`, `security` (`pnpm audit` + CodeQL), `build` e `e2e`.
- **Deploy em hml**:
  - imagem Docker (Next.js `standalone`) no GHCR;
  - servida pelo Caddy do droplet de hml, com `basic_auth`;
  - num domínio próprio, por exemplo `consola.hml.toprontocarga.com`, com o registo A na Namecheap;
  - `develop` faz deploy em hml.
- **Não há deploy em produção.**
- **Variáveis de env validadas em `env.ts`**:
  - `ADMIN_API_URL`, `CUSTOMER_API_URL`, `DRIVER_API_URL`, `BUSINESS_API_URL`;
  - `CONSOLE_ADMIN_EMAIL`, `CONSOLE_ADMIN_PASSWORD`, `CONSOLE_ADMIN_TOTP_SECRET`;
  - `API_MOCKING`, `NEXT_PUBLIC_ENVIRONMENT_LABEL`.

## 12. Decisões em aberto

| #   | Decisão                                                  | Recomendação                                                                                                |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| D1  | Nome do repositório                                      | `toprontocarga-integration-console`                                                                         |
| D2  | Domínio                                                  | `consola.hml.toprontocarga.com`                                                                             |
| D3  | Proteção do acesso                                       | Decidido a 2026-12-25: login da consola (`CONSOLE_USERS`, cookie assinado), em vez do `basic_auth` no Caddy |
| D4  | GPS a partir do separador ou bot no backend              | Separador na v1 (F5). O bot fica para depois do uso real                                                    |
| D5  | Mostrar os tokens das personas às equipas (para Postman) | Não na v1. A consola age pelas personas, e as equipas usam as suas próprias contas nas apps                 |
