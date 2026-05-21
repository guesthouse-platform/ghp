## 1. Install test dependencies

- [x] 1.1 Add `vitest` as a devDependency in `packages/shared-types`
- [x] 1.2 Add `vitest`, `supertest`, and `@types/supertest` as devDependencies in `apps/server`
- [x] 1.3 Run `pnpm install` and confirm lockfile is consistent

## 2. Configure shared-types tests

- [x] 2.1 Add `apps/server/vitest.config.ts` and `packages/shared-types/vitest.config.ts` with `include: ['tests/**/*.test.ts']`
- [x] 2.2 Add `test` and `test:watch` scripts to `packages/shared-types/package.json` (`vitest run`, `vitest`)
- [x] 2.3 Write `packages/shared-types/tests/property.test.ts` covering: happy path, missing fields (name, city, pricePerNightXaf, propertyType, description, ownerId), pricePerNightXaf <= 0, propertyType not in enum, ownerId malformed UUID, name/city/description length boundaries
- [x] 2.4 Run `pnpm --filter shared-types test` and confirm all green

## 3. Configure server test infrastructure

- [x] 3.1 Create `apps/server/.env.test` with `DATABASE_URL` pointing to `ghp_test`
- [x] 3.2 Update `apps/server/.env.example` to document the `ghp_test` URL alongside the `ghp_dev` URL
- [x] 3.3 Refactor `apps/server/src/index.ts` to export the `app` instance separately from `app.listen()` so Supertest can import it without booting a port
- [x] 3.4 Create `apps/server/tests/setup.ts`: load `.env.test`, instantiate Prisma client, expose a `truncateAll()` helper that derives table names from Prisma's `dmmf`, and register `beforeEach(truncateAll)` globally
- [x] 3.5 Configure `apps/server/vitest.config.ts` with `setupFiles: ['./tests/setup.ts']`, `pool: 'forks'`, `poolOptions.forks.singleFork: true`, and `globals: true`

## 4. Bootstrap the test database

- [x] 4.1 Create the `ghp_test` database: `docker exec communehub-db psql -U postgres -c 'CREATE DATABASE ghp_test;'`
- [x] 4.2 Apply migrations to it: `DATABASE_URL=postgresql://postgres:password@localhost:5433/ghp_test pnpm --filter server prisma migrate deploy`
- [x] 4.3 Verify `Property` table exists in `ghp_test`

## 5. Write server route tests

- [x] 5.1 Add `test` and `test:watch` scripts to `apps/server/package.json`
- [x] 5.2 Write `apps/server/tests/properties.test.ts` mirroring the 7 manual smoke tests: happy path (assert 201 + DB row), missing name, zero price, negative price, bad propertyType, malformed ownerId, malformed JSON
- [x] 5.3 Add an assertion in the happy-path test that `createdAt` and `updatedAt` are ISO 8601 strings and `id` is a UUID
- [x] 5.4 Run `pnpm --filter server test` and confirm all green

## 6. Wire turbo + root test commands

- [x] 6.1 Add a `test` task to `turbo.json` with `dependsOn: ["^build"]` and `outputs: []`
- [x] 6.2 Add a `test` script to root `package.json` invoking `turbo run test`
- [x] 6.3 Run `pnpm test` at the root and confirm both workspaces pass

## 7. Documentation

- [x] 7.1 Add a "🧪 Running tests" section to `README.md` covering: prerequisites (Docker container up), one-time `CREATE DATABASE ghp_test`, the `prisma migrate deploy` step, and `pnpm test`
- [x] 7.2 Note in the README that `apps/mobile` tests are deferred to a later change

## 8. Validate the change

- [x] 8.1 Run `openspec validate add-testing-foundation` and confirm it passes
- [x] 8.2 Run `pnpm typecheck` from root and confirm clean
- [x] 8.3 Run `pnpm test` from root and confirm both workspaces green
