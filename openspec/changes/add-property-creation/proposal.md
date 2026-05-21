## Why

CommuneHub has a working monorepo but no domain model and no end-to-end feature. We need a first vertical slice that exercises every layer of the stack (Prisma → Express → shared-types → Expo) and produces real data the rest of the app can build on. "Owner creates a property listing" is the natural starting point: every other feature — guest browse, search, booking, payments — is gated on Property rows existing.

## What Changes

- Introduce the `Property` domain model with the minimum fields needed for a listing to be meaningful.
- Add a single create-only HTTP endpoint (`POST /api/properties`) on the Express server, validated at the boundary with zod.
- Add a single owner-facing Expo screen with a form that POSTs to the endpoint and navigates to a confirmation screen on success.
- Add `zod` to the workspace and place the canonical `CreatePropertyInput` schema + `Property` type in `packages/shared-types` so both client and server import from one source of truth.
- Money is represented as `Int` whole XAF on both the Postgres column and the wire (`pricePerNightXaf`); validated as a positive integer.
- City is a free-form `String` for v1 — no enum, no normalization. (Trade-off accepted: invites typo variants, easier to evolve.)
- Auth is **not** part of this slice. `ownerId` is accepted from the request body as a temporary stub and seeded from a hardcoded UUID. This is explicitly insecure and must be removed when auth lands.

## Capabilities

### New Capabilities
- `property-listing`: Property as a first-class domain entity — its data shape, persistence, and the owner-side flow for bringing a listing into existence. This change scopes the capability to **create** only; later changes will add read/list/search, edit, delete, photos, amenities, GPS, availability, and admin verification.

### Modified Capabilities
*(none — no prior specs exist)*

## Impact

**New code**
- `apps/server/prisma/schema.prisma`: add `Property` model + `PropertyType` enum.
- `apps/server/src/routes/properties.ts`: `POST /api/properties` handler.
- `apps/server/src/index.ts`: wire the route + JSON middleware.
- `apps/mobile/app/properties/new.tsx`: owner-facing create form (Expo Router).
- `apps/mobile/app/properties/[id].tsx`: minimal confirmation screen showing the created property.
- `packages/shared-types/src/property.ts`: `PropertyType`, `CreatePropertyInput` (zod schema + inferred type), `Property` type.

**New dependencies**
- `zod` in `packages/shared-types` (peer-imported by `apps/server` and `apps/mobile`).
- `react-hook-form` + `@hookform/resolvers` in `apps/mobile` for the form layer (zod resolver bridges to the shared schema).

**Database**
- One new migration: `Property` table (id UUID PK, name, city, pricePerNightXaf Int, propertyType enum, description, ownerId UUID FK-less-for-now, createdAt, updatedAt).
- No seed changes required yet — the form will produce the first rows.

**Out of scope** (explicitly deferred so we do not lose track of these):
- Photo upload / image hosting (S3, Cloudinary, etc.)
- GPS coordinates and map picker
- Amenities list
- Availability calendar
- Admin verification / approval workflow
- Authentication (Supabase Auth, ghost-user flow) — `ownerId` is a body-supplied stub until then
- Edit / delete listing
- Guest-side browse, search, filter, details page
- Dual-language (FR/EN) — start EN-only
- Multi-currency — XAF-only
- City normalization / deduplication
- Owner can have many properties (works by accident since `ownerId` isn't unique, but no UX for managing multiple yet)
- Rate limiting, CORS hardening, request logging beyond defaults
- Tests (will be added in a follow-up change covering the testing strategy)

**Risk surface**
- `ownerId`-in-body is a known security hole. The endpoint must be hardened (server pulls `ownerId` from session) before any production deploy.
- Free-form `city` will accumulate variants ("Douala", "douala", "DLA"); accepted for v1, revisit when guest-side search lands.
