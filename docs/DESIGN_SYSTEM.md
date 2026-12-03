# TripTally Design System — Sunset Peach & Mauve

This document defines the visual language, motion system, layout patterns, and reusable assets for **Phase 8 (UI Enhancement / Reorganising)**. All TripTally pages, copy, and features remain TripTally's own; this system governs how they look, move, and feel.

---

## 1. Color Palette & Surfaces

- **Page background gradient:**
  - `0vh → 115vh`: solid `#f7d9c6` (warm sunset peach)
  - `175vh`: blends to `#fbe7da`
  - bottom: blends to `#fdf0e7`
  - `html` background: `#f7d9c6` (so the hero bottom fade lands seamlessly with zero seam)
- **Hero top tint (mauve band behind nav):**
  - `linear-gradient(180deg, rgba(84,64,74,.42) 0%, rgba(84,64,74,.08) 26%, transparent 46%)`
- **Hero bottom fade (lowest 46%):**
  - `rgba(247,217,198,0)` → `rgba(247,217,198,.45)` at 45% → `rgba(247,217,198,.92)` at 82% → solid `#f7d9c6`
- **Text inks:**
  - Primary ink: `#1d1a1c`
  - Muted ink: `#5c5156`
  - Light muted ink: `#8a7f83`
- **Accents:**
  - Primary CTA / action orange: `#f39419`
  - Star rating yellow: `#f7c325`
  - Favorite / heart red: `#ff4d5e`
- **Surfaces & Shadows (for cards, popovers, inner workspace panels):**
  - Glass / floating bar: `rgba(255,255,255,.93)` with `0 18px 60px rgba(120,70,60,.16)`
  - Raised field tile: `#ffffff` with `0 8px 24px rgba(120,80,70,.14)`
  - Photo card shadow: `0 12px 30px rgba(110,60,50,.16)`
  - Frosted price/badge pill: `rgba(255,255,255,.82)` with `backdrop-filter: blur(6px)`, `border-radius: 6px`

---

## 2. Typography (`next/font/google`)

- **Urbanist** (`300, 400, 500, 600, 700, 800`):
  - All UI text, navigation, form controls, card titles, and giant hero titles.
  - Giant hero title treatment: `font-weight: 700`, `text-transform: uppercase`, `line-height: 0.9`, `white-space: nowrap`, vertical text-clipped gradient:
    `linear-gradient(180deg, rgba(255,255,255,.97) 0%, rgba(255,255,255,.86) 36%, rgba(255,255,255,.16) 100%)`
- **Gilda Display** (`400`):
  - High-contrast serif for section headings (`clamp(26px, 2.45vw, 36px)`) and feature/place detail headings (`~38px`).

---

## 3. Motion Curves & Custom Cursor

- **Easing tokens:**
  - `--ease: cubic-bezier(.65, 0, .35, 1)` — layout moves, rail reflows, shared-element flights
  - `--out: cubic-bezier(.16, 1, .3, 1)` — reveals, text rises, cursor size changes
- **Custom pointer-dot cursor** (desktop fine-pointer devices `@media (pointer: fine)`):
  - Native `cursor: none` on fine-pointer viewports; touch devices keep standard touch behavior.
  - Fixed `26px` circle in `rgba(72,62,68,.55)` following pointer via `transform: translate(x, y)`.
  - Clickable hover (`button`, `a`, cards, thumbnails, interactive fields): grows to `38px`, `rgba(72,62,68,.35)`.
  - Pressed state: `44px` hollow ring, transparent fill, `5px` border in `rgba(20,16,18,.9)`.
  - Transitions over `0.25s var(--out)`.
  - Optional `?rec` query param mode: `50px` base, `58px` hover, `62px` pressed ring (`7px` border).

---

## 4. Global Navigation Bar (`74px` tall)

- **Layout:** fixed, full-width, `height: 74px`, side padding `clamp(20px, 9.5vw, 170px)`.
- **Over hero (`scrollY <= 0.3 * vh` on landing):** transparent background, white text at `92%` opacity, `1px` bottom hairline `rgba(255,255,255,.28)`.
- **Scrolled / Inner pages (`scrollY > 0.3 * vh` or non-hero pages):** solid frosted peach `rgba(247,217,198,.86)` with `backdrop-filter: blur(14px)`, ink text `#1d1a1c`, hairline `rgba(29,26,28,.08)`. Transitions over `0.5s`.
- **Structure (TripTally links):**
  - Left: **TripTally** wordmark (`Urbanist 300`, `26px`) → `/` + `1×42px` vertical divider (`45%` opacity, `28px` margin) + quick-context selector (`Visitors` / `Travelers` with chevron).
  - Center: `Explore`, `AI Planner`, `Templates`, `Dashboard` (`14.5px`, `44px` gap) with `1.5px` left-in / right-out underline hover.
  - Right: `Plan a Trip` / `Create` action (`14px`), globe/currency icon, and user pill (`1.5px` border, `9px` radius, hamburger + `22px` circle avatar/silhouette linking to Profile & Auth).

---

## 5. Landing Hero & Signature Interactions (`src/app/page.tsx`)

- **Full-bleed viewport:** `100vh` (`min-height: 680px`), `overflow: hidden`, zero side margins.
- **3 stacked slides** with:
  - Full-bleed photo (`inset: -3%`, `cover`, base scale `1.04`), slow Ken Burns (`+0.0035/s` up to `12s`) + subtle pointer parallax (`±0.6%` X, `±0.5%` Y).
  - Top mauve tint + giant gradient-clipped title inside each slide so the wipe reveals title + photo together.
- **Volumetric clouds (`mix-blend-mode: screen`):**
  - Bottom cloud bank (`left/right -4%`, `bottom -6%`, `78%` hero height, `z-index: 7`): two masked copies drifting horizontally/vertically (`26s` and `34s`).
  - Top flipped cloud layer: fades in on scroll (`scrollY / (0.45 * vh)`) and rises as the user scrolls.
- **Misty right-to-left wipe (`1.25s`, `easeInOutCubic`, `requestAnimationFrame`):**
  - Auto-advances every `5.2s` or on thumbnail click.
  - Moving linear-gradient mask (`~35%` soft edge) + `34vw` vertical blush-white mist band (`rgba(255,236,226,.75)` → `transparent`, `blur(10px)`, opacity `sin(π·t) * 0.95`).
- **Right rail (`x = 85.5%`):**
  - 3 circular thumbnails on 2 thin concentric rings (`1.6px`, `rgba(255,255,255,.5)`), active `11.3vw` (`96–190px`), inactive `5.4vw` (`46–92px`), smooth `0.9s var(--ease)` reflow.
  - Connector bar + vertical bar + left-to-right clip-path caption reveal.
- **Floating Search Bar (`min(900px, 100% - 40px)`, `90px` tall, `radius: 26px`):**
  - 4 fields: Destination (`1.35×` wide), Check in (calendar popover), Check out (calendar popover), Travelers (Adults/Children stepper popover), plus black `40px` send button routing to `/explore` or `/ai-planner`.

---

## 6. Cards, Detail Flight & Inner Workspace Pages

- **Photo Cards:**
  - `aspect-ratio: 203 / 268`, `border-radius: 12px`, bottom dark gradient, frosted top-left price/tag pill, top-right `30px` heart button (with `1.35×` pop), bottom-left title + location + 5 yellow stars (`#f7c325`).
  - Hover: `-6px` lift, deeper shadow, `1.07` image zoom over `1.2s`.
  - Scroll-in stagger: `+40px` rise + fade, `90ms` per column.
- **Shared-Element Detail Transition (Explore / Place / Stay cards):**
  - Floating photo clone flies from card rect to detail main photo rect over `900ms` (`easeInOutCubic`, radius `12px → 10px`), swapping to high-res (`w=1400`) on land.
  - Detail layout: `290px` top peach band fading to white, breadcrumb, `1.18fr / 1fr` columns (photo + 3 interior thumbnails left; `Gilda Display` title, host/guide info, summary card, rating row, amenities/highlights right).
- **Inner App Pages (Dashboard, Trip Workspace, Expenses, AI Planner, Auth/Profile):**
  - Inherit the **warm peach/white palette, `Urbanist` + `Gilda Display` typography, `12px–18px` card radii, soft warm shadows (`rgba(110,60,50,.12–.16)`), and `#f39419` / `#1d1a1c` CTAs** while preserving dense workspace ergonomics (tables, forms, maps, charts, drawers).

---

## 7. Responsive Breakpoints

- **`≤ 1000px`:**
  - Collapse center nav links and secondary right action into mobile menu.
  - Card grids switch to `2` columns; detail layouts stack to `1` column.
- **`≤ 640px`:**
  - Nav shows logo + right-hand controls only.
  - Hero titles wrap cleanly (`13–14vw` within `80vw`); rail caption and connector hide while thumbnails and rings remain.
  - Search bar switches to `2×2` grid + full-width black send button.
  - No horizontal scrolling (`overflow-x: hidden`) anywhere.

---

## 8. Hybrid Image Strategy (Prompt HD Assets + TripTally Assets)

We will reuse the curated HD (`images.higgs.ai`) photography for the cinematic hero, volumetric clouds, featured showcase cards, and sample avatars, paired with TripTally's own database/place/trip images for dynamic user & explore content:

- **Hero Slides (`w=2400`):**
  - Slide 1 (Skyline & river): `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005348_d02f5076-330a-4062-960b-b000a310d6e4.png&w=2400&q=85`
  - Slide 2 (Teak river terrace): `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_2a7781a6-ffd1-48f1-bb19-051b67063047.png&w=2400&q=85`
  - Slide 3 (Temple architecture): `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_73725010-6ca6-46d8-a732-fc33275a02e0.png&w=2400&q=85`
- **Volumetric Cloud Layer (`w=2400`):**
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_6590354a-216c-40a2-9f84-93abe97dc7b1.png&w=2400&q=85`
- **Rail Thumbnails (`w=400`):**
  - Tuk-tuk: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_2697af01-b81b-4c9e-bb4f-7200cb1aa1e8.png&w=400&q=85`
  - Floating market: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_e2768ec3-714b-47bc-b03e-4fc6794d5dd9.png&w=400&q=85`
  - Wat Arun: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_c5667173-fd6e-4dcb-9547-6c4518e19388.png&w=400&q=85`
- **Featured Stay / Destination Cards (`w=700` card / `w=1400` detail):**
  1. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_d7535a9a-29c3-4714-9c2a-4b8934ed1df2.png&w=700&q=85`
  2. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005405_6867b7fa-e6ec-4c5c-a810-aea29a94cce4.png&w=700&q=85`
  3. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005408_78f07613-5823-4ef1-94a9-cbf8977e5c38.png&w=700&q=85`
  4. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005408_816e6775-3733-4270-8e1f-bbf270fe3fff.png&w=700&q=85`
  5. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005408_bf9bfa74-cb9c-4055-a632-b725670fdc9d.png&w=700&q=85`
  6. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005413_84e12590-d5b2-4676-9600-c31c6cd0b0f4.png&w=700&q=85`
  7. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005414_da006178-018e-4ed8-b340-f6a70f18f1bc.png&w=700&q=85`
  8. `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005417_3c7632ad-341c-4e40-b370-db3c3aaf479e.png&w=700&q=85`
- **Interior Gallery Thumbnails (`w=500`):**
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005420_531ca3bc-da2a-48a8-9506-30b46f6725a5.png&w=500&q=85`
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005422_3d48e291-6d44-46fa-a18e-ab2f7c791839.png&w=500&q=85`
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005426_0b8053b2-b0af-4629-85b1-5800d8f100d0.png&w=500&q=85`
- **Sample Avatars (`w=120`):**
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_2bc44540-0fec-4b94-9f47-722c00c851dd.png&w=120&q=85`
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_fee8e948-a5dc-4e86-9ecc-dc8dbce6b660.png&w=120&q=85`
  - `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_ce259660-2765-42ee-a5b0-3afee70b11aa.png&w=120&q=85`
- **TripTally Dynamic Content:** User trips, Supabase-backed `places`, templates, receipts, and user-uploaded covers continue to use TripTally's existing data and storage URLs.
