# Project Charter: CommuneHub (GHP)
**Target Region:** Africa (Phase 1: Cameroon)
**Role:** Project Manager / Technical Architect
**Date:** April 2026

---

## 1. Executive Summary
CommuneHub (internal codename: GHP) is a dual-sided marketplace designed to formalize the guest house industry in Africa. The platform enables property owners to list their accommodations and allows travelers to search, book, and pay securely. The MVP focuses on the Cameroon market, prioritizing mobile-first accessibility and local payment infrastructure.

## 2. Technical Stack (The Monorepo Blueprint)
The project utilizes a **Turborepo** architecture to manage multiple applications within a single codebase, ensuring shared logic and type safety.

### **Frontend (Mobile & Web)**
* **Framework:** Expo (React Native + React Native Web + React Admin for admin dashboard).
* **Strategy:** ~90% code sharing between iOS, Android, and Web.
* **UI/UX:** NativeWind (Tailwind CSS) for responsive, low-bandwidth designs.
* **Navigation:** Expo Router (File-based routing for both Web URLs and App screens).

### **Backend (The Engine)**
* **Framework:** Node.js with Express.
* **Language:** TypeScript (Strict mode).
* **Database:** PostgreSQL (Relational data for users, properties, and bookings).
* **ORM:** Prisma (Type-safe database client, schema-driven migrations, and seed tooling).
* **Infrastructure:** AWS (Cape Town region) for localized latency reduction.
* **Authentication** | Supabase Auth | Supports "Anonymous to Permanent" user conversion post-payment. |
* **Payments** | Flutterwave API | Unified gateway for Stripe (Cards/Apple Pay) and MTN/Orange Mobile Money. |

## 3. Business Logic & Revenue Model
The platform operates as the merchant of record for every booking, holding guest funds in escrow and reconciling payouts to property owners after stays complete.

* **Commission:** CommuneHub retains a **15% commission** on the total value of every completed booking.
* **Owner Payout:** Owners receive **85%** of the booking total, disbursed after the guest's confirmed check-in.
* **Escrow:** All guest payments are held in a platform-controlled escrow until the booking reaches the `COMPLETED` state. No funds are released to owners prior to check-in.
* **Refund Path:** Declined or cancelled bookings are routed through manual Admin Review before refund (see §4). This is a deliberate Phase 1 choice to retain control over partial refunds, disputes, and Mobile Money reversal idiosyncrasies.

## 4. Booking Lifecycle & State Machine
Every booking is governed by a strict state machine that enforces the approval, payout, and refund rules above.

| State | Trigger | Next State(s) |
| :--- | :--- | :--- |
| `PENDING_OWNER_APPROVAL` | Payment captured from guest | `CONFIRMED`, `DECLINED_PENDING_REFUND` |
| `CONFIRMED` | Owner accepts the booking | `COMPLETED`, `DECLINED_PENDING_REFUND` (cancellation) |
| `DECLINED_PENDING_REFUND` | Owner rejects, or admin-initiated cancellation | `REFUNDED` |
| `REFUNDED` | Admin manually processes refund | — (terminal) |
| `COMPLETED` | Guest checks in (or stay window closes) | — (terminal); triggers owner payout |

**Manual Approval:** No automatic confirmations in Phase 1 — every booking requires explicit owner action to move from `PENDING_OWNER_APPROVAL` to `CONFIRMED`.

**Manual Refunds:** Refunds are processed by an admin rather than automatically, to handle disputes and the irregularities of MoMo / Orange Money reversal flows.

## 5. MVP UX Flow — First 10 Screens
The MVP user experience is anchored around ten core screens spanning guest, owner, and admin journeys. Cameroon is the default country across all flows; the design must accommodate future country expansion.

### 5.1 Homepage (Cameroon preselected)
*First impression and primary conversion point.*
* CommuneHub logo
* Search bar: country (Cameroon, preselected), city dropdown, date picker (check-in / check-out), guests selector
* Property categories: Guest Houses, Hotels, Furnished Apartments
* Featured cities, featured properties
* Footer: About, Contact, Terms, Privacy

### 5.2 City Selection Modal
*Quick city pick within Cameroon.*
* Initial cities: Douala, Yaoundé, Bamenda, Buea, Limbe
* Modal-based selection, designed to extend to additional countries

### 5.3 Property Listings Page
*Search results based on city, dates, and filters.*
* Filters: city, price range, property type
* Property cards: thumbnail, name, price/night, type badge, short location text

### 5.4 Property Details Page
*Help the guest decide to book.*
* Photo gallery
* Property name and location
* Price per night
* Description, amenities list
* Map / location indicator
* Availability calendar
* Book Now button
* Host summary

### 5.5 Booking Form Page
*Collect guest information before payment.*
* Fields: full name, email, phone number, optional notes
* Price breakdown: nights × price/night → total
* Action: Continue to Payment

### 5.6 Payment Method Selection Page
*Choose preferred payment option.*
* Card payment (Stripe via Flutterwave)
* MTN Mobile Money
* Orange Money
* Each option: logo, short description, security indicator

### 5.7 Payment Confirmation Page
*Confirm successful payment and next steps.*
* Booking status: `PENDING_OWNER_APPROVAL`
* Booking summary
* Estimated host response time
* Notice indicating account auto-creation (Supabase anonymous-to-permanent flow)
* Button: View My Bookings

### 5.8 Owner Dashboard — Home
*Quick overview of activity for owners.*
* Widgets: new booking requests, upcoming bookings, earnings summary, notifications

### 5.9 Owner Booking Approval Screen
*Approve or decline incoming bookings.*
* Shown: guest name, stay dates, total booking amount, owner payout amount (85%)
* Actions: Approve / Decline (Decline routes to `DECLINED_PENDING_REFUND` per §4)

### 5.10 Admin Dashboard — Overview
*Full platform control for CommuneHub admin.*
* Metrics & modules: total properties, pending owner approvals, pending property approvals, total bookings, total commission earned, payment and payout alerts

## 6. Critical "Cameroon-First" Requirements
To succeed in the local market, the following features are non-negotiable:
* **Localized Payments:** Mandatory integration with **MTN Mobile Money (MoMo)** and **Orange Money** via Flutterwave or Paystack.
* **Offline-First Capabilities:** Data caching for browsing listings during intermittent 3G/4G connectivity.
* **Dual-Language Support:** Full localization in English and French.
* **Trust & Verification:** Manual verification flow for owners and GPS-coordinate-based location tagging (to bypass lack of formal street addresses).

## 7. Development Workflow: Spec-Driven Development
We will leverage **Claude Code** and **OpenSpec** to maintain the project:
1.  **Shared Types:** `packages/shared-types` will house the "Single Source of Truth" for all data models, with Prisma-generated types re-exported for end-to-end type safety between server and client.
2.  **Modular Tasks:** Implementation will follow the `/opsx` protocol: Spec -> Plan -> Task -> Code.
3.  **Performance Budgets:** Strict limits on image sizes (WebP format) and bundle sizes to accommodate expensive/slow data plans.

## 8. Immediate Milestone Roadmap
| Priority | Milestone | Key Task |
| :--- | :--- | :--- |
| **01** | **Monorepo Setup** | Initialize Turborepo with Expo (apps/mobile) and Express (apps/server). |
| **02** | **Core Schema** | Define the `Property` model (Price in XAF, Amenities, Location). |
| **03** | **Owner Portal** | Build the "List Your Property" responsive flow. |
| **04** | **Booking Engine** | Implement the "Request to Book" logic with Mobile Money webhooks. |

---

## 9. Risk Mitigation
* **Connectivity:** Use of optimistic UI updates to ensure the app feels fast even when the network is slow.
* **Market Entry:** Outreach strategy focuses on Douala and Yaoundé hubs first to build a dense listing inventory.
