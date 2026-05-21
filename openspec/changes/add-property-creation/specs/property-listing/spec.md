## ADDED Requirements

### Requirement: Property domain entity
The system SHALL define a `Property` entity persisted in PostgreSQL with the following fields:
- `id` (UUID, primary key, server-generated)
- `name` (string, required, 1–120 chars)
- `city` (string, required, 1–80 chars, free-form)
- `pricePerNightXaf` (integer, required, > 0)
- `propertyType` (enum: `GUEST_HOUSE | HOTEL | FURNISHED_APARTMENT`, required)
- `description` (string, required, 1–2000 chars)
- `ownerId` (UUID, required; in v1 supplied by request body as a temporary stub)
- `createdAt` (timestamp, server-set on insert)
- `updatedAt` (timestamp, server-set on insert and update)

#### Scenario: Property row exists after creation
- **WHEN** a `Property` row is inserted via Prisma with all required fields
- **THEN** the row SHALL be retrievable by `id` with `createdAt` and `updatedAt` populated by the server, not the client

#### Scenario: Money column type
- **WHEN** Prisma maps the `Property` model to Postgres
- **THEN** `pricePerNightXaf` SHALL be a Postgres `INTEGER` column (not `DECIMAL`, `NUMERIC`, or `TEXT`)

### Requirement: Canonical shared schema
The system SHALL expose a single zod schema `createPropertyInputSchema` and its inferred type `CreatePropertyInput` from `packages/shared-types`. The Express server and the Expo client SHALL both import this schema and not redefine validation rules locally.

#### Scenario: Server imports shared schema
- **WHEN** the server validates an incoming `POST /api/properties` request body
- **THEN** it SHALL call `createPropertyInputSchema.parse(body)` from `shared-types`, not a separate server-local schema

#### Scenario: Client imports shared schema
- **WHEN** the Expo form is configured for validation
- **THEN** it SHALL bind `createPropertyInputSchema` from `shared-types` via the `@hookform/resolvers/zod` resolver

### Requirement: Create property endpoint
The system SHALL expose `POST /api/properties` that accepts a `CreatePropertyInput` JSON body, persists a new `Property`, and returns the created entity.

#### Scenario: Successful creation
- **WHEN** a client POSTs a valid `CreatePropertyInput` body to `/api/properties`
- **THEN** the server SHALL respond `201 Created` with a JSON body containing the full `Property` (input fields plus `id`, `createdAt`, `updatedAt`)
- **AND** a new row SHALL exist in the `Property` table

#### Scenario: Missing required field
- **WHEN** a client POSTs a body missing one or more required fields
- **THEN** the server SHALL respond `400 Bad Request` with a JSON body of shape `{ error: { code: "VALIDATION_ERROR", message: string, fields: Record<string, string> } }`
- **AND** no row SHALL be inserted

#### Scenario: Non-positive price
- **WHEN** a client POSTs a body where `pricePerNightXaf` is `0`, negative, or non-integer
- **THEN** the server SHALL respond `400 Bad Request` with `fields.pricePerNightXaf` populated
- **AND** no row SHALL be inserted

#### Scenario: Unknown property type
- **WHEN** a client POSTs a body where `propertyType` is not one of the three allowed enum values
- **THEN** the server SHALL respond `400 Bad Request` with `fields.propertyType` populated
- **AND** no row SHALL be inserted

#### Scenario: Malformed JSON
- **WHEN** a client POSTs a body that is not valid JSON
- **THEN** the server SHALL respond `400 Bad Request`
- **AND** no row SHALL be inserted

#### Scenario: Wrong content type
- **WHEN** a client POSTs without `Content-Type: application/json`
- **THEN** the server SHALL respond `400 Bad Request` or `415 Unsupported Media Type`
- **AND** no row SHALL be inserted

### Requirement: Owner-side create form
The system SHALL provide an Expo screen at the route `/properties/new` that lets an owner enter property details and submit them to `POST /api/properties`.

#### Scenario: Form renders all required inputs
- **WHEN** the user navigates to `/properties/new`
- **THEN** the screen SHALL render input controls for `name`, `city`, `pricePerNightXaf`, `propertyType`, and `description`

#### Scenario: Form blocks submit until valid
- **WHEN** the user attempts to submit with any required field missing or invalid
- **THEN** the form SHALL display field-level error messages from the shared zod schema
- **AND** SHALL NOT issue a network request

#### Scenario: Successful submit navigates to confirmation
- **WHEN** the user submits a valid form and the server responds `201 Created`
- **THEN** the app SHALL navigate to `/properties/[id]` (confirmation screen) displaying the returned property's name, city, price, and id

#### Scenario: Server validation error surfaces in form
- **WHEN** the server responds `400` with `fields`
- **THEN** the form SHALL render each `fields[k]` message under input `k`
- **AND** SHALL leave entered values intact (no clear-on-error)

#### Scenario: Network failure surfaces a generic error
- **WHEN** the request fails before a server response (network error, timeout)
- **THEN** the form SHALL display a generic "Could not reach server. Try again." message
- **AND** SHALL leave entered values intact

### Requirement: Temporary owner identity
For v1 only, the system SHALL accept `ownerId` from the request body. The body-supplied `ownerId` SHALL be validated as a UUID. The mobile client SHALL send a hardcoded `ownerId` constant.

#### Scenario: Missing ownerId
- **WHEN** a request omits `ownerId`
- **THEN** the server SHALL respond `400 Bad Request` with `fields.ownerId` populated

#### Scenario: Malformed ownerId
- **WHEN** a request includes `ownerId` that is not a valid UUID
- **THEN** the server SHALL respond `400 Bad Request` with `fields.ownerId` populated

#### Scenario: Body-supplied ownerId is wired for removal
- **WHEN** authentication is later added to the project
- **THEN** the body-supplied `ownerId` parameter SHALL be removed from `CreatePropertyInput` and the server SHALL derive `ownerId` from the authenticated session
