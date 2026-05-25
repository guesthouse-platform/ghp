## ADDED Requirements

### Requirement: List all properties endpoint

The server SHALL expose `GET /api/properties` that returns every property in the database, ordered newest-first by `createdAt` descending. The response body SHALL be a JSON array of `Property` objects (no envelope). The endpoint SHALL respond with HTTP 200 on success regardless of how many rows exist (including zero).

#### Scenario: Empty database returns empty array

- **WHEN** a client sends `GET /api/properties` and no rows exist
- **THEN** the server responds with status 200 and body `[]`

#### Scenario: Multiple properties returned newest first

- **WHEN** properties A, B, C exist with `createdAt` in that order (A oldest, C newest)
- **AND** a client sends `GET /api/properties`
- **THEN** the server responds with status 200
- **AND** the response body is a JSON array `[C, B, A]`

#### Scenario: Each property carries the full Property shape

- **WHEN** a client sends `GET /api/properties` and at least one property exists
- **THEN** each element of the response array contains exactly: `id`, `name`, `city`, `pricePerNightXaf`, `propertyType`, `description`, `ownerId`, `createdAt`, `updatedAt`
- **AND** no additional or omitted fields are present

### Requirement: Get property by id endpoint

The server SHALL expose `GET /api/properties/:id` that returns a single property matching the path parameter `id`. The endpoint SHALL respond with HTTP 200 and the `Property` object on a hit, and HTTP 404 with an error body when no property has that id. If `:id` is not a valid UUID, the endpoint SHALL respond with HTTP 400.

#### Scenario: Existing id returns the property

- **WHEN** a property with id `X` exists
- **AND** a client sends `GET /api/properties/X`
- **THEN** the server responds with status 200
- **AND** the body is the full `Property` object for `X`

#### Scenario: Unknown id returns 404

- **WHEN** no property exists with id `Y` (valid UUID, no row)
- **AND** a client sends `GET /api/properties/Y`
- **THEN** the server responds with status 404
- **AND** the body is a JSON object with an `error` field describing "not found"

#### Scenario: Invalid UUID returns 400

- **WHEN** a client sends `GET /api/properties/not-a-uuid`
- **THEN** the server responds with status 400
- **AND** the body is a JSON object with an `error` field describing the validation failure

### Requirement: Mobile home screen lists properties

The mobile app's home screen SHALL render a list of all properties returned by `GET /api/properties`. Each row SHALL display the property's `name`, `city`, `propertyType`, and `pricePerNightXaf` (formatted with thousands separators and the unit "XAF/night"). Tapping a row SHALL navigate to `/properties/[id]` for that property. The screen SHALL keep a visible affordance to reach the "List a property" flow.

#### Scenario: Properties load and render

- **WHEN** the home screen mounts and the server returns three properties
- **THEN** the screen displays three rows in the order received
- **AND** each row shows the property's name, city, type label, and formatted price

#### Scenario: Empty state with create CTA

- **WHEN** the home screen mounts and the server returns an empty array
- **THEN** the screen displays an empty-state message indicating no properties yet
- **AND** a "List a property" call-to-action remains reachable

#### Scenario: Tap navigates to details

- **WHEN** a user taps a property row on the home screen
- **THEN** the app navigates to `/properties/<that-property-id>`

#### Scenario: List fetch failure shows retry

- **WHEN** the home screen mounts and the network request fails
- **THEN** the screen displays an error message
- **AND** a "Retry" control re-issues the request when activated

#### Scenario: Loading indicator while fetching

- **WHEN** the home screen mounts and the fetch is in flight
- **THEN** the screen shows a loading indicator until the response (or error) arrives

### Requirement: Property details screen serves browse and post-create flows

The screen at `/properties/[id]` SHALL fetch the property with that id from `GET /api/properties/:id` and render its full data (`name`, `city`, `propertyType`, `pricePerNightXaf`, `description`, plus timestamps where useful). When the URL query parameter `created=1` is present, the screen SHALL display a one-shot success banner indicating the property was just created. The banner SHALL NOT persist across screen refreshes or remounts without the param.

#### Scenario: Details render for an existing property

- **WHEN** the user navigates to `/properties/<id>` for an existing property without `created=1`
- **THEN** the screen fetches and displays the property's name, city, type, price, and description
- **AND** no success banner is shown

#### Scenario: Post-create banner shown once

- **WHEN** the create flow navigates to `/properties/<id>?created=1`
- **THEN** the details screen renders the property AND shows a success banner

#### Scenario: Banner does not persist after refresh without param

- **WHEN** the user is on `/properties/<id>?created=1` and reloads or returns to `/properties/<id>` without the param
- **THEN** the details screen renders the property without the success banner

#### Scenario: Not-found state for unknown id

- **WHEN** the user navigates to `/properties/<id>` for an id that returns 404
- **THEN** the screen displays a "Property not found" message
- **AND** a control to navigate back is shown

#### Scenario: Network failure shows retry

- **WHEN** the details screen mounts and the fetch fails with a network error
- **THEN** the screen displays an error message
- **AND** a "Retry" control re-issues the request when activated

### Requirement: Create flow signals success via query param

After a successful property creation, the mobile create flow SHALL navigate to `/properties/[id]` with the query parameter `created=1` so the details screen can show its one-shot success banner. The create screen SHALL NOT itself render a confirmation view.

#### Scenario: Successful submission navigates with created flag

- **WHEN** the user submits the create form and the server responds with the new property
- **THEN** the app navigates to `/properties/<new-id>?created=1`
- **AND** the navigation uses `router.replace` so back navigation skips the create form
