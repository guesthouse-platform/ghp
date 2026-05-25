## Context

Property creation lands properties in `ghp_dev.properties`, but the only way to view them right now is Prisma Studio. The mobile app's home screen is a thin landing page with a single "List a property" button, and `/properties/[id]` exists only as a post-create confirmation. We need a guest-facing read path that turns the data into a viewable catalog without designing the full discovery experience (filters, search, images, booking) yet.

The Property data shape is already established in `packages/shared-types/src/property.ts`. The mobile networking helper (`apiFetch` in `apps/mobile/lib/api.ts`) and the test harness (Vitest + Supertest against `ghp_test`) are in place from the prior two changes.

## Goals / Non-Goals

**Goals:**
- A single GET endpoint that returns every property newest-first.
- A list screen and a details screen that together let a guest find and read a property.
- A details screen that serves both guests (browsing) and owners (post-create confirmation) via a `?created=1` query param.
- Network and error states (empty, loading, fetch failure, 404) handled visibly.

**Non-Goals:**
- Filters (city, type, price), search, sort controls.
- Pagination / infinite scroll.
- Images, galleries, maps.
- Authentication, owner-only views, "my properties" listing.
- Availability calendars, bookings, payments.
- Caching/SWR or optimistic updates.
- Web/SSR considerations beyond what Expo Router already provides.

## Decisions

### 1. Endpoint shape: bare list, no envelope

`GET /api/properties` returns `Property[]` directly (status 200), not `{ data: [...] }` or `{ properties: [...] }`. Newest first, ordered by `createdAt DESC`.

**Why**: Symmetric with the existing POST handler which returns the bare `Property` object. Mobile consumer is internal — we control both sides, so an envelope adds friction without buying us anything. If we later need pagination metadata or filter echoing, that's a versioned change, not a reason to pre-envelope now (YAGNI).

**Alternatives considered**:
- `{ properties: Property[], count: number }` — explicit, future-proof for pagination. Rejected: speculative, and the count is trivially derivable from `.length` until we add pagination.
- `{ data: Property[] }` — generic envelope. Rejected: no current consumer benefits from it.

### 2. No pagination — accept full-table scan

The endpoint returns every row. With ~10 properties in dev and a single-digit count in early production, this is fine. The plan is to add cursor pagination when either (a) the list page noticeably stalls in dev, or (b) we cross ~100 properties.

**Why**: YAGNI. Pagination introduces a contract (cursor format, page size, next-page logic) that's hard to retrofit only if the client cached pages. Since we cache nothing yet, adding it later is a localized change.

**Trade-off**: Bad scaling. Acceptable until catalog growth or perf tells us otherwise.

### 3. Reuse `/properties/[id]` for both flows; ephemeral banner via `?created=1`

The same Expo Router route serves browse-details and post-create confirmation. The create flow navigates via `router.replace({ pathname: '/properties/[id]', params: { id, created: '1' } })`. The screen reads `useLocalSearchParams()` and shows a success banner when `created === '1'`. The banner is rendered from local state (initialized from the param) — once dismissed or the screen remounts without the param, it's gone.

**Why**: The data and layout are identical for both contexts; only the framing differs. Two routes would duplicate ~90% of the screen. The query-param approach makes the success state truly transient — users can't bookmark themselves into a permanent "you just created this" view.

**Alternatives considered**:
- Two routes (`/properties/[id]` + `/properties/created/[id]`) — cleaner separation but redundant maintenance.
- Global toast/notification queue — overkill for one banner; defer until we have ≥3 toast use cases.
- Persist "just created" in a store (Zustand, etc.) — adds state-management surface we don't need.

### 4. Home screen becomes the browse list

`apps/mobile/app/index.tsx` is currently a near-empty landing. Replace its body with the property list. Keep a "List a property" CTA visible (header button or prominent secondary action) so owners can still reach the create flow.

**Why**: The home screen is the natural entry point for browsing. A dedicated `/browse` route would create a navigation indirection (home → browse) for the most common path. Until we have multiple tabs (e.g., guest vs. owner), one screen is enough.

**Alternatives considered**:
- Separate `/browse` route with a home that lets users pick "browse" vs "list a property" — heavier; defers value.
- Bottom-tab navigation (browse / create / profile) — premature; we don't have profiles or auth yet.

### 5. FlatList for the list, simple `View` rows

Render with `FlatList` (built-in RN). Each row is a NativeWind-styled `Pressable` that navigates on press. No virtualization tuning beyond defaults.

**Why**: FlatList is the standard RN pattern for variable-length lists and handles arbitrary sizes safely. `ScrollView` of `<View>`s would render everything eagerly, which becomes a problem at modest scale.

### 6. Details screen fetches by id; does NOT receive the full property via navigation params

The list does not pass the property object to the details screen. The details screen fetches `GET /api/properties/:id` fresh on mount.

**Why**: Keeps the details screen a single source of truth, works for deep links (e.g., share a URL), and avoids stale-data bugs when the cached row diverges from the server (post-edit, post-refresh). The extra request is cheap.

**Alternatives considered**:
- Pass the property via Expo Router params — only works for shallow JSON-serializable values and breaks for deep links / direct URL entry.
- Optimistically render from list then refetch — premature optimization; no measured latency problem yet.

### 7. Add `GET /api/properties/:id` alongside the list endpoint

The details screen needs a single-property fetch. Add it now rather than relying on the create-time response payload.

**Why**: Deep linking, refresh-tolerance, and a clean separation between create and read flows. Same handler file, trivial Prisma query.

**Alternatives considered**:
- Client-side filter on the full list — works for now but breaks if/when the list is paginated. Not worth the tech debt.
- Defer until needed — needed *now*, since the current screen relies on post-create state that we're removing.

### 8. Error states: visible, recoverable, not blocking

- **List, fetch fails**: Show error message + Retry button. Don't auto-retry.
- **List, empty**: Show "No properties yet" + a CTA to "List a property".
- **Details, fetch fails (network)**: Error message + Retry button.
- **Details, 404**: "Property not found" + a back button.

**Why**: Matches the explicit error handling we already use in the create form. Auto-retry is a footgun for non-transient errors.

## Risks / Trade-offs

- **Risk**: Returning the whole table means a one-property-with-2MB-description page would hog memory.
  **Mitigation**: `description` is `VarChar(2000)`, so payload size is bounded. Revisit if/when we add image URLs or rich content.

- **Risk**: List and details could disagree if the user opens details while another client updates the property.
  **Mitigation**: Details screen always fetches fresh. List does not cache. Acceptable for now — staleness window is one navigation.

- **Trade-off**: No filtering means a user looking for "Yaoundé properties under 30k" must scroll the whole list. Acceptable at current scale; filters are a planned follow-up change once we have either >20 properties or user feedback asking for them.

- **Risk**: The `?created=1` banner could be triggered manually by a user pasting `?created=1` into the URL (web). Not a security issue, just a cosmetic surprise.
  **Mitigation**: Accept it. The banner is informational, not gated.

## Migration Plan

No data migration. The change is additive on the server (new GET handler, no schema/migration). On the mobile side, the `/properties/[id]` screen is rewritten but its route URL is unchanged, so any in-flight links keep working. Rollback = revert the commit; no cleanup required.

## Open Questions

- Should the home screen also surface a "Recently added" header above the list, or is the implicit newest-first ordering enough? Leaning toward implicit ordering for now (header adds copy without information).
- Should the empty state CTA link to the create flow or be hidden once auth distinguishes guests from owners? Will be revisited when auth lands.
