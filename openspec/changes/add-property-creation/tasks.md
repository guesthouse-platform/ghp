## 1. Shared schema foundation

- [x] 1.1 Add `zod` as a dependency of `packages/shared-types`
- [x] 1.2 Create `packages/shared-types/src/property.ts` exporting `PropertyType`, `createPropertyInputSchema` (zod), and the inferred `CreatePropertyInput` type
- [x] 1.3 Export a `Property` type as `CreatePropertyInput & { id: string; createdAt: string; updatedAt: string }`
- [x] 1.4 Re-export from `packages/shared-types/src/index.ts`
- [x] 1.5 Run `pnpm --filter shared-types typecheck` and confirm clean

## 2. Server: data model and migration

- [x] 2.1 Add `PropertyType` enum and `Property` model to `apps/server/prisma/schema.prisma` (fields per spec Requirement 1)
- [x] 2.2 Run `pnpm --filter server db:migrate -- --name add_property` to generate the migration
- [x] 2.3 Run `pnpm --filter server db:generate` to refresh the Prisma client
- [x] 2.4 Verify table exists via `pnpm --filter server db:studio` (or `psql`)

## 3. Server: route + validation

- [x] 3.1 Add `apps/server/src/routes/properties.ts` exporting an Express `Router`
- [x] 3.2 Implement `POST /` handler: parse body with `createPropertyInputSchema.safeParse`, on failure return `400` with `{ error: { code: "VALIDATION_ERROR", message, fields } }`
- [x] 3.3 On success, call `prisma.property.create({ data })` and return `201` with the created row (ISO-stringify dates)
- [x] 3.4 Add a catch-all error handler that returns `500` with `{ error: { code: "INTERNAL_ERROR", message } }`
- [x] 3.5 Mount the router at `/api/properties` in `apps/server/src/index.ts` with `express.json()` middleware before it
- [x] 3.6 Smoke test via `curl -X POST http://localhost:3000/api/properties -H 'Content-Type: application/json' -d '{...}'` and confirm `201` + row in DB
- [x] 3.7 Smoke test invalid inputs (missing field, negative price, bad enum, bad UUID) and confirm `400` with field map

## 4. Mobile: form dependencies and dev owner

- [x] 4.1 Add `react-hook-form` and `@hookform/resolvers` to `apps/mobile/package.json` via `npx expo install` (let Expo pin the version)
- [x] 4.2 Create `apps/mobile/lib/devOwner.ts` exporting `DEV_OWNER_ID` (a fixed UUID literal); add a comment noting deletion when auth lands
- [x] 4.3 Create `apps/mobile/lib/api.ts` exporting a small `apiFetch(path, init)` helper that reads `process.env.EXPO_PUBLIC_API_BASE_URL` (default `http://localhost:3000`) and JSON-stringifies bodies

## 5. Mobile: create form screen

- [x] 5.1 Create `apps/mobile/app/properties/new.tsx` with `react-hook-form` + zod resolver bound to `createPropertyInputSchema`
- [x] 5.2 Render controls for `name` (TextInput), `city` (TextInput), `pricePerNightXaf` (numeric TextInput), `propertyType` (segmented control or picker over the three enum values), `description` (multiline TextInput)
- [x] 5.3 On submit, POST to `/api/properties` via `apiFetch`, sending `DEV_OWNER_ID` as `ownerId`
- [x] 5.4 Render field-level error messages from the resolver below each input
- [x] 5.5 On `400` response, map `error.fields` into the form via `setError(fieldName, ...)`
- [x] 5.6 On network failure, show a top-of-form generic error banner
- [x] 5.7 On `201`, navigate to `/properties/[id]` with the returned id

## 6. Mobile: confirmation/details screen

- [x] 6.1 Create `apps/mobile/app/properties/[id].tsx` accepting `id` from the route
- [x] 6.2 For v1, accept the property object via router params (no GET endpoint yet); display name, city, formatted XAF price, type, description, id
- [x] 6.3 Add a "List another" link back to `/properties/new`

## 7. Wire entry point

- [x] 7.1 Add a button on `apps/mobile/app/index.tsx` linking to `/properties/new` so the screen is reachable for manual testing
- [x] 7.2 Update `app/_layout.tsx` if needed so `/properties/new` and `/properties/[id]` are part of the Stack  *(no change needed — file-based routing auto-adds them)*

## 8. End-to-end manual verification

- [x] 8.1 Start `pnpm --filter server dev` and `pnpm --filter mobile dev` in two terminals (or `pnpm dev` at root)
- [x] 8.2 From the iOS simulator, navigate Home → "List a property" → fill valid form → submit → confirm navigation to details screen
- [x] 8.3 Confirm the new row appears in `pnpm --filter server db:studio`
- [x] 8.4 Submit invalid forms (empty name, zero price, bad enum) and confirm errors render under correct inputs without a network round-trip
- [x] 8.5 Stop the server, submit the form, and confirm the generic network-failure message appears

## 9. Validate the OpenSpec change

- [x] 9.1 Run `openspec validate add-property-creation` and confirm it passes
- [x] 9.2 Run `pnpm typecheck` at the root and confirm all workspaces pass
