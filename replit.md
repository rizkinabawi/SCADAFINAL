# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains an electroplating learning simulation website (Simulasi Elektroplating) with interactive lessons, simulation, calculator, quiz, final exam simulation, glossary, and bilingual Indonesian/Japanese language switching.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, framer-motion, shadcn/ui

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── elektroplating-sim/ # React frontend (main app at /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Key Features (Elektroplating Sim)

- **Materi**: Interactive learning materials about electroplating, current, and chemistry
- **Simulasi**: Interactive simulation with voltage/current/time/metal/concentration controls; calls `/api/simulation/calculate`
- **Kalkulator**: Real-time Faraday's law calculator (m = M·I·t / n·F)
- **Kuis**: Quiz with 8 questions across 4 categories (basics, chemistry, calculation, practical)

## API Endpoints

- `GET /api/healthz` — health check
- `POST /api/simulation/calculate` — calculate electroplating result using Faraday's law
- `GET /api/quiz/questions` — fetch all quiz questions
- `POST /api/quiz/submit` — submit quiz answer and get feedback

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/elektroplating-sim` (`@workspace/elektroplating-sim`)

React + Vite frontend. Pages: Home, Simulation, Calculator, Quiz. Served at `/`.

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes: health, simulation (Faraday calculation), quiz (questions + answer checking).

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Currently no custom schemas (quiz data is in-memory).

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and Orval config. Run codegen: `pnpm --filter @workspace/api-spec run codegen`
