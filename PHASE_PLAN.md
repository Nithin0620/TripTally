# TripTally Completion Plan — 10 Phases

This plan converts the feature-gap audit into 10 executable phases.

- **AI work is isolated in Phase 7.** No other phase touches AI prompts, generators, planners, or model provider code.
- **Phase 8 is `UI Enhancement / Reorganising`.**
- Recommended order: **1 → 2 → (3, 4, 5, 6, 7 in parallel) → 8 → 9 → 10**.
- Rough remaining effort split: **10 / 8 / 8 / 10 / 10 / 14 / 14 / 10 / 8 / 8**.

---

## Phase 1 — Critical Runtime Contract Repairs

**Goal:** Make the already-built UI actually load and save data.

**Tasks**
- Make `GET /api/trips/[tripId]` return `activities` and `expenses` alongside `trip` and `members`.
  - `src/app/api/trips/[tripId]/route.ts:46,52`
  - `src/services/trip.service.ts:57-79`
  - `src/lib/api/trips.ts:20-25`
  - `src/app/trips/[tripId]/page.tsx:95-105`
- Fix activity PUT/DELETE/reorder contract mismatch.
  - Client omits `trip_id` on PUT and sends no body on DELETE: `src/lib/api/activities.ts:19-67`, `src/lib/api/client.ts:104-106`
  - Server requires `{ id, trip_id, ... }`: `src/app/api/activities/route.ts:105-107,154-160`
- Fix expense DELETE contract mismatch.
  - `src/lib/api/expenses.ts:49-51`
  - `src/app/api/expenses/route.ts:254-259`
  - Add ownership/trip guard to delete RPC: `sql/supabase_expense_transaction_functions.sql:112-121`
- Add one shared contract test/smoke checklist for create/update/delete across trips, activities, expenses.

**Done when**
- Trip detail page renders saved itinerary and expenses.
- Activity add/edit/complete/reorder/delete all persist.
- Expense delete persists and rejects non-members.

---

## Phase 2 — Core Data Model + Trip/Expense Fields

**Goal:** Fill schema/type/API/form gaps that block other work.

**Tasks**
- Add real `destination` field to trips: schema, types, create/edit forms, API validation, dashboard display.
  - `sql/supabase_complete_schema.sql:58-67`
  - `src/types/index.ts:34-45,155-163`
  - `src/models/trip.ts:4-13`
  - `src/app/dashboard/page.tsx:420-428`
- Add start/end date validation (`start_date <= end_date`) in API and UI.
  - `src/app/api/trips/route.ts:74-75`
- Add expense fields: user-supplied `expense_date`, separate `description`, `tags`.
  - `sql/supabase_expense_invites_migration.sql:32-44`
  - `src/components/expenses/AddExpenseModal.tsx:37,166,245-289`
  - `src/components/expenses/ExpenseCard.tsx:62-69`
- Add expense-level currency/rate columns for later conversion logic.
  - `sql/supabase_currency_migration.sql:5`
- Add latitude/longitude inputs to activity creation, not only editing.
  - `src/components/trips/AddActivityModal.tsx:75-81`
  - `src/components/trips/EditActivityModal.tsx:116-135`

**Done when**
- DB schema, TypeScript types, APIs, and forms agree on every field.
- No UI label is faking a missing field.

---

## Phase 3 — Itinerary, Maps & Exports Reliability

**Goal:** Finish day-by-day behaviour and location features.

**Tasks**
- Add activity conflict/overlap detection using existing time parser.
  - `src/utils/activity.ts:106-116`
  - `src/components/trips/DayByDayItinerary.tsx:53-97`
- Persist completion checkboxes after Phase 1 fixes.
- Fix map marker refresh bug.
  - `src/components/trips/TripActivityMap.tsx:94-103`
- Add geocode/geolocation entry points and wire nearby suggestions into activity creation.
  - `src/hooks/usePlaces.ts:81-125`
- QA export outputs: PDF print flow, `.ics`, itinerary CSV escaping/date grouping.
  - `src/utils/export.ts`
  - `src/app/trips/[tripId]/page.tsx:340-380`

**Done when**
- Itinerary behaves correctly under overlapping times, completion, reorder, and export.
- Map shows markers reliably after data loads or changes.

---

## Phase 4 — Auth & Account Completion

**Goal:** Close login/account gaps.

**Tasks**
- Implement real email verification: token issuance, email send, verification page, expiry, resend.
  - `src/app/api/auth/verify/route.ts:4-43`
- Reject unverified Google accounts where `email_verified` is false.
  - `src/app/api/auth/google/route.ts:43-49`
- Implement password reset request + confirm flow.
  - `src/app/login/page.tsx:123-125`
- Add profile view/update, avatar upload, password change, account deletion, GDPR/data export.
  - `src/components/Navbar.tsx:35-42,98-101`
  - `src/app/api/auth/google/route.ts:111-116`
  - Existing upload patterns: `src/app/api/receipts/route.ts:50`, `src/app/api/trips/[tripId]/cover/route.ts:66`

**Done when**
- A user can verify, recover, edit, and delete their account without placeholders.

---

## Phase 5 — Collaboration & Realtime Completion

**Goal:** Finish shared-trip behaviour.

**Tasks**
- Add member list with role display, role-change, and remove-member endpoints/UI.
  - `src/middleware/role.ts:8-68`
  - `src/app/api/trips/accept-invite/route.ts:57-61`
- Open email invite from the trip page, not only shareable link.
  - `src/app/trips/[tripId]/page.tsx:274-281,886-893`
  - `src/components/expenses/InviteSection.tsx:44-54`
- Keep broadcast chat, but add `postgres_changes` refetch so persisted messages never go stale.
  - `src/hooks/useTripChat.ts:25-54`
- Add typing indicators.
  - `src/components/trips/TripChatDrawer.tsx:219-248`
- Add trip-scoped activity feed that reads notifications created in Phase 9.
  - `src/components/notifications/NotificationCenter.tsx:38-47`

**Done when**
- Owners/editor/viewer flows are visible and enforced in UI.
- Chat and presence survive reloads and multi-user updates.

---

## Phase 6 — Finance Completion

**Goal:** Finish money features without touching AI code.

**Tasks**
- Fix settlement correctness: status column, remove hardcoded “Pending”, fix balance labels, return `totalExpensed`.
  - `src/app/trips/[tripId]/page.tsx:713-715`
  - `src/components/expenses/BalanceSummary.tsx:20-22,73`
  - `src/app/api/settlement/[tripId]/route.ts:48-58`
  - `sql/supabase_settlement_payments_migration.sql:5-16`
- Add payment reminders using the notification service wired in Phase 9.
  - `src/services/notification.service.ts:11-70`
- Wire receipt upload/delete UI and fix helper payload.
  - `src/components/expenses/ReceiptUpload.tsx:103-108`
  - `src/lib/api/misc.ts:80-86`
  - `src/app/api/receipts/route.ts:16-78,83-145`
- Add OCR extraction path and stop storing `extracted_text: null` by default.
  - `src/app/api/receipts/route.ts:62`
- Add `shares` split type, conversion rates, expense-level currency formatting, remove hardcoded `$`.
  - `src/utils/splitCalculator.ts:66-108`
  - `src/utils/currency.ts:7-36`
  - `src/app/expenses/[tripId]/page.tsx:150,253`
  - `src/components/expenses/ExpenseCard.tsx:38`
- Render per-day analytics and add average metric.
  - `src/components/expenses/ExpenseAnalytics.tsx:73-87,189-250`

**Done when**
- Balances, settlement history, receipts, splits, analytics, and currency are trustworthy.

---

## Phase 7 — AI Systems

**Goal:** One dedicated phase for **all AI work**. No other phase modifies AI code.

**Architecture decision:** stay in Next.js/TypeScript with Vercel AI SDK (`ai`, `@ai-sdk/groq`, `@ai-sdk/google`) + Zod. NexTrip (`lalitchandra00/NexTrip`) is used as an architecture reference for tool isolation, parallel provider calls, structured itinerary assignment, deterministic fallbacks, model fallback chains, and partial-success responses — not as a second Python/FastAPI service.

**Sub-phase order:** 7.1 → 7.2 → 7.3 → 7.4 → 7.5 → 7.6 → 7.7. Do not start a later sub-phase before the previous one is verified.

**Implementation gate:** start 7.1 only after explicit confirmation.

---

### 7.1 — Foundations: schemas, provider, cache, rate limiting, config

**Goal:** Create the shared AI foundation so no endpoint owns its own provider/prompt/parsing code.

**Tasks**
- Add `ai`, `@ai-sdk/groq`, `@ai-sdk/google`, `zod`; remove unused `openai` dependency if nothing imports it.
  - `package.json:24`
- Create `src/lib/ai/schemas.ts`: Zod request/response/tool/itinerary schemas, replacing the loose interfaces in `src/app/api/ai/plan/route.ts:3-30`.
- Create `src/lib/ai/provider.ts`: Groq primary (`GROQ_MODEL`) + Gemini fallback (`GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`), request timeout, retry, no raw error leakage.
- Create `src/lib/ai/prompts.ts` with versioned prompts and `src/lib/ai/observability.ts` with request id, model, prompt version, latency, token/cost logging.
- Create `src/lib/ai/cache.ts`: hash-based cache key helper and read/write adapter for `ai_generation_cache`.
- Consolidate rate limiting into one limiter used by both AI and explore routes; add `/api/ai/:path*` to the middleware matcher.
  - `src/middleware.ts:4-31`, `src/lib/rateLimit.ts`, `src/middleware/rate-limit.ts`
- Document all provider/env vars and fallback behaviour in `.env.example`.
  - `.env.example:3-7`
- Convert `src/lib/groq.ts`, `src/lib/explore-ai.ts`, `src/lib/openai.ts` into thin re-exports so existing callers keep working.

**Done when**
- One provider layer, one schema layer, one cache helper, one rate limiter exist.
- No endpoint calls Groq directly with `fetch`.
- Env vars are documented and missing-key behaviour is deterministic.

---

### 7.2 — Tool layer + itinerary engine

**Goal:** Port the useful NexTrip mechanics into server-side tools the agent can call.

**Tasks**
- Create tool modules under `src/lib/ai/tools/`:
  - `places.ts`: DB-first via `src/lib/places-db.ts`, web-search fallback, dedupe by `normalized_name`.
  - `weather.ts`: Weatherstack / keyless fallback adapter.
  - `transport.ts`: train, flight, bus normalization; rentals optional.
  - `hotels.ts`, `rentals.ts`, `currency.ts`.
  - `explore.ts`: wrappers around existing explore generators so routes share one implementation.
- Create `src/lib/ai/itinerary.ts` ported from NexTrip `backend/tools/places/itinerary.py`:
  - extract about `num_days * 2` places, capped at 30;
  - LLM structured extraction with deterministic heuristic/page-heading fallback;
  - LLM day assignment grouped by area with deterministic bucket fallback;
  - slots from 09:00, 15 min same-area / 30 min cross-area buffers, 13:00 lunch break, max 3 places/day, free-day handling.
- Normalize all tool results into JSON-safe shapes with per-tool `error` fields instead of throwing the whole request.

**Done when**
- Every tool works independently with mocked data and returns `{ data, error, source, cached }`.
- Itinerary output is deterministic when the LLM is unavailable.
- No place is duplicated by normalized name.

---

### 7.3 — Agents + upgraded `POST /api/ai/plan`

**Goal:** Replace the single-shot prompt with a tool-calling orchestrator that degrades gracefully.

**Tasks**
- Create `src/lib/ai/agent.ts`:
  - `TripPlanningAgent` with tools from 7.2 and instruction: call tools, do not invent facts, report partial failures.
  - `ItineraryBuilderAgent` using structured schemas from 7.1.
- Upgrade `src/app/api/ai/plan/route.ts`:
  - accept `from_location`, explicit `travel_date`/`startDate`/`endDate`, `num_days`, `adults`, `cabin_class`, `currency`, `include_hotels`, `include_rentals`, `country_of_residence`, `interests[]`, plus existing `duration`/`budget`/`vibe`;
  - run agent, itinerary, transport, weather via `Promise.allSettled` with timeouts;
  - return `{ status: "success" | "partial", success, plan, itinerary, transport, weather, hotels, meta, error? }`;
  - remove hardcoded "India"/INR assumptions from the prompt.
- Add `GET /api/ai/health` for provider/config status only.

**Done when**
- A failed weather/transport provider still returns a usable itinerary with `status: "partial"`.
- Generated plan is schema-validated and currency-aware.
- `/api/ai/plan` has rate limit, cache, observability, and no direct Groq fetch.

---

### 7.4 — Plan persistence, refine, and transactional save

**Goal:** Make plans editable/versioned instead of one-shot and reset-only.

**Tasks**
- Add SQL migration for `ai_plans`, `ai_plan_refinements`, `ai_generation_cache`, `travel_style_profiles`, `place_interactions`; extend `places` with `source`, `sustainability_score`, `season_scores`.
  - follow patterns in `sql/supabase_places_migration.sql`, `sql/supabase_explore_search_migration.sql`
- Add `POST /api/ai/plan/refine`: load an existing plan, apply `instruction`, write a new refinement version.
- Add `GET /api/ai/plans/[planId]` for saved plan + refinement history with owner/member guard.
- Add `POST /api/ai/plan/save`: atomically create trip + activities + persist plan; replace client-side loop and swallowed errors.
  - `src/app/ai-planner/page.tsx:127-191`

**Done when**
- A generated plan can be reloaded, refined, versioned, and saved without losing earlier versions.
- Non-owners cannot read or refine another user's plan.
- Save failure is reported instead of silently ignoring failed activities.

---

### 7.5 — Planner UI rewire

**Goal:** Expose the new contract in the wizard and result view.

**Tasks**
- Consume HeroSection query params in the planner.
  - `src/components/HeroSection.tsx:19-24`
- Extend inputs: origin, travel dates, days, adults, cabin class, currency, interests, hotel/rental toggles; keep duration/budget/vibe.
  - `src/app/ai-planner/page.tsx:76-109,270-384`
- Render dated day slots, places overview, transport cards, weather strip, hotel cards, warnings for partial data.
  - `src/app/ai-planner/page.tsx:424-585`
- Add Regenerate, Refine (instruction box), Save version, and Create trip actions; replace start-over-only flow.
  - `src/app/ai-planner/page.tsx:193-198,445-447,571-573`
- Route Create trip through `POST /api/ai/plan/save`.

**Done when**
- Every generated field has a visible source and the user can refine without losing the original.
- Save/create trip uses the transactional endpoint.

---

### 7.6 — Explore AI hardening

**Goal:** Apply the 7.1 foundation to all explore AI endpoints.

**Tasks**
- Harden `POST /api/explore/generate`: Zod validation, dedupe by `normalized_name`, persist to `places`, enrich images, cache by category.
  - `src/app/api/explore/generate/route.ts:34-216`
- Harden `POST /api/explore/generate-place`: route-local rate limit, structured `state` extraction, cache-on-normalized-name, keep DB-first behaviour.
  - `src/app/api/explore/generate-place/route.ts:31-180`
- Harden `GET /api/explore/search`: single rate limiter, image enrichment for generated places, cache + dedupe.
  - `src/app/api/explore/search/route.ts:31-162`, `src/lib/explore-ai.ts:169-182`
- Make all three call `src/lib/ai/tools/places.ts` / shared prompts instead of duplicate Groq logic.
  - `src/lib/groq.ts`, `src/lib/explore-ai.ts`, `src/lib/openai.ts`

**Done when**
- Generated places persist with images, no duplicates, and per-endpoint rate limits.
- Search remains DB-first with a cached AI fallback.
- No duplicated prompt/JSON-parsing code remains.

---

### 7.7 — Future AI features + Phase 7 verification

**Goal:** Add the AI-adjacent features and close out the phase.

**Tasks**
- Travel-style quiz writing to `travel_style_profiles`, feeding planner prompts.
- Collaborative filtering from `place_interactions`.
- Seasonal recommendation scoring from `places.season_scores`.
- Sustainability scoring from `places.sustainability_score`, surfaced in place cards and ranking.
- Final cleanup: remove unused `openai` package if confirmed unused; ensure all AI logic lives in `src/lib/ai` and Phase 7 routes.
- Verification matrix: `/api/ai/plan`, refine, save, plan read, health, all explore AI endpoints, mocked provider failures, rate-limit responses 429, cache hits, dedupe.
- Run `npx tsc --noEmit --pretty false` and `npm run build`.

**Done when**
- Every AI endpoint has persistence/dedupe/rate-limit/caching behaviour.
- Planner can refine a saved plan and use optional live data.
- No AI logic remains duplicated outside this phase.

---

## Phase 8 — UI Enhancement / Reorganising

**Goal:** Visual polish and structure without backend logic.

**Tasks**
- Render FAQ and CTA sections; add pricing; activate inert CTAs.
  - `src/components/landing/FAQSection.tsx:6-29`
  - `src/components/landing/CTASection.tsx:9-80`
  - `src/components/DiscoverSection.tsx:134-136`
  - `src/components/PackageGeneratorSection.tsx:84-86`
- Add SEO/OG tags, sitemap, robots.
  - `src/app/layout.tsx:8-11`
- Polish dashboard empty/loading/filter/stats states after Phase 1 data fixes.
  - `src/app/dashboard/page.tsx:141-227,229-318`
- Polish trip page layout, modals, drawer, and responsive breakpoints.
- Reorganise components: shared `EmptyState`, `LoadingState`, `ErrorState`, consistent modal shell, landing folder cleanup.
- Add profile/settings entry points in navbar after Phase 4.

**Done when**
- Landing converts, dashboard is clear, trip page is readable on desktop/mobile, and component structure is consistent.

---

## Phase 9 — Notifications, Templates, Ratings & Content Ops

**Goal:** Wire content/event features and remove dead ends.

**Tasks**
- Call `createNotification` on invite sent/accepted, expense added/settled, trip updated, chat mention.
  - `src/services/notification.service.ts:11,43`
  - `src/app/api/notifications/route.ts:5-67`
- Fix or remove notification “View all” link to nonexistent `/notifications`.
  - `src/components/notifications/NotificationCenter.tsx:206-214`
- Add optional push/service-worker notifications.
- Seed prebuilt templates and make “Use Blueprint” create a trip from template data instead of redirecting only.
  - `src/app/templates/page.tsx:24-117`
  - `src/app/api/templates/route.ts:13-83`
  - `src/components/templates/TemplateCard.tsx:72-79`
  - `sql/supabase_complete_schema.sql:124-133`
- Add ratings/reviews/feedback table, API, and UI for trips/templates/places.
  - Currently only hardcoded stars: `src/components/TestimonialsSection.tsx:8-30`
- Maintain seeded place content without editing generated AI code.
  - `sql/supabase_places_migration.sql:40-625`

**Done when**
- Notifications are actually produced, templates are usable, and ratings/feedback persist.

---

## Phase 10 — Future Enhancements, Deployment & Final Verification

**Goal:** Non-AI future items, launch readiness, and final QA.

**Tasks**
- Add non-AI future enhancements: UGC submissions, photo contests, AR previews, CSR/sustainability content pages, weather/price display UI consuming Phase 7 providers.
- Complete deployment docs: real `README.md`, complete `.env.example`, Vercel + Supabase setup, SQL migration order, storage bucket policy.
  - `README.md:1`
  - `.env.example:3-7`
  - `backend.md:1455-1478`
- Harden security: HSTS/X-Frame-Options, CORS policy, rate-limit review.
  - `next.config.js:12-43`
  - `src/middleware.ts:4-31`
- Final verification matrix: auth, trip CRUD, itinerary CRUD, finance CRUD/settlement, explore, notifications, templates, AI planner, exports.
- Run and record:
  - `npx tsc --noEmit --pretty false`
  - `npm run build`
  - ESLint setup or explicit decision to skip.
- Prepare rollback steps for new SQL migrations.

**Done when**
- All 10 phases pass smoke tests and the project is deployable from a clean clone.
