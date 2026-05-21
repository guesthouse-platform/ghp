# CommuneHub (GHP)

CommuneHub is a centralized property booking marketplace for the African market, with Phase 1 focusing on **Cameroon**. It enables owners of guest houses, hotels, and furnished apartments to list their properties, and gives guests a frictionless booking experience — including local payment methods (MTN MoMo, Orange Money).

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Monorepo | Turborepo + pnpm workspaces |
| Mobile & Web | Expo (React Native + React Native Web) |
| Styling | NativeWind (Tailwind CSS) |
| Navigation | Expo Router |
| Backend | Node.js + Express + TypeScript (strict) |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | Supabase Auth (supports anonymous-to-permanent user conversion) |
| Payments | Flutterwave / Paystack (MTN MoMo, Orange Money) |
| Infrastructure | AWS (Cape Town region) |

---

## 💼 Business Logic & Revenue Model

- **Commission:** CommuneHub retains a **15%** fee on every completed booking.
- **Owner Payout:** Owners receive **85%** of the booking total, disbursed after guest check-in.
- **Escrow:** Funds are held by the platform until the booking reaches the `COMPLETED` state.

Full revenue rules, edge cases, and refund accounting live in [`ghp_project_blueprint.md`](./ghp_project_blueprint.md).

---

## 🔄 Booking Lifecycle

Every booking moves through a strict state machine to handle manual approval and refunds:

1. **`PENDING_OWNER_APPROVAL`** — payment captured; awaiting host action.
2. **`CONFIRMED`** — host has accepted the booking.
3. **`DECLINED_PENDING_REFUND`** — host rejected; routed to Admin Review.
4. **`REFUNDED`** — admin has processed the refund back to the guest.
5. **`COMPLETED`** — guest has checked in; payout to owner is triggered.

Full state-transition rules (no-shows, cancellations, disputes) are specified in [`ghp_project_blueprint.md`](./ghp_project_blueprint.md).

---

## 📋 Prerequisites

Ensure the following are installed before proceeding:

- **Node.js** v20+ — [nodejs.org](https://nodejs.org)
- **pnpm** v9+ — `npm install -g pnpm`
- **PostgreSQL** v15+ — [postgresql.org](https://www.postgresql.org/download)
- **Expo CLI** — `npm install -g expo-cli`
- **EAS CLI** (for builds/submissions) — `npm install -g eas-cli`

For iOS development (macOS only):
- Xcode 15+ with iOS Simulator

For Android development:
- Android Studio with an AVD (Android Virtual Device) configured

---

## ⚙️ Local Setup

### 1. Clone the repository

```bash
git clone <repo-url>
cd ghp
```

### 2. Install dependencies

```bash
pnpm install
```

This installs dependencies for all workspaces (`apps/mobile`, `apps/server`, `packages/*`) via Turborepo.

### 3. Configure environment variables

Copy the example env files for each app:

```bash
cp apps/server/.env.example apps/server/.env
cp apps/mobile/.env.example apps/mobile/.env
```

Fill in the required values:

**`apps/server/.env`**
```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/ghp_dev

# Server
PORT=3000
NODE_ENV=development

# Payments
FLUTTERWAVE_SECRET_KEY=your_key_here
PAYSTACK_SECRET_KEY=your_key_here

# JWT
JWT_SECRET=change_me_in_production
```

**`apps/mobile/.env`**
```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

### 4. Set up the database

Start Postgres via the included `docker-compose.yaml` (recommended):

```bash
docker compose up -d
```

This launches Postgres 15 on `localhost:5432` with credentials matching `apps/server/.env.example`. Alternatively, if you have a local Postgres install, create the database manually:

```bash
psql -U postgres -c "CREATE DATABASE ghp_dev;"
```

Generate the Prisma client and run migrations:

```bash
pnpm --filter server db:generate
pnpm --filter server db:migrate
```

The Prisma schema lives at `apps/server/prisma/schema.prisma`. Migrations are stored under `apps/server/prisma/migrations/`.

Optionally seed with sample data:

```bash
pnpm --filter server db:seed
```

To inspect or edit data during development, open Prisma Studio:

```bash
pnpm --filter server db:studio
```

### 5. Start the development servers

Run all apps simultaneously from the monorepo root:

```bash
pnpm dev
```

Or start each app individually:

```bash
# Backend API
pnpm --filter server dev

# Mobile / Web app
pnpm --filter mobile dev
```

The Expo dev server will display a QR code. Open it with the **Expo Go** app on your phone, or press:
- `i` — open iOS Simulator
- `a` — open Android emulator
- `w` — open in browser (React Native Web)

---

## 📂 Project Structure

```
ghp/
├── apps/
│   ├── mobile/                # Expo app (iOS, Android, Web)
│   │   ├── app/               # Expo Router routes
│   │   ├── app.json
│   │   ├── babel.config.js
│   │   ├── metro.config.js
│   │   ├── tailwind.config.js
│   │   └── global.css         # NativeWind v4 entry
│   └── server/                # Express API server
│       ├── src/               # TypeScript source
│       └── prisma/            # Prisma schema, migrations, seed scripts
├── packages/
│   └── shared-types/          # Shared TypeScript types (single source of truth)
├── openspec/                  # Spec-driven development artifacts
├── docker-compose.yaml        # Local Postgres for development
├── tsconfig.base.json         # Shared TS compiler options
├── turbo.json
└── package.json
```

---

## 🛠️ Available Scripts

Run from the monorepo root unless noted.

| Command | Description |
|---|---|
| `pnpm dev` | Start all apps in development mode |
| `pnpm build` | Build all apps |
| `pnpm typecheck` | Run TypeScript checks across all packages |
| `pnpm test` | Run automated tests across all packages |
| `pnpm --filter server db:generate` | Regenerate the Prisma client from the schema |
| `pnpm --filter server db:migrate` | Create and apply a new migration in development |
| `pnpm --filter server db:migrate:deploy` | Apply pending migrations (production / CI) |
| `pnpm --filter server db:studio` | Open Prisma Studio to browse the database |
| `pnpm --filter server db:seed` | Seed the database |

The `db:*` commands are thin aliases over the Prisma CLI, defined in `apps/server/package.json`:

```jsonc
{
  "scripts": {
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:migrate:deploy": "prisma migrate deploy",
    "db:studio": "prisma studio",
    "db:seed": "prisma db seed"
  }
}
```

Keeping a stable `db:*` surface means docs, CI, and onboarding don't have to change if the underlying tool ever does. You can always invoke `prisma` directly (e.g. `pnpm --filter server exec prisma migrate status`) for commands that aren't aliased.

---

## 🧪 Running Tests

Automated tests use **Vitest** (runner), **Supertest** (HTTP), and a real **PostgreSQL** database. See `openspec/changes/add-testing-foundation/design.md` for the full rationale and alternatives considered.

### One-time test database setup

The dev Postgres container hosts a separate `ghp_test` database for tests, so test runs never touch your hand-entered dev data. Run these once:

```bash
docker exec communehub-db psql -U postgres -c 'CREATE DATABASE ghp_test;'
pnpm --filter server db:migrate:test
```

### Running the suite

| Command | What it does |
|---|---|
| `pnpm test` | Run all tests across the monorepo via Turborepo |
| `pnpm --filter shared-types test` | Run only the shared schema tests |
| `pnpm --filter server test` | Run only the server route tests |
| `pnpm --filter server test:watch` | Watch mode for server tests |
| `pnpm --filter server test -- --coverage` | Server tests with v8 coverage report |

### Notes

- Tests refuse to run unless `DATABASE_URL` ends with `/ghp_test`.
- Every test starts with an empty database — the setup script truncates all tables `beforeEach` (table list discovered from Prisma's `dmmf`, so new models are picked up automatically).
- **Mobile tests are deferred** to a follow-up change once form complexity justifies the setup. See `openspec/changes/add-testing-foundation/proposal.md` for the deferred-items list (Maestro, RTL, contract testing, coverage gates, CI, etc.).

---

## 🌍 Language Support

The app ships in **English** and **French** to serve the Cameroon market. Translation files are located in `apps/mobile/locales/`.

---

## 🤝 Contributing

This project follows **Spec-Driven Development** via the `/opsx` protocol:

1. **Spec** — Define the feature in `openspec/specs/`
2. **Plan** — Break the spec into a plan
3. **Task** — Create discrete, scoped tasks
4. **Code** — Implement against the task spec

See `ghp_project_blueprint.md` for full project context and milestones.
