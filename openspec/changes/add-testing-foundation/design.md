## Context

CommuneHub has shipped its first feature (`add-property-creation`) using purely manual verification. The codebase is small enough today that a hand-rolled curl session and a walk through the iOS simulator caught what mattered. That approach has a hard ceiling: every subsequent feature multiplies the manual-verification surface, and silent regressions in old features become inevitable.

This change picks the canonical tools for automated testing in this stack and writes the first batch of tests against the work already shipped. The choices here will be inherited by every future change, so they are worth deciding deliberately. The design.md exists to enumerate alternatives considered for each layer (runner, HTTP, DB) and to record the reasoning behind each pick — so that future-us (or a future contributor) doesn't have to re-derive any of it.

Stakeholders: solo founder building Phase 1 (Cameroon). No external API consumers, no CI yet.

## Goals / Non-Goals

**Goals**
- Pick a single canonical test runner that covers `shared-types` and `apps/server` today and survives reasonable growth.
- Pick a canonical HTTP-testing approach for Express routes.
- Pick a database strategy that preserves Postgres semantics (enums, UUIDs, FKs) without relying on a mocked Prisma client.
- Write the first batch of tests to encode the `add-property-creation` contracts so they cannot silently break.
- Make `pnpm test` at the root run the full suite via Turborepo.

**Non-Goals**
- Mobile component tests, E2E, contract tests, visual regression, performance/load tests, property-based tests.
- CI integration (GitHub Actions, etc.) — separate change.
- Coverage thresholds and gating — out of scope; v8 coverage will be available but unused.
- Migrating any existing manual verification into automation beyond the `add-property-creation` cases.

## Decisions

### D1. Test runner: Vitest

**Choice:** Vitest 2.x, one config per workspace.

**Why:** ESM-native, TypeScript-first, ~3× faster than Jest on TS-heavy code, Jest-compatible API (`describe`/`it`/`expect`), built-in watch + parallel execution + v8 coverage. The TS-monorepo experience is materially better than alternatives.

**Alternatives considered:**

| Option | Why rejected (for this change) |
|---|---|
| **Jest** | Industry default, more mature ecosystem. Slower on TS (needs SWC/Babel transform layer), ESM is awkward, more configuration for a TS-first monorepo. Its one durable advantage is `jest-expo` — see "two-runner risk" below. |
| **Node's built-in `node:test`** | Zero dependencies, ships with Node 20+. Bare-bones: no snapshotting, weaker mocking, more boilerplate, smaller ecosystem of matchers/utilities. Worth revisiting in a few years. |
| **Mocha + Chai** | Classic but dated. More configuration, no built-in TS, no built-in coverage. Smaller modern community. |
| **AVA** | Concurrent, minimal. Smaller community than Vitest/Jest, fewer integrations. |
| **Bun test** | Fast but locks us to the Bun runtime; we use Node. |

**Two-runner risk (explicitly accepted):** When mobile component tests eventually land, we will likely add `jest-expo` because RN's metro/babel pipeline integrates more cleanly with Jest than Vitest. That introduces a second runner and a second config. We accept this tradeoff because (a) mobile tests are deferred and (b) Vitest's speed/ESM ergonomics buy us real productivity on the current scope. If Vitest's RN support matures, we collapse back to one runner.

### D2. HTTP/route testing: Supertest

**Choice:** `supertest` against the Express `app` instance directly (no booted port, no real network).

**Why:** De facto Express companion, lightweight, ergonomic chained assertions, handles JSON bodies, headers, status codes, and follows redirects cleanly. The "no real network" property eliminates port-management flakiness in tests.

**Alternatives considered:**

| Option | Why rejected |
|---|---|
| **`fetch` against a booted server** | Requires lifecycle management (start, find free port, tear down) for every test run. Pure plumbing, no benefit. |
| **Pactum** | Heavier DSL with chaining and built-in schema validation. Useful for contract testing across services; overkill for in-process route testing. |
| **MSW (Mock Service Worker)** | Wrong tool — MSW *mocks outbound* HTTP calls, it doesn't test endpoints. |
| **Light-my-request** | Designed for Fastify, awkward with Express. |
| **`undici` + booted server** | Just an HTTP client; doesn't solve the lifecycle problem. |

### D3. Database strategy: real Postgres, separate test DB, per-test TRUNCATE

**Choice:** Use the same Postgres container as dev (`communehub-db` on host port 5433), with a separate logical database `ghp_test`. Before each test, `TRUNCATE TABLE "Property", ... CASCADE`. The Prisma client is instantiated once per test process, not per test.

**Why:** Production parity. Postgres-specific behavior (enums, UUID column type, FK constraints, transaction isolation) actively shapes the correctness of our code. Any abstraction layer that simulates Postgres in JS or substitutes a different engine will lie about something that matters. TRUNCATE between tests is fast (sub-millisecond on empty tables) and conceptually simple.

**Alternatives considered:**

| Option | Why rejected (for this change) |
|---|---|
| **Mocked Prisma client** (`prisma-mock` or hand-roll) | Mocks lie. They catch nothing about migrations, FK constraints, enum behavior, transaction semantics, or unique indexes. The whole class of bugs we want tests to catch is invisible to a mock. |
| **`pg-mem`** (in-memory Postgres in JS) | Missing or incorrect behavior around enums, UUID columns, certain index types, and migration support. Breaks parity with prod in the exact dimensions Postgres matters for us. |
| **SQLite in-memory** | Different SQL dialect entirely. No enums, different UUID semantics, different transaction model. Parity is the point of using Postgres; using SQLite throws it away. |
| **Testcontainers (fresh container per suite)** | Hermetic and beautiful. ~3–5s container startup per suite adds non-trivial overhead and Docker is required for tests. Worth revisiting when (a) we have a CI environment that can pay the startup cost in parallel, or (b) cross-test contamination becomes a real bug. Defer. |
| **Transaction-rollback per test** | Faster than TRUNCATE in the limit. Prisma does not expose clean per-test transactional isolation (the `$transaction` API is for query batching, not for "begin transaction, run test, rollback"). Implementing it requires PG advisory locks or a custom client wrapper. Defer until speed becomes a real problem. |
| **Same `ghp_dev` DB, TRUNCATE before each test** | Tests would wipe the developer's hand-entered data on every run. Hostile. |
| **Separate container for test DB** | Adds Docker complexity for no real benefit when the same container can host both databases. |

### D4. Test database isolation: `ghp_test` schema/database within the dev container

**Choice:** A second logical database named `ghp_test` inside the `communehub-db` container. Created via a one-time `CREATE DATABASE` on first test run (handled by a setup script). Migrations applied via `prisma migrate deploy` before tests run.

**Alternatives considered:**
- Same container, separate schema (e.g., `test.Property` instead of `public.Property`): Prisma's multi-schema support is awkward and would require schema changes.
- Separate container on a different port: more Docker plumbing, no benefit.
- Reuse `ghp_dev`: clobbers developer data.

### D5. Test file location: colocated `tests/` directory per workspace

**Choice:** `apps/server/tests/*.test.ts` and `packages/shared-types/tests/*.test.ts`, with the Vitest `include` glob targeting `tests/**/*.test.ts`.

**Alternatives considered:**
- `*.test.ts` next to source files (e.g., `src/routes/properties.test.ts`): Slightly more convenient for "find the test for this file", but pollutes the `src/` tree and makes glob-excluding tests from builds slightly more work. Reasonable choice, but we pick the explicit-folder approach for clarity.
- Top-level `tests/` mirroring `src/`: heavier convention without enough benefit at our scale.

### D6. Coverage: v8 (built into Vitest), not gated

**Choice:** Enable Vitest's built-in v8 coverage. Do not configure thresholds or fail-the-build gating.

**Why:** Coverage as a debugging aid is valuable ("did this test actually exercise the branch I think it did?"). Coverage as a quality gate is overrated and produces test-shaped cargo cult. We measure but do not gate.

**Alternatives considered:**
- Istanbul: older, slower, no real upside over v8 coverage in Vitest.
- No coverage at all: fine, but having it available on demand costs nothing.
- Coverage thresholds in CI: premature; will likely produce useless 80%-line-coverage-of-trivial-getters pressure.

### D7. Mobile testing: deferred entirely

**Choice:** No mobile tests in this change. Document in proposal's "Out of scope" so we don't lose it.

**Why:** Mobile testing introduces a different runner consideration (`jest-expo` vs Vitest), RN-specific render setup (`@testing-library/react-native`), and either Maestro or Detox for E2E. Each is its own meaningful adoption decision. Conflating them with the foundation choices here would either delay this change or under-think the mobile choices. They get their own change later.

**When to revisit:** When the form component in `apps/mobile/app/properties/new.tsx` accumulates conditional logic worth covering, or when we have a second non-trivial screen.

### D8. CI integration: out of scope for this change

**Choice:** No GitHub Actions, no CircleCI, no Husky pre-commit hooks running tests. Tests are runnable locally via `pnpm test`.

**Why:** Picking a CI provider, designing the test matrix, handling Postgres in CI (containers vs services), and credential management is its own meaningful decision surface. Combining it with the runner/DB choices would either bloat this change or rush the CI design. Separate change.

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| Two test runners eventually (Vitest + `jest-expo` for mobile) | Accepted; documented in D1. Re-evaluate annually as RN ecosystem evolves. |
| Tests depend on a running Postgres container | README documents the prerequisite. Tests will fail fast with a clear connection error if the container is down. |
| `ghp_test` migrations drift from `ghp_dev` if developers forget to run them | The test setup script will run `prisma migrate deploy` against `ghp_test` automatically before tests. |
| `TRUNCATE` between tests fights with parallel test execution (different tests in different processes touching the same DB) | Vitest defaults to running test *files* in parallel but tests within a file sequentially. We accept file-level parallelism only for `shared-types`; the server suite runs files serially via `vitest --pool=forks --poolOptions.forks.singleFork=true` (configured in `apps/server/vitest.config.ts`). |
| `Property` table is the only thing TRUNCATE knows about today; future tables need to be added | The truncation helper enumerates table names via Prisma metadata, not a hardcoded list. Future tables come along automatically. |
| Test DB credentials live in `.env.test` | Acceptable for local dev. When CI lands, that change will introduce a secrets strategy. |

## Migration Plan

This is purely additive — no existing functionality is changed.

1. Install devDeps in `apps/server` and `packages/shared-types`.
2. Add config files (`vitest.config.ts`, `tests/setup.ts`) and the first test files.
3. Bootstrap `ghp_test` once: `docker exec communehub-db psql -U postgres -c 'CREATE DATABASE ghp_test;'`. Document this in README.
4. Apply migrations: `DATABASE_URL=postgresql://...ghp_test pnpm --filter server prisma migrate deploy`.
5. Wire `turbo test` and root `pnpm test`.

Rollback is `git revert` — no schema or data changes.

## Open Questions

1. **Should `tests/setup.ts` introspect Prisma's `dmmf` to discover tables for TRUNCATE, or hardcode the list?** Recommend introspection — adding a new model never requires touching the setup file. Confirm during implementation.

2. **Server suite serial vs parallel?** Initially serial (single fork). If the suite grows past ~50 tests and run time becomes painful, revisit with either (a) a per-worker database, or (b) transaction-rollback per test.

3. **Where do shared test helpers live as the suite grows?** Recommend `apps/server/tests/_helpers/` and `packages/shared-types/tests/_helpers/` once we have two repeated patterns. Premature now.

4. **Should the README's "Running tests" section live in the root README or in `apps/server/README.md`?** Recommend root README — it's the front door. Confirm during implementation.
