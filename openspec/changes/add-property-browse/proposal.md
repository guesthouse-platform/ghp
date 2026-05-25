## Why

Owners can now create property listings, but there is no way to view them outside Prisma Studio. Without a guest-facing browse surface, the listings have no audience — we cannot demo the product end-to-end or validate that the data model renders correctly in the mobile app. Browse is the smallest next slice that closes that gap.

## What Changes

- Add `GET /api/properties` endpoint that returns every property, newest first (no filters, no pagination).
- Add a property-list view to the home screen (replacing or extending the current "List a property" landing) showing one row per property with name, city, type, and price.
- Tapping a row navigates to `/properties/[id]`.
- Refactor `/properties/[id]` into a **generic property details screen** that fetches by id and renders the property's full data. Remove the create-confirmation-only framing.
- Create flow passes `?created=1` to `/properties/[id]`; the details screen shows a one-shot success banner when that flag is present (ephemeral — does not persist on refresh or return navigation).
- Loading and error states for both the list screen and the details screen (network failure, 404 not found).

## Capabilities

### New Capabilities
- `property-browse`: Guest-facing read surface for viewing the catalog of properties (list of all properties + details by id). Covers the GET endpoint contract, ordering, and the mobile list + details screens.

### Modified Capabilities
<!-- The existing add-property-creation change is not yet archived, so its property-listing spec lives only in that change folder. The create flow's post-submission navigation behavior changes (passes ?created=1 instead of relying on screen-specific copy), but that detail is captured here in the browse change rather than as a delta, since the create capability's contract — "after a successful POST, take the user to a screen that shows the created property" — is unchanged. -->

## Impact

- **Server**: new route handler `apps/server/src/routes/properties.ts` (GET handler alongside existing POST); no schema changes.
- **Mobile**: `apps/mobile/app/index.tsx` (home becomes the browse list); `apps/mobile/app/properties/[id].tsx` (refactored to generic details + optional success banner); `apps/mobile/app/properties/new.tsx` (success redirect now passes `?created=1`).
- **Shared types**: no new schemas required — `Property` already exists in `packages/shared-types`.
- **Tests**: integration tests for the new GET endpoint (empty list, populated list, ordering); unit coverage for any new shared logic.
- **No DB migration**, no new dependencies.
