## Context

CommuneHub's monorepo is freshly scaffolded (Turborepo + Expo SDK 55 + Express 5 + Prisma 6 + Postgres). No domain model exists. This change introduces the first end-to-end feature — owner creates a property listing — and along the way establishes patterns that every subsequent feature will reuse: a shared zod schema in `packages/shared-types`, a thin Express route layer that delegates to Prisma, and an Expo Router screen driven by `react-hook-form` with a zod resolver.

The slice is intentionally narrow so we can validate the architecture before committing to it for the full app.

Stakeholders: solo founder building Phase 1 (Cameroon). No external API consumers yet.

## Goals / Non-Goals

**Goals**
- Persist one new domain entity (`Property`) end-to-end.
- Establish a single source of truth for client/server validation via `shared-types`.
- Settle the money representation question (Int whole-XAF) in a way the rest of the codebase will inherit.
- Prove the dev loop: form submit → HTTP → Prisma → Postgres → response → UI navigation.

**Non-Goals**
- Authentication. `ownerId` is a body-supplied stub.
- Photo upload, GPS, amenities, availability, admin verification.
- Guest-side browse/search/details — that's the next change.
- Automated tests — separate change will introduce the testing strategy.
- Production hardening: CORS, rate limiting, structured logging, observability.

## Decisions

### D1. Validation library: zod (vs joi, yup, ajv)

**Choice:** zod.

**Why:** zod is the only mainstream option that produces a TypeScript type from the schema via `z.infer<>`. That single property is what lets us put one schema in `shared-types` and have both client and server use it without redundant type definitions. yup and joi require parallel type declarations; ajv is JSON-Schema-first and awkward to type. The runtime overhead is negligible at this scale.

**Alternatives considered:** yup (no type inference, dying ecosystem), joi (verbose, server-only DNA), ajv (great for OpenAPI, overkill here), hand-rolled (re-inventing the wheel, no parity guarantee).

### D2. Where the schema lives: `packages/shared-types`

**Choice:** Schema and its inferred type both export from `packages/shared-types/src/property.ts`. Server and mobile import the same module.

**Why:** The whole point of the monorepo is to make client/server drift impossible at compile time. If the rules live only on the server, the client will diverge silently. If they're duplicated, they will diverge during refactors. One module, one truth.

**Trade-off:** `shared-types` now has a runtime dependency (`zod`), not just types. That's fine — the package is a regular workspace package, not a `@types/*` shim.

### D3. Money: `Int` whole XAF

**Choice:** Postgres `INTEGER` column, JSON `number` on the wire, TypeScript `number` in code. No subunit, no decimal, no string-encoded money.

**Why:** XAF (Central African CFA franc) has no subunit in modern circulation — there is no "centime" of XAF in practice. Using whole XAF is honest. Postgres `INTEGER` is 32-bit signed (max ~2.1 billion), which is fine for nightly rates (max ~2M XAF/night for ultra-luxury). JS `number` is exact for integers below 2^53, also fine.

**Alternatives considered:**
- `Decimal` / `NUMERIC(10,2)`: needed if we shipped multi-currency on day one with subunit currencies. We aren't.
- String-encoded ("25000.00"): needed if we ever exceeded 2^53. We won't, at single-property-per-night granularity.
- Cents-style Int (XAF × 100): the worst of both — adds mental tax with no precision benefit, since XAF has no actual sub-unit.

**Migration story for future multi-currency:** add a `currency` column (`XAF` default) and switch the column type to `BIGINT` if needed. The "Int whole-of-currency" model still works for any subunit-less currency; subunit currencies (USD, EUR) would store as cents in their own `Int`. The Prisma type stays `Int`, only its semantic shifts.

### D4. City: free-form string

**Choice:** Plain `String` column, 1–80 chars, no enum, no normalization.

**Why:** Locking an enum in v1 hard-codes our city list into a Postgres type. Every new city is a migration. The blueprint's five initial cities are not a finished list — we'll discover real demand by accepting what owners type. Cost: typo variants ("Douala" / "douala" / "DLA") will appear. We accept that cost in exchange for evolvability, and revisit when guest-side search lands and the cost becomes visible.

**Alternatives considered:**
- Postgres enum: rigid, requires migration for each city.
- FK to `City` table: heaviest; correct long-term but premature now.
- Server-side normalization (case-fold, accent-strip, ASCII-fold): clean half-measure; defer until we have a search use case to validate it against.

### D5. `ownerId` accepted in body (v1 only)

**Choice:** The request body carries `ownerId`. Mobile sends a hardcoded UUID constant.

**Why:** Building auth first would delay the data-modeling and end-to-end validation we get from this slice. By treating auth as a separate change, we keep this slice small.

**Risk owned:** This is **not production-safe**. Anyone with knowledge of an owner's UUID could create properties on their behalf. The spec includes a forward-looking requirement that this parameter MUST be removed when auth lands.

**Hard gate:** No production deploy until the auth change replaces body-supplied `ownerId` with session-derived `ownerId`. Adding this to the proposal's risk surface section.

### D6. Form library: `react-hook-form` + `@hookform/resolvers/zod`

**Choice:** `react-hook-form` for state management, `@hookform/resolvers/zod` to bridge the shared zod schema into the form's validation lifecycle.

**Why:** It is the dominant React/React-Native form library, has a native-friendly story, supports zod resolvers out of the box, and avoids re-rendering the whole tree on each keystroke (matters more in RN than web).

**Alternatives considered:** Formik (slower, less RN-friendly), raw `useState` (we'll regret it within two forms), TanStack Form (still maturing).

### D7. HTTP shape: REST-flavored, plural-resource URLs

**Choice:** `POST /api/properties` returns `201` with the created entity. Errors are `{ error: { code, message, fields? } }`.

**Why:** Conventional REST, easy to extend (`GET /api/properties`, `GET /api/properties/:id`, etc., will land in later changes). The `fields` map keys directly to form input names so the UI can surface server errors without translation.

**Alternatives considered:** RPC-style (`POST /api/createProperty`) — fine but no benefit here. GraphQL — overkill for this app.

### D8. Confirmation screen vs toast-and-redirect

**Choice:** Navigate to `/properties/[id]` (a placeholder details screen that displays what just got created).

**Why:** This is the screen guests will eventually browse. By stubbing it now we get an immediate reuse for the read-by-id pattern when we build guest browse next. A toast plus redirect-to-form-cleared would be more "polished" for owners but produces no reusable code.

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| `ownerId`-in-body lets anyone create properties as anyone | Treat this slice as dev-only. No production deploy until auth lands; spec encodes the removal requirement. |
| Free-form city accumulates typo variants | Accepted for v1. Revisit when guest-side search needs normalization or grouping. |
| `shared-types` taking a runtime dep on `zod` couples backend and frontend to the same major version of zod | Pin zod once in `shared-types` and let the workspaces consume via hoisting. |
| Prisma's `Int` is 32-bit; an ultra-luxury override (>2.1B XAF) would overflow | Practically impossible at single-property nightly rates. If it ever became real, migrate to `BigInt`. |
| Hardcoded `ownerId` on mobile is leaked into git | It's a UUID constant tied to a seeded dev owner; no real owner exists yet, so leakage is harmless. |
| `react-native-worklets` + Reanimated 4 + babel-preset-expo cohort: a stray "latest" pin could re-break Metro | Always use `npx expo install --check` when bumping; this is encoded in the user's auto-memory. |

## Migration Plan

This is a development-only change; there is no production system to migrate.

1. `pnpm --filter server db:migrate dev` creates the `Property` table.
2. No data backfill needed — table starts empty.
3. Rollback: `pnpm --filter server prisma migrate reset` is destructive but acceptable in dev.

The change does not break any existing functionality (there is none).

## Open Questions

1. **Where does the hardcoded `ownerId` constant live on mobile?** Options: `apps/mobile/lib/devOwner.ts`, env var via Expo's `EXPO_PUBLIC_OWNER_ID`, or inline in the form screen. Recommend a dedicated module so the auth change has exactly one place to delete.

2. **Should `description` enforce a hard max of 2000 chars, or accept up to e.g. 10000?** Defaulting to 2000; can grow without migration since the column will be `TEXT`-equivalent in Prisma's `String`.

3. **Should the confirmation screen also be the eventual guest-facing details screen?** Recommend yes (one component, owner sees their own listing the same way a guest will). Confirm during build.

4. **Server base URL on mobile during dev** — `http://localhost:3000` works on iOS simulator but breaks on physical device. Resolve via `EXPO_PUBLIC_API_BASE_URL` with a tunneled or LAN address. Note for tasks.
