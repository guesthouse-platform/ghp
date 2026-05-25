## 1. Server: list endpoint

- [x] 1.1 In `apps/server/src/routes/properties.ts`, add `GET /` handler that returns `await prisma.property.findMany({ orderBy: { createdAt: 'desc' } })` as JSON
- [x] 1.2 Confirm the existing router is mounted at `/api/properties` in `apps/server/src/app.ts`; no change needed if already mounted
- [x] 1.3 Manual smoke-test with `curl http://localhost:3000/api/properties` against `ghp_dev` — returned 4 properties newest first

## 2. Server: details endpoint

- [x] 2.1 In `apps/server/src/routes/properties.ts`, add `GET /:id` handler
- [x] 2.2 Validate `:id` with `z.string().uuid()`; on failure respond `400` with `{ error: { code: 'VALIDATION_ERROR', message } }` (envelope to stay consistent with POST handler)
- [x] 2.3 Look up via `prisma.property.findUnique({ where: { id } })`; on null respond `404` with `{ error: { code: 'NOT_FOUND', message: 'Property not found' } }`
- [x] 2.4 On hit respond `200` with the property
- [x] 2.5 Manual smoke-test `curl` for: hit (200), miss → 404 + NOT_FOUND envelope, invalid → 400 + VALIDATION_ERROR envelope

## 3. Server: integration tests

- [x] 3.1 In `apps/server/tests/properties.test.ts`, add a `describe('GET /api/properties')` block
- [x] 3.2 Test: empty DB returns `[]` and status 200
- [x] 3.3 Test: three inserted properties return newest first (assert ids in expected order)
- [x] 3.4 Test: each row has exactly the expected `Property` fields (use `Object.keys` snapshot)
- [x] 3.5 In the same test file, add a `describe('GET /api/properties/:id')` block
- [x] 3.6 Test: existing id returns 200 + full property
- [x] 3.7 Test: well-formed UUID with no row returns 404 + error envelope
- [x] 3.8 Test: malformed id returns 400 + error envelope
- [x] 3.9 Run `pnpm --filter server test` and confirm all green — 15 tests passed

## 4. Mobile: home screen list

- [x] 4.1 Replace the body of `apps/mobile/app/index.tsx` with a `FlatList`-backed property list
- [x] 4.2 Fetch via `apiFetch<Property[]>('/api/properties')` on mount; keep loading/error/data in local state
- [x] 4.3 Render a `Pressable` row per property showing name, city, type label, and formatted price (e.g., `25,000 XAF/night`)
- [x] 4.4 On row press, `router.push({ pathname: '/properties/[id]', params: { id } })`
- [x] 4.5 Loading state: show an `ActivityIndicator` (NativeWind styled) while in-flight
- [x] 4.6 Empty state: when array is empty, show "No properties yet" + a CTA Link to `/properties/new`
- [x] 4.7 Error state: show error message + Retry button that re-runs the fetch
- [x] 4.8 Keep a persistent "List a property" affordance reachable from the home screen (header button)

## 5. Mobile: details screen refactor

- [x] 5.1 In `apps/mobile/app/properties/[id].tsx`, replace the post-create logic with a fetch via `apiFetch<Property>(\`/api/properties/${id}\`)` on mount
- [x] 5.2 Read `useLocalSearchParams()` for both `id` and `created`
- [x] 5.3 Initialize a local `showCreatedBanner` state from `created === '1'`
- [x] 5.4 When `showCreatedBanner` is true, render a dismissible success banner above the property details
- [x] 5.5 Render full property data: name, city, type label, formatted price, description, createdAt
- [x] 5.6 Loading state: show an `ActivityIndicator`
- [x] 5.7 404 state: when `ApiError.status === 404`, show "Property not found" + a back button
- [x] 5.8 Other errors: show error message + Retry button

## 6. Mobile: create flow integration

- [x] 6.1 In `apps/mobile/app/properties/new.tsx`, change the post-submit navigation to `router.replace({ pathname: '/properties/[id]', params: { id: created.id, created: '1' } })`
- [x] 6.2 Remove any create-confirmation-specific copy or branches that previously assumed the details screen was post-create only
- [ ] 6.3 Manual smoke-test: submit a new property and confirm the banner appears on the next screen; back-navigation does not return to the form (because `replace`) — **deferred: requires running server**

## 7. Shared formatting helper (small)

- [x] 7.1 Add a tiny helper for formatting `pricePerNightXaf` (`formatXaf(n: number)` → `"25,000 XAF/night"`) — colocated in `apps/mobile/lib/` since it is presentation only
- [x] 7.2 Use the helper from both the list row and the details screen
- [x] 7.3 No need to add tests if the helper is trivial; add one if logic grows

## 8. Verification

- [x] 8.1 Run `pnpm typecheck` — must pass
- [x] 8.2 Run `pnpm test` — server suite (15 tests) and shared-types suite passed; new GET tests included
- [ ] 8.3 Manual: start server + mobile, confirm 3 properties render, tap a row, see details, refresh and confirm banner only appears immediately after creating a new property — **deferred: requires running services**
- [ ] 8.4 Manual: kill the server, reload the home screen, confirm the error state + Retry recovers when the server comes back — **deferred: requires running services**
- [ ] 8.5 Manual: navigate to `/properties/<random-uuid>` and confirm the not-found UI renders — **deferred: requires running services**

## 9. Docs

- [x] 9.1 Update `README.md` if any new scripts/flags landed (probably nothing — verify) — verified: no new scripts/flags
- [x] 9.2 No new env vars expected; sanity-check `.env.example` is still complete — verified: unchanged
