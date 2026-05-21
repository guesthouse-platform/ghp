## Why

CommuneHub now has a real end-to-end feature (`add-property-creation`) but no automated tests. Every verification so far has been manual — `curl` for the API and the iOS simulator for the form. That works for one feature; it does not scale. Without a test suite, every subsequent change carries silent regression risk and forces full-stack manual reverification.

This change establishes the testing foundation: one test runner, one HTTP-testing approach, one database strategy. Every future feature change will append tests to this foundation rather than reinvent it.

## What Changes

- Adopt **Vitest** as the single test runner across `packages/shared-types` and `apps/server`. (Mobile is explicitly deferred to a later change.)
- Adopt **Supertest** for server route testing — no booted ports, no real network.
- Adopt **real Postgres in a separate `ghp_test` database**, with per-test `TRUNCATE` between tests. No mocked Prisma, no `pg-mem`, no SQLite.
- Add a `test` script to every workspace and a root `pnpm test` that fans out via Turborepo.
- Write the **first batch of tests** to lock in the work done in `add-property-creation`:
  - `shared-types`: validate `createPropertyInputSchema` against the happy path + every documented failure mode.
  - `server`: integration tests for `POST /api/properties` mirroring the 7 manual smoke tests we ran (happy + 6 failure cases).
- Update `apps/server/.env.example` and add `apps/server/.env.test` to document the `DATABASE_URL` for the test DB.
- Add a brief "Running tests" section to `README.md`.

## Capabilities

### New Capabilities
- `testing-foundation`: The repository's testing strategy — what runner is canonical, what HTTP-testing approach is canonical, how the database is provisioned and reset between tests, and where tests live. This change scopes the capability to **unit tests in `shared-types` and integration tests in `apps/server`**; mobile and E2E are explicit non-goals.

### Modified Capabilities
*(none)*

## Impact

**New dependencies (`apps/server` devDeps):**
- `vitest`, `supertest`, `@types/supertest`

**New dependencies (`packages/shared-types` devDeps):**
- `vitest`

**New files:**
- `apps/server/vitest.config.ts`
- `apps/server/tests/setup.ts` (per-test `TRUNCATE`, single Prisma client lifecycle)
- `apps/server/tests/properties.test.ts` (the 7-case integration suite)
- `packages/shared-types/vitest.config.ts`
- `packages/shared-types/tests/property.test.ts`
- `apps/server/.env.test`

**Modified files:**
- `package.json` (root): add `test` script invoking `turbo run test`
- `turbo.json`: add `test` task with appropriate dependencies and inputs
- `apps/server/package.json`: add `test` script and devDeps
- `packages/shared-types/package.json`: add `test` script and devDep
- `apps/server/.env.example`: document `DATABASE_URL` for `ghp_test`
- `README.md`: add "Running tests" section
- `docker-compose.yaml`: no change (same container hosts both `ghp_dev` and `ghp_test` databases)

**Out of scope** (explicitly deferred so we do not lose them):
- Mobile tests (`@testing-library/react-native`) — defer until forms accumulate enough complexity to justify the setup tax
- E2E tests (Maestro, Detox) — defer until there are multi-step user flows worth covering
- Testcontainers / per-suite fresh database — defer until hermetic isolation becomes a real requirement
- Transaction-rollback per test (instead of TRUNCATE) — defer until test speed becomes a problem
- CI integration (GitHub Actions, etc.) — separate change; this proposal only ensures tests are runnable locally
- Coverage thresholds / coverage CI gates — defer; v8 coverage will be available out of the box but unused for gating
- Contract testing (Pact, Pactum) — defer until there are external API consumers
- Visual regression / Storybook — defer
- Property-based testing (fast-check) — defer; consider if schema validation gets complex
- Load / performance tests — defer

**Risk surface:**
- Two-runner risk: when mobile tests eventually land, we'll likely add `jest-expo` alongside Vitest. The friction (two configs, two commands) is accepted in exchange for Vitest's speed/ESM ergonomics today. Documented in design.md D1.
- Test DB drift: if migrations are not applied to `ghp_test`, tests fail in confusing ways. Mitigated by an explicit setup step in `README.md` and the test setup script.
