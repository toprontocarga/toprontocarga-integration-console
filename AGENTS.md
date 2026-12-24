<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project rules

Before writing code, read `SKILL.md` and the reference for the area you are touching in `references/` (structure, components, data, state-forms, testing, performance, tooling). `style-guide.md` covers the visual language. The plan for this repository is `docs/plano-repositorio-consola-integracao.md`.

- The backend APIs are the only data source. `src/lib/api/` is the only place that speaks HTTP to them, always from the server; tokens never reach the browser.
- The console must never point at production: `src/lib/env.ts` refuses to start otherwise.
