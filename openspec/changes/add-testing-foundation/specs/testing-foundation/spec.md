## ADDED Requirements

### Requirement: Canonical test runner
The repository SHALL use Vitest as the canonical test runner for `packages/shared-types` and `apps/server`. Other test runners (Jest, Mocha, `node:test`, etc.) SHALL NOT be introduced for these packages without a corresponding OpenSpec change replacing this requirement.

#### Scenario: Test scripts use Vitest
- **WHEN** a developer runs `pnpm --filter shared-types test` or `pnpm --filter server test`
- **THEN** Vitest SHALL be invoked as the test runner

#### Scenario: Root test command fans out
- **WHEN** a developer runs `pnpm test` from the repository root
- **THEN** Turborepo SHALL invoke the `test` script in every workspace that defines one

### Requirement: Canonical HTTP testing approach
Server route tests SHALL use Supertest invoked against the in-process Express `app` instance. Tests SHALL NOT boot the server on a real port or use `fetch` against a running process.

#### Scenario: Route test uses Supertest
- **WHEN** a server route test exercises an HTTP route
- **THEN** it SHALL import the Express app and pass it to `supertest()`
- **AND** SHALL NOT call `app.listen()`

### Requirement: Real Postgres for server tests
Server tests SHALL connect to a real PostgreSQL database with the same engine/version as production. Mocked Prisma clients, in-memory Postgres simulators (`pg-mem`), and other engines (SQLite, MySQL) SHALL NOT be used.

#### Scenario: Prisma client connects to real Postgres
- **WHEN** a server test instantiates the Prisma client
- **THEN** the client SHALL connect to the PostgreSQL instance specified by `DATABASE_URL` from `apps/server/.env.test`
- **AND** that URL SHALL point to a Postgres database (not SQLite, not an in-memory simulator)

### Requirement: Isolated test database
Server tests SHALL use a database named `ghp_test`, separate from the development database `ghp_dev`. Tests SHALL NOT read from or write to `ghp_dev`.

#### Scenario: Test DATABASE_URL targets ghp_test
- **WHEN** server tests run via `pnpm --filter server test`
- **THEN** the effective `DATABASE_URL` SHALL end with `/ghp_test`

#### Scenario: Developer data is preserved
- **WHEN** server tests run against a developer machine where `ghp_dev` contains hand-entered rows
- **THEN** the test run SHALL leave those rows untouched

### Requirement: Per-test database isolation
Between any two tests in a server test suite, every persisted row created by the prior test SHALL be removed. The isolation mechanism SHALL be table truncation discovered from Prisma metadata, not a hardcoded list of tables.

#### Scenario: Truncation between tests
- **WHEN** test A inserts a `Property` row and test B runs afterward
- **THEN** test B SHALL NOT observe the row inserted by test A

#### Scenario: Truncation covers all model tables
- **WHEN** a new model is added to `prisma/schema.prisma` and a migration is applied
- **THEN** the truncation helper SHALL include the new table without manual edits to the test setup

### Requirement: Schema validation tests for shared-types
`packages/shared-types` SHALL include unit tests for every exported zod schema. Each schema SHALL have at least one passing-input test and at least one failing-input test per documented failure mode.

#### Scenario: createPropertyInputSchema accepts valid input
- **WHEN** the schema is parsed against a well-formed `CreatePropertyInput`
- **THEN** parsing SHALL succeed and the returned object SHALL equal the input (modulo string trimming)

#### Scenario: createPropertyInputSchema rejects each documented failure mode
- **WHEN** the schema is parsed against inputs missing required fields, with non-positive `pricePerNightXaf`, with an unknown `propertyType`, or with a malformed `ownerId`
- **THEN** parsing SHALL fail in each case
- **AND** the failure issues SHALL include the offending field path

### Requirement: Integration tests for POST /api/properties
`apps/server` SHALL include integration tests for `POST /api/properties` that cover at minimum: the happy path, missing required field, non-positive price, unknown propertyType, malformed ownerId, and malformed JSON body.

#### Scenario: Happy path persists and returns the created entity
- **WHEN** a test POSTs a valid `CreatePropertyInput` body
- **THEN** the response SHALL be `201`
- **AND** the response body SHALL include `id`, `createdAt`, and `updatedAt`
- **AND** a corresponding row SHALL exist in the `Property` table

#### Scenario: Each failure mode returns 400 with a field map
- **WHEN** a test POSTs a body with a single documented violation (missing field, bad value, unknown enum, malformed UUID)
- **THEN** the response SHALL be `400`
- **AND** the response body SHALL have shape `{ error: { code: "VALIDATION_ERROR", message: string, fields: Record<string, string> } }`
- **AND** `fields` SHALL contain a key for the violated input

#### Scenario: Malformed JSON returns 400 with VALIDATION_ERROR
- **WHEN** a test POSTs a body that is not valid JSON
- **THEN** the response SHALL be `400`
- **AND** the response body SHALL have `error.code === "VALIDATION_ERROR"`

### Requirement: Coverage available, not gated
Vitest's built-in v8 coverage SHALL be runnable on demand. The repository SHALL NOT enforce coverage thresholds or fail tests based on coverage percentages.

#### Scenario: Coverage runs on demand
- **WHEN** a developer runs `pnpm --filter server test -- --coverage`
- **THEN** Vitest SHALL emit a coverage report

#### Scenario: No coverage gate
- **WHEN** the test suite runs without the `--coverage` flag
- **THEN** the suite SHALL pass or fail based only on test outcomes, not on coverage measurements

### Requirement: Mobile tests are explicitly deferred
Mobile workspace (`apps/mobile`) SHALL NOT have a `test` script in this change. A future OpenSpec change SHALL introduce mobile testing with its own runner and tooling decisions.

#### Scenario: Mobile test script absent
- **WHEN** `apps/mobile/package.json` is inspected
- **THEN** there SHALL be no `test` script entry
- **AND** the root `pnpm test` invocation SHALL NOT attempt to run mobile tests
