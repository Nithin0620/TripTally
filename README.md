# TripTally

**TripTally** is a full-stack, collaborative trip planning, AI itinerary generation, and group expense settlement platform built with **Next.js 14 (App Router)**, **TypeScript**, **Supabase (PostgreSQL)**, and the **Vercel AI SDK**. It unifies destination discovery, multi-day itinerary building, interactive Mapbox mapping, receipt OCR, and automated debt settlement in a single web application.

---

## Table of Contents

1. [Core Functionalities](#core-functionalities)
2. [High-Level System Architecture](#high-level-system-architecture)
3. [AI Agent Workflow & Orchestration](#ai-agent-workflow--orchestration)
4. [System Design Decisions](#system-design-decisions)
5. [Project Structure](#project-structure)
6. [API Surface Overview](#api-surface-overview)
7. [Tech Stack](#tech-stack)
8. [Getting Started](#getting-started)
9. [Available Scripts](#available-scripts)
10. [Database & Documentation](#database--documentation)

---

## Core Functionalities

### 1. Collaborative Trip & Itinerary Management
- **Trip Workspace (`/dashboard`, `/trips/[tripId]`):** Create trips with destinations, date ranges, and budgets; switch between upcoming and past trips; and manage trip lifecycles.
- **Day-by-Day Timeline (`activity.service.ts`):** Add, reorder, edit, and remove scheduled activities with timestamps, locations, durations, and notes.
- **Member Invitations (`/join/[tripId]`):** Generate shareable invite links and email invitations, accept/reject invites, and manage collaborator roles.
- **Reusable Templates (`/templates`):** Publish public or private trip blueprints with itineraries and budget ranges, clone templates into new trips with automatic date shifting, and browse community reviews.

### 2. Group Expense Tracking & Settlement Engine
- **Shared Expense Ledger (`/expenses/[tripId]`, `expense.service.ts`):** Log expenses in multiple currencies, assign payers, and split costs among trip members.
- **Receipt OCR & Attachments (`/api/receipts`):** Upload receipt images to **Cloudinary** and extract line items/totals to accelerate expense entry.
- **Debt Simplification (`settlement.service.ts`):** Compute per-member net balances (total paid vs. total expensed) and generate minimal settlement payment plans (`payments`) to square up balances without spreadsheets.

### 3. AI Trip Planner & In-Trip Assistant
- **End-to-End AI Planner (`/ai-planner`):** Accepts origin, destination, travel/return dates (with automatic inclusive day & duration calculation), traveler count, cabin class, currency, budget, vibe, and interests.
- **Iterative Refinement & Versioning (`/api/ai/plan/refine`, `/api/ai/plan/version`):** Refine generated plans with natural-language instructions while preserving version history (`planId` + `version`).
- **Travel Style Profiles (`/api/ai/travel-style`):** Persist user preferences (vibes, interests, budget tier) for future AI generations.
- **In-Trip AI Drawer (`TripAIAssistantDrawer.tsx`, `/api/trips/[tripId]/ai/ask`):** Context-aware assistant that reads the active trip's itinerary, members, and context (`trip-context.ts`) to answer questions and suggest adjustments.

### 4. Destination Exploration & Interactive Maps
- **Explore Hub (`/explore`, `/explore/[placename]`, `/place/[placename]`):** Search curated destinations, filter by category, use live autocomplete (`/api/explore/autocomplete`), and dynamically generate place guides with **Unsplash** imagery.
- **Interactive Mapping (`/map`, `TripActivityMap.tsx`):** Plot trip activities and destination markers with **Mapbox GL**, geocoding (`place-geocoding.ts`), and interactive popups.

### 5. Authentication, Ratings & Notifications
- **Authentication:** Email/password registration with email verification (`/verify-email`), password reset (`/forgot-password`, `/reset-password`), and **Google Identity Services** OAuth (`/api/auth/google`), backed by `jose` HS256 JWTs stored in `HttpOnly`, `SameSite=Lax` cookies.
- **Ratings & Notifications (`/notifications`):** Rate templates and places (`/api/ratings`), and receive in-app notifications (`notification.service.ts`).
- **UI & Motion:** Custom editorial design system (`globals.css`), Framer Motion transitions, and **Lenis** smooth inertial scrolling (`SmoothScroll.tsx`) across all routes.

---

## High-Level System Architecture

TripTally uses a **modular monolith** architecture hosted on Next.js, separating HTTP routing, edge rate limiting, domain services, AI orchestration, and data persistence.

```mermaid
flowchart TB
    subgraph Client["Browser Client (Next.js App Router + React 18)"]
        UI["Pages & Components\n(Hero, Dashboard, AI Planner, Maps, Expenses)"]
        AuthCtx["AuthContext\n(Session & Cookie State)"]
        Lenis["SmoothScroll (Lenis)\n+ Framer Motion"]
    end

    subgraph Edge["Next.js Edge Middleware"]
        RL["Rate Limiter\n(src/middleware.ts)\n/api/auth, /api/ai, /api/explore"]
    end

    subgraph Server["Next.js Route Handlers & Domain Services"]
        API["REST API Routes\n(/api/trips, /api/expenses, /api/ai, /api/templates)"]
        AuthMW["Auth Guard & JWT\n(src/middleware/auth.ts, lib/jwt.ts)"]
        Services["Domain Services\n(trip, activity, expense, settlement, explore)"]
        AIAgent["AI Agent Orchestrator\n(src/lib/ai/agent.ts)"]
    end

    subgraph Data["Data & External Integrations"]
        Supa[("Supabase PostgreSQL\n(Users, Trips, Activities, Expenses,\nTemplates, AI Plans, Ratings)")]
        LLM["LLM Providers\n(Groq & Google Gemini)"]
        Ext["External APIs\n(Mapbox, Cloudinary, Unsplash,\nRapidAPI, Weatherstack, Nodemailer)"]
    end

    UI --> AuthCtx
    UI --> API
    API --> RL --> AuthMW
    AuthMW --> Services
    AuthMW --> AIAgent
    Services --> Supa
    Services --> Ext
    AIAgent --> LLM
    AIAgent --> Ext
    AIAgent --> Supa
```

---

## AI Agent Workflow & Orchestration

The AI Trip Planner (`src/lib/ai/`) is designed around **tool-augmented generation** with **automatic provider fallback** and a **deterministic safety net**, ensuring the planner remains functional even if an external API or LLM provider degrades.

```mermaid
flowchart TD
    Req["POST /api/ai/plan\n(Destination, Dates, Origin,\nBudget, Vibe, Currency)"] --> Guard["Rate Limit & Zod\nSchema Validation"]
    Guard --> Router["Provider Router\n(provider.ts:\nGroq <-> Gemini Fallback)"]
    Router --> Agent["Trip Planning Agent\n(agent.ts via Vercel AI SDK)"]

    subgraph Tools["Zod-Validated Agent Tools (safeTool)"]
        T1["find_places\n(Curated DB + AI + Ranking)"]
        T2["get_weather\n(Forecast / Conditions)"]
        T3["get_transport\n(Routes & Transit)"]
        T4["get_hotels\n(Accommodations)"]
        T5["get_rentals\n(Vehicle Rentals)"]
        T6["convert_currency\n(FX Conversion)"]
    end

    Agent <--> Tools
    Agent --> Assemble["Itinerary Assembler\n(itinerary.ts + ranking.ts)"]
    Router -. "If LLM unconfigured\nor tool-call fails" .-> Det["Deterministic Fallback\n(Direct Tool Execution)"]
    Det --> Assemble
    Assemble --> Persist["Persistence & Cache\n(persistence.ts + cache.ts\nVersioned Plan in Supabase)"]
    Persist --> Res["Structured PlanResult\n(Days, Places, Hotels,\nTransport, Weather, Meta)"]
```

### Key Agent Components
- **`provider.ts` (Multi-Provider Router):** Configures **Groq** (`@ai-sdk/groq`) and **Google Gemini** (`@ai-sdk/google`) model chains, deduplicates models, enforces per-request timeouts and retries, and records telemetry.
- **`agent.ts` (Tool-Calling Orchestrator):** Exposes six strongly typed tools (`find_places`, `get_weather`, `get_transport`, `get_hotels`, `get_rentals`, `convert_currency`) wrapped in `safeTool()` so individual tool errors produce non-blocking warnings rather than crashing the entire plan.
- **`ranking.ts` & `itinerary.ts`:** Scores candidate places against user vibes/interests and distributes them cleanly across `num_days` time slots.
- **`cache.ts`, `rate-limit.ts`, & `observability.ts`:** Caches repeat tool lookups, protects AI endpoints from abuse, and tracks request/error metrics (`/api/ai/health`).
- **`persistence.ts`:** Saves generated plans with unique `planId`s and supports versioned refinements (`/api/ai/plan/refine`, `/api/ai/plan/save`, `/api/ai/plan/version`).

---

## Authentication & Request Lifecycle

```mermaid
sequenceDiagram
    participant B as Browser (AuthContext)
    participant MW as Edge Middleware (rateLimit)
    participant Auth as /api/auth/* (login / google)
    participant Sess as /api/auth/session
    participant DB as Supabase PostgreSQL

    B->>MW: POST /api/auth/google (or /login)
    MW->>Auth: Forward (if within rate limit)
    Auth->>DB: Verify credentials / Google ID token & upsert user
    Auth-->>B: 200 OK + Set-Cookie: auth_token (HttpOnly, SameSite=Lax)
    B->>Sess: GET /api/auth/session (credentials: include)
    Sess->>Sess: Verify HS256 JWT (jose)
    Sess->>DB: Fetch fresh user profile
    Sess-->>B: { user, authenticated: true }
```

---

## Core Data Model

TripTally persists relational and AI planning state in **Supabase (PostgreSQL)**:

- **Identity & Preferences:** `users` (profile, `email_verified`, avatar), `travel_styles` (saved vibes, interests, budget tier).
- **Trips & Collaboration:** `trips` (destination, dates, budget, currency), `trip_members` (collaborator roles), `trip_invites` (token/email invitations).
- **Itineraries & Templates:** `activities` (day index, timestamps, location, ordering), `templates` (reusable JSON itineraries, `is_public`), `ratings` (target type, score, review).
- **Expenses & Settlements:** `expenses` (payer, amount, currency, category), `expense_splits` (per-member shares), `receipts` (Cloudinary URL + OCR metadata), `settlements` (recorded repayments).
- **AI & Notifications:** `ai_plans` (`planId`, versioned itinerary snapshots, refinement history), `notifications` (activity/invite alerts).

---

## System Design Decisions

| Concern | Design Choice | Rationale |
| --- | --- | --- |
| **API Communication** | Relative `/api/...` paths in `ApiClient` (`src/lib/api/client.ts`) | Eliminates cross-origin cookie/CORS issues when frontend and API routes share the same Next.js deployment. |
| **Session Security** | `HttpOnly`, `SameSite=Lax` JWT cookies (`src/lib/jwt.ts`) | Prevents XSS token theft while preserving session cookies across OAuth/navigation flows (`Secure` in production). |
| **Database Access** | Server-side `supabaseAdmin` proxy (`src/lib/supabase.ts`) | Lazily initializes the service-role client on the server without exposing `SUPABASE_SERVICE_ROLE_KEY` to browser bundles. |
| **Edge Protection** | IP-based rate limiting in `src/middleware.ts` | Throttles sensitive endpoints (`/api/auth/*`, `/api/ai/*`, `/api/explore/*`) before hitting database or LLM quotas. |
| **AI Resilience** | `safeTool` isolation + deterministic fallback | Guarantees a usable itinerary even when third-party weather/hotel/LLM APIs time out or lack keys. |
| **Smooth Scrolling** | Global `Lenis` provider (`SmoothScroll.tsx`) | Delivers inertial delayed scrolling across all pages while exempting Mapbox canvases and modal dialogs. |

---

## Project Structure

```text
src/
  app/
    ai-planner/           AI trip planner wizard & versioned results
    api/                  REST endpoints (auth, trips, activities, expenses, settlement, ai, explore, templates, receipts, ratings, notifications)
    dashboard/            User trip dashboard & creation modal
    expenses/[tripId]/    Group expense ledger & settlement breakdown
    explore/              Destination search, categories & place detail views
    map/                  Interactive Mapbox exploration view
    templates/            Curated & community trip templates
    trips/[tripId]/       Collaborative trip workspace, timeline & AI drawer
    login/, register/     Auth pages (email/password + Google OAuth)
  components/             Feature-organized React components & UI primitives
  contexts/               AuthContext (session restoration & auth actions)
  hooks/                  Custom hooks (useGoogleSignIn, useToast, etc.)
  lib/
    ai/                   AI agent, provider router, tools, prompts, schemas, cache, observability
    api/                  Typed frontend API client wrappers
    jwt.ts, supabase.ts   Auth token utilities & Supabase clients
  middleware/             Server route auth guard (`authenticateUser`)
  middleware.ts           Next.js Edge rate-limiting middleware
  models/                 Domain models & validation
  services/               Core business logic (trip, activity, expense, settlement, explore, rating, notification)
  types/                  Shared TypeScript interfaces
sql/                      Supabase schema & incremental SQL migrations
docs/                     Backend API reference, design system & status reports
```

---

## API Surface Overview

| Group | Base Path | Responsibilities |
| --- | --- | --- |
| **Auth** | `/api/auth/*` | Register, login, Google OAuth, logout, session check, email verification, password reset |
| **Trips & Members** | `/api/trips/*` | Trip CRUD, invite links, email invites, accept/reject invites, in-trip AI `/ai/ask` |
| **Activities** | `/api/activities/*` | Day-by-day activity CRUD and timeline ordering |
| **Expenses & Settlement** | `/api/expenses/*`, `/api/settlement/*`, `/api/receipts/*` | Expense logging, split calculation, debt simplification, receipt OCR upload |
| **AI Planner** | `/api/ai/*` | Plan generation, refinement, saving, versioning, travel-style profiles, health check |
| **Explore & Map** | `/api/explore/*` | Place search, categories, autocomplete, dynamic place generation |
| **Templates & Ratings** | `/api/templates/*`, `/api/ratings/*` | Template publishing, cloning into trips, reviews & star ratings |
| **Notifications** | `/api/notifications/*` | In-app notification listing and read-state management |

---

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling & Motion:** Tailwind CSS, Framer Motion, Lenis (`lenis`), Lucide Icons
- **Database & Auth:** Supabase (PostgreSQL), `jose` (JWT), `bcryptjs`, `google-auth-library`
- **AI & Orchestration:** Vercel AI SDK (`ai`), `@ai-sdk/groq`, `@ai-sdk/google`, `zod`
- **Maps, Media & Charts:** `mapbox-gl`, `cloudinary`, `unsplash-js`, `recharts`, `nodemailer`

---

## Getting Started

### Prerequisites
- Node.js 18+ and `npm`
- A Supabase project with `sql/supabase_complete_schema.sql` applied

### Installation & Setup
```bash
git clone <your-repo-url>
cd TripTally
npm install
cp .env.example .env.local
```

Configure `.env.local` (and your hosting provider's **Config** vs. **Sensitive** environment variables):
- **Public (`NEXT_PUBLIC_*`):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_MAPBOX_TOKEN`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_APP_URL`
- **Server-only (Sensitive):** `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `CLOUDINARY_*`, `SMTP_*` / `EMAIL_*`, `UNSPLASH_ACCESS_KEY`, `RAPIDAPI_KEY`, `WEATHERSTACK_API_KEY`

```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |

---

## Deployment Notes

- **Environment Variable Classification:** Set `NEXT_PUBLIC_*` variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_MAPBOX_TOKEN`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_APP_URL`) as **Config** (public) on your hosting platform, and keep `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `GROQ_API_KEY`, `GEMINI_API_KEY`, and SMTP/API secrets as **Sensitive**.
- **Same-Origin API Requests:** Leave `NEXT_PUBLIC_API_URL` unset in production so `ApiClient` resolves `/api/*` relative to the active deployment origin, keeping HTTP-only auth cookies and CORS aligned.
- **Security Headers (`next.config.js`):** Configures `Content-Security-Policy` (`connect-src 'self' https: wss:`, Mapbox, Google Identity) and `Cross-Origin-Opener-Policy: same-origin-allow-popups` on `/login` and `/register` for Google Sign-In popups.

---

## Database & Documentation

- **SQL Migrations (`sql/`):** Start with `sql/supabase_complete_schema.sql` for a fresh database, then apply any feature migrations as needed.
- **Docs (`docs/`):**
  - `docs/backend.md` — Detailed backend API specification
  - `docs/DESIGN_SYSTEM.md` — Design tokens and UI conventions
  - `docs/PHASE_PLAN.md` — Development roadmap
  - `docs/TRIP_PLANNER_STATUS_REPORT.md` — Feature status report
