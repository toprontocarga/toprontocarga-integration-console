# Topronto Cargas — Styleguide de Código

> Norma de escrita de código para toda a equipa. Aplica-se a Pull Requests, code review e a qualquer
> código novo nos 3 projectos: API (NestJS), Dashboard Empresa (Next.js), Apps Mobile (React Native/Expo).
>
> Este documento é a versão resumida para leitura humana. O detalhe técnico exaustivo (com todos os
> exemplos de código) vive nos skills `nestjs-standards`, `nextjs-standards` e `reactnative-standards`
> — consulta-os quando precisares de copiar um padrão completo.

---

## Índice

1. [Princípios gerais (aplicam-se aos 3 projectos)](#1-princípios-gerais)
2. [Convenções transversais](#2-convenções-transversais)
3. [NestJS (API)](#3-nestjs-api)
4. [Next.js (Dashboard Empresa)](#4-nextjs-dashboard-empresa)
5. [React Native / Expo (Apps Mobile)](#5-react-native--expo-apps-mobile)
6. [Git, commits e Pull Requests](#6-git-commits-e-pull-requests)
7. [Checklist antes de pedir review](#7-checklist-antes-de-pedir-review)

---

## 1. Princípios Gerais

Estes 5 princípios aplicam-se sem excepção nos 3 projectos — são o que torna o código previsível
para quem o lê, não importa em qual dos 3 repositórios está a trabalhar.

### 1.1 — Separação de camadas, sempre

Lógica de negócio nunca vive onde vive a tecnologia de entrega (controller, page, componente).

- **NestJS**: Controller → Use Case → Repositório. Controller não sabe de Prisma.
- **Next.js**: Page/Server Action chama uma `query`/`action` da feature; não tem lógica de negócio directamente.
- **React Native**: Screen → Hook → Use Case → Repositório. Componente nunca busca dados.

### 1.2 — Tipagem estrita, sem `any`

`tsconfig.json` com `strict: true` nos 3 projectos. `any` é erro de lint, não warning. Se não
souberes o tipo, usa `unknown` + type guard — nunca `any` como atalho.

### 1.3 — Erros explícitos, nunca silenciosos

- Nunca `catch {}` vazio.
- Erros de infraestrutura (BD, HTTP, rede) são traduzidos para erros de domínio na camada certa
  (repositório), nunca deixados a vazar crus para cima.
- Toda função que pode falhar tem o caminho de falha pensado, não só o caminho feliz.

### 1.4 — Validação na fronteira

Toda entrada de dados externos (formulário, request HTTP, resposta de API terceira) passa por Zod
antes de entrar no resto do sistema. Nunca confiar cegamente em dados de fora.

### 1.5 — Inglês no código, português na interface

Identificadores (variáveis, funções, tipos, props, ficheiros) sempre em inglês. Texto que o
utilizador lê no ecrã pode ser português (europeu/angolano, pré-Acordo Ortográfico onde aplicável
ao copy oficial). Comentários que expliquem regra de negócio específica do domínio Angolano (AGT,
BNA, EMIS) podem ser em português.

```typescript
// ✅
const freightWeight = 1000;
function getDriverEarnings(driverId: string) {}

// ❌
const pesoFrete = 1000;
function getGanhosMotorista(idMotorista: string) {}
```

---

## 2. Convenções Transversais

### Naming — resumo rápido

| Elemento                       | Convenção                               | Exemplo                    |
| ------------------------------ | --------------------------------------- | -------------------------- |
| Variáveis, funções             | camelCase                               | `calculateFreightPrice`    |
| Classes, tipos, interfaces     | PascalCase                              | `FreightRepository`        |
| Ficheiros de componente/screen | PascalCase                              | `FreteCard.tsx`            |
| Ficheiros de hook              | camelCase + `use`                       | `useFreteDetails.ts`       |
| Ficheiros utilitários/config   | kebab-case                              | `payment.schema.ts`        |
| Pastas de feature/módulo       | kebab-case                              | `freight`, `wallet`        |
| Constantes globais             | SCREAMING_SNAKE_CASE                    | `MAX_RETRY_ATTEMPTS`       |
| Enums                          | PascalCase (tipo), UPPER_CASE (membros) | `FreightStatus.IN_TRANSIT` |

### Dinheiro — regra que atravessa os 3 projectos

Valores monetários **sempre em inteiros** (cêntimos), nunca `float`/`number` decimal directo.
Formatação para exibição acontece só na camada de apresentação. Um bug de arredondamento em dinheiro
é sempre mais caro de descobrir do que de prevenir.

### Datas e fuso horário

Guardar e transmitir sempre em UTC. Converter para `Africa/Luanda` (WAT, UTC+1) só na apresentação
ao utilizador. Nunca guardar hora local diretamente.

### Comentários

Comentário explica **porquê**, não **o quê** (o código já diz o quê). Se sentires necessidade de
comentar o que uma função faz, o nome da função provavelmente está mal escolhido.

```typescript
// ❌ diz o óbvio
// incrementa o contador
counter++;

// ✅ explica uma decisão não óbvia
// Delay de 300ms para agrupar múltiplos eventos de GPS antes de enviar ao backend
const DEBOUNCE_MS = 300;
```

---

## 3. NestJS (API)

> Detalhe completo → skill `nestjs-standards`

### Arquitetura

Clean Architecture com Use Cases explícitos por operação — não CQRS/MediatR genérico. Um Use Case,
uma responsabilidade.

```
module/
  domain/            → entidades, value objects, interfaces de repositório
  application/        → use cases, DTOs
  infrastructure/      → implementação de repositórios (Prisma), mappers
  presentation/         → controllers
```

### Regras obrigatórias

- **Um repositório por agregado** — nunca um repositório genérico a tocar em várias tabelas sem relação de agregado.
- **Tradução de erro na camada de repositório** — um erro do Prisma nunca sai do repositório como `PrismaClientKnownRequestError`; sai como erro de domínio (`FreightNotFoundError`, etc.).
- **Nunca `@Res()` com try/catch manual no controller** — deixar o NestJS gerir a resposta via `ExceptionFilter` global.
- **Enum mappers centralizados** — nunca `if/switch` de string de status espalhado por vários ficheiros; um mapper único por enum.
- **Dividir services "deus"** — um serviço a fazer auth + fretes + pagamentos é sinal de dividir por domínio.
- **Idempotência obrigatória** em qualquer endpoint que mexa em dinheiro ou em estado crítico (aceitar frete, levantamento).
- **DTOs de entrada/saída explícitos**, nunca devolver a entidade Prisma diretamente na resposta HTTP.
- **Swagger sempre atualizado** via decorators — é o contrato vivo que os 3 frontends consomem.

### O que nunca fazer

```typescript
// ❌ Lógica de negócio no controller
@Post()
async create(@Body() dto: CreateFreightDto) {
  if (dto.weight > 1000) throw new BadRequestException('Peso excedido');
  return this.prisma.freight.create({ data: dto });
}

// ✅ Controller delega ao use case
@Post()
async create(@Body() dto: CreateFreightDto) {
  return this.createFreightUseCase.execute(dto);
}
```

---

## 4. Next.js (Dashboard Empresa)

> Detalhe completo → skill `nextjs-standards`

### Arquitetura

Feature-First dentro de `src/features/`, App Router. Server Components por defeito.

```
features/
  freight/
    components/   → Client Components desta feature
    actions/       → Server Actions ("use server")
    queries/        → fetch server-side
    schemas/         → Zod
```

### Regras obrigatórias

- **Server Component por defeito** — só marcar `"use client"` quando precisar mesmo de interatividade/hooks/browser API, e isolar o mínimo possível nesse limite.
- **Server Action para mutação, Route Handler só para API externa/webhook.**
- **Server Actions devolvem `{ data, error }`, nunca lançam exceção para o cliente.**
- **`next/image` sempre**, nunca `<img>`. `next/link` sempre, nunca `<a href>` interno.
- **Zod na fronteira**: formulários, variáveis de ambiente, respostas de API externa.
- **`error.tsx` em cada segmento de rota crítico** — não deixar erro não tratado quebrar a app inteira.

### O que nunca fazer

```tsx
// ❌ fetch em useEffect
useEffect(() => {
  fetch("/api/data").then(setData);
}, []);

// ✅ Server Component busca directo
export default async function Page() {
  const data = await getFreights();
  return <FreightList data={data} />;
}
```

---

## 5. React Native / Expo (Apps Mobile)

> Detalhe completo → skill `reactnative-standards`

### Arquitetura

Clean Architecture por feature, igual princípio da API — domínio nunca importa React Native.

```
features/
  freight/
    domain/          → entidades, value objects, interfaces de repositório
    application/       → use cases, schemas Zod
    infrastructure/     → repositórios concretos (API), mappers
    presentation/         → screens, componentes, hooks

app/                  → Expo Router — SÓ ficheiros finos que reexportam screens
```

### Regras obrigatórias

- **Estado de servidor nunca no Zustand** — TanStack Query é a única fonte de verdade para dados da API. Zustand só para estado de UI local (filtros, sessão).
- **`app/` (Expo Router) é sempre fino** — reexporta a screen de `features/*/presentation/screens/`, nunca tem lógica.
- **Repositório traduz erro de rede em erro de domínio**, mesmo padrão do NestJS.
- **`FlashList` obrigatório para listas que crescem**, nunca `ScrollView` + `.map()`.
- **`expo-image` para imagens remotas**, nunca `Image` do RN puro.
- **`expo-secure-store` para tokens**, nunca `AsyncStorage`.
- **NativeWind para estilos** — `className`, não `StyleSheet.create` para estilo estático (ver skill de styling para detalhe de tokens).
- **Ações críticas offline** (aceitar frete, marcar entregue) usam mutation otimista + `networkMode: 'offlineFirst'`.

### O que nunca fazer

```tsx
// ❌ Lógica dentro de app/
// app/(app)/fretes/[id].tsx
export default function FreteDetails() {
  const { data } = useQuery(...); // ERRADO — isto devia estar em features/
}

// ✅ app/ só reexporta
export { FreteDetailsScreen as default } from "@/features/freight/presentation/screens/FreteDetailsScreen";
```

---

## 6. Git, Commits e Pull Requests

### Commits — Conventional Commits

```
feat: adiciona fila de aprovação de KYC
fix: corrige cálculo de comissão com carga fracionada
refactor: divide FreightService em use cases separados
docs: actualiza README de setup do ambiente
test: adiciona testes de AceitarFreteUseCase
chore: actualiza dependências
```

### Branches

```
feature/nome-curto-descritivo
fix/nome-curto-descritivo
```

### Pull Requests

- **PR pequena, uma responsabilidade** — mais fácil de rever, mais fácil de reverter se algo correr mal.
- **Descrição explica o quê e porquê**, não só "adiciona X" — se a decisão não for óbvia, explicar a alternativa considerada e porque não foi essa.
- **Migrações de schema (Prisma) passam sempre por review do Team Lead**, mesmo em fluxo de review mais leve nos outros PRs — são das poucas coisas difíceis de reverter depois de aplicadas.
- **PRs que tocam em dinheiro (pagamentos, carteira, comissões) merecem segunda leitura**, mesmo com carga de review reduzida no resto do projecto.

---

## 7. Checklist antes de pedir review

Confirma isto antes de abrir a PR — poupa uma ronda de comentários óbvios:

- [ ] `npm run typecheck` sem erros
- [ ] `npm run lint` sem erros
- [ ] Sem `any`, sem `console.log` esquecido
- [ ] Sem `catch {}` vazio
- [ ] Erros de infraestrutura traduzidos para erro de domínio (não vazam crus)
- [ ] Valores monetários em inteiros, nunca `float`
- [ ] Validação Zod em qualquer input externo (formulário, request)
- [ ] Testes cobrem pelo menos o caso feliz + 1 caso de erro, para lógica de domínio/use case
- [ ] Sem lógica de negócio em controller/page/componente de UI
- [ ] Nomes em inglês, texto de UI em português

---

## Onde procurar mais detalhe

| Preciso de...                                                               | Vou a...                                                                                          |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Um exemplo completo de um padrão específico                                 | Skill técnico correspondente (`nestjs-standards`, `nextjs-standards`, `reactnative-standards`)    |
| Decisões de arquitetura da API (multi-tenancy, dinheiro, localização, etc.) | `decisoes-arquitetura-api.md` (repositório da API)                                                |
| Decisões de arquitetura do Dashboard Empresa (Next.js)                      | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)                                                    |
| Cores, tipografia, espaçamento, componentes visuais                         | Figma (design); no Dashboard, os tokens Tailwind estão em `src/styles/globals.css` (`@theme`)     |
| Dúvida não coberta aqui                                                     | Perguntar ao Team Lead antes de decidir sozinho — mais barato alinhar antes do que refazer depois |
