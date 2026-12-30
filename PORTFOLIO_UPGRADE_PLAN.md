# Portfolio Upgrade Plan: Progress Tracker + Proof-of-Work Architecture

> **Repository:** `asifshawon.github.io`  
> **Role Perspective:** Staff Product Engineer & UX Architect  
> **Scope:** Transition from a static portfolio + blog CMS into a **Progress Tracker + Proof-of-Work Portfolio** unifying E-commerce/Garments Operations, Full-Stack Engineering, and Applied AI.

---

## 1. Executive Audit Summary

### Current Stack & Architecture
| Layer | Current Implementation | Key Files |
| :--- | :--- | :--- |
| **Framework** | Next.js `15.4.10` (App Router + leftover Pages Router APIs), React `19.1.1`, TypeScript `5` | `package.json`, `next.config.mjs`, `src/pages/api/*` |
| **Styling & Design System** | Tailwind CSS `3.4.1`, shadcn/ui primitives, **Verdant Mist** light theme (`#E7F0E6` canvas, `#176C52` primary, `#4F5FD0` focus/AI accent) + `Syne` / `Plus Jakarta Sans` / `IBM Plex Mono` | `src/app/layout.tsx`, `src/app/globals.css` (3,336 lines), `src/app/blog-system.css`, `tailwind.config.ts` |
| **Database & Storage** | Supabase Postgres (`profiles`, `services`, `projects`, `blog_posts`, `comments`, `likes`) + `blog-media` public Storage bucket | `supabase/migrations/0001_init.sql`–`0003_blog_archived.sql`, `src/lib/supabase/types.ts` |
| **Auth & Security** | Supabase Auth (`@supabase/ssr`) with JWT `app_metadata.role === 'admin'`, enforced in Edge middleware, protected layout, and Postgres `public.is_admin()` RLS | `src/middleware.ts`, `src/app/admin/(protected)/layout.tsx`, `supabase/migrations/0001_init.sql` |
| **Admin Workspace** | Dark-themed CMS (`bg-zinc-950`, `#0C161C`) with top pill nav + `Ctrl+K` live search; CRUD for Posts (Tiptap), Projects (Markdown), Services, Profile, and Comments | `src/app/admin/AdminTopNav.tsx`, `src/app/admin/(protected)/*` |
| **Public Routes** | `/` (Home), `/projects` & `/projects/[slug]`, `/aboutme`, `/tools` & `/tools/calculate-cgpa`, `/blog`, `/blog/archive`, `/blog/[slug]`, `/contact`, plus legacy `/chatbot` & `/notes` | `src/app/page.tsx`, `src/app/(portfolio)/*`, `src/app/blog/*`, `src/app/contact/*` |

### Strengths to Preserve
1. **Cohesive Public Visual Identity:** The Verdant Mist token system (`--site-*`), typographic hierarchy (`.type-display` through `.type-label`), container grid (`.site-container`), and accessibility foundations (`.skip-link`, `:focus-visible`, `prefers-reduced-motion`) are already well-crafted.
2. **Clean Supabase RLS Foundation:** `public.is_admin()` via JWT `app_metadata.role` and defense-in-depth auth checks (`src/middleware.ts` + `src/app/admin/(protected)/layout.tsx`) provide a solid security baseline without introducing a second auth system.
3. **Centralized Identity & Navigation Modules:** `src/lib/site.ts` and `src/lib/navigation.ts` already enforce single-source-of-truth SEO metadata, JSON-LD, and desktop/mobile nav alignment.
4. **Mature Blog Reading Experience:** `src/app/blog/[slug]/page.tsx` and `src/lib/blogQueries.ts` already support Tiptap rendering, reading time, TOC, tags, related posts, Turnstile-protected comments, and atomic view counting.

### Top 5 Architectural, UX & Maintainability Bottlenecks

1. **Admin Project Edits Are Disconnected from Public Case Studies**
   - **Files:** `src/app/(portfolio)/projects/transform.ts`, `src/app/admin/(protected)/projects/ProjectsAdminClient.tsx`, `src/app/(portfolio)/projects/ProjectShowcase.tsx`
   - **Problem:** `ProjectsAdminClient.tsx` writes Markdown to `projects.description`, yet `toProjectCaseStudy()` in `transform.ts` **completely ignores `row.description`** and reads hardcoded TypeScript maps (`PROJECT_CONTENT`, `PROJECT_YEAR`, `PROJECT_ROLE`) keyed by slug. Any new project created in Admin renders an empty case study body, and edits to existing descriptions have zero public effect. Additionally, `ProjectShowcase.tsx` hardcodes the heading `"Five projects, shipped end to end"`.

2. **No Visibility/Draft Lifecycle on Projects & Broken Draft Preview Across Admin**
   - **Files:** `supabase/migrations/0001_init.sql`, `src/app/blog/[slug]/page.tsx`, `src/app/admin/(protected)/posts/PostEditor.tsx`, `src/app/admin/(protected)/projects/ProjectsAdminClient.tsx`
   - **Problem:** `projects` has no `visibility` or `published` column (`public read projects` is `using (true)`), so every saved project is immediately live. On `blog_posts`, `/blog/[slug]/page.tsx` hardcodes `.eq("published", true)` (giving signed-in admins a 404 on drafts) and lacks an explicit `.eq("archived", false)` guard. Worse, Admin uses a dark theme (`bg-zinc-950`, `prose-invert`) while the public site uses Verdant Mist light tokens, making WYSIWYG verification impossible before publishing.

3. **Global Middleware Auth Round-Trip, Broken Sitemap Query & Defeated ISR**
   - **Files:** `src/middleware.ts`, `src/app/sitemap.ts`, `src/app/(portfolio)/projects/[slug]/page.tsx`
   - **Problem:** `src/middleware.ts` calls `supabase.auth.getUser()` on **every** public page request (adding unnecessary latency to every visitor). In `src/app/sitemap.ts`, `fetchPostEntries()` selects `updated_at` from `blog_posts`—a column that does not exist in `0001_init.sql`–`0003_blog_archived.sql`—causing PostgREST to fail silently and return `[]` for all blog URLs in `sitemap.xml`. Meanwhile, `projects/[slug]/page.tsx` exports `revalidate = 3600` but calls cookie-reading `createClient()` (`next/headers`), opting the route out of static caching, and client-side Admin mutations never call `revalidatePath()`.

4. **3,336-Line Monolithic `globals.css` & Orphaned Legacy Files**
   - **Files:** `src/app/globals.css`, `src/app/admin/AdminSidebar.tsx`, `src/app/admin/AdminTopBar.tsx`, `src/pages/api/*`, `src/app/(portfolio)/projects/projectData.json`, `src/app/components/Card/*`
   - **Problem:** Public layout tokens, home floating actions, About page rails, Project showcase styles, and dark-mode Tiptap `.ProseMirror` styles all live in one 3,336-line `globals.css` with mixed `--site-*` and legacy `--ml-*` variables. Unused admin chrome (`AdminSidebar.tsx`, `AdminTopBar.tsx`), legacy Pages Router endpoints (`src/pages/api/chat.js`, `gemini.js`, `test.js`), and old JSON/card artifacts increase cognitive load and regression risk.

5. **Static Positioning & Vanity-Only Admin Dashboard**
   - **Files:** `src/app/components/EnhancedHome.tsx`, `src/app/components/RoleRotator.tsx`, `src/app/admin/(protected)/page.tsx`
   - **Problem:** The homepage presents a static business card (name, rotating role string, 1-sentence bio, nav links) with no live proof of ongoing E-commerce/Garments Operations, Full-Stack, or AI execution. In `/admin`, the dashboard only reports total blog views, likes, and recent comments—providing no visibility into active workstreams, stale updates, or draft-to-publish queues.

---

## 2. Proposed Data Schema & API/Route Changes

All upgrades stay strictly within the existing **Next.js 15 + Supabase Postgres + RLS** stack—no new databases, ORMs, or third-party CMS services.

### 2.1 Database Migration (`supabase/migrations/0004_progress_and_case_studies.sql`)

#### A. New Table: `public.progress_entries`
Tracks weekly logs, operational wins, engineering milestones, and learning tracks. *(Lean schema: no `slug` or `blog_post_id`—use `links` jsonb for blog URLs; keep `project_id` FK.)*

```sql
create table if not exists public.progress_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('ecommerce-ops', 'full-stack', 'ai', 'learning')),
  status text not null default 'in-progress' check (status in ('planned', 'in-progress', 'shipped', 'paused')),
  visibility text not null default 'private' check (visibility in ('private', 'draft', 'public')),
  summary text not null default '',           -- Public-safe concise description
  private_notes text,                         -- STRICTLY ADMIN-ONLY (internal company details, raw numbers, blockers)
  public_metrics jsonb not null default '[]'::jsonb, -- [{ "label": "Order QC Time", "value": "-35%" }]
  links jsonb not null default '[]'::jsonb,          -- [{ "label": "Blog Post", "url": "https://...", "kind": "demo" | "repo" | "doc" | "post" }]
  project_id uuid references public.projects(id) on delete set null,
  featured boolean not null default false,
  happened_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_progress_public_feed
  on public.progress_entries (visibility, happened_at desc)
  where visibility = 'public';

create index if not exists idx_progress_project_id
  on public.progress_entries (project_id)
  where project_id is not null;
```

#### B. Upgrade `public.projects` & Fix `public.blog_posts`
Replace the hardcoded `PROJECT_CONTENT` / `PROJECT_YEAR` / `PROJECT_ROLE` maps in `src/app/(portfolio)/projects/transform.ts` with real columns. Keep `case_study` lean (`{ problem, solution, outcome, metrics }`) while retaining optional fallback support for existing backfilled text (`overview`, `features`, `technical_decisions`, `lessons_learned`):

```sql
alter table public.projects
  add column if not exists visibility text not null default 'public'
    check (visibility in ('private', 'draft', 'public')),
  add column if not exists category text not null default 'full-stack'
    check (category in ('ecommerce-ops', 'full-stack', 'ai')),
  add column if not exists year int,
  add column if not exists role text,
  add column if not exists duration text,
  add column if not exists featured boolean not null default false,
  add column if not exists case_study jsonb not null default '{}'::jsonb,
  -- Lean case_study shape:
  -- {
  --   "problem": string,
  --   "solution": string,
  --   "outcome": string,
  --   "metrics": [{ "label": string, "value": string }],
  --   -- optional legacy/backfilled fields (not required in admin form):
  --   "overview"?: string,
  --   "features"?: string[],
  --   "technical_decisions"?: string[],
  --   "lessons_learned"?: string
  -- }
  add column if not exists private_notes text,
  add column if not exists updated_at timestamptz not null default now();

-- Fix missing updated_at on blog_posts (currently breaks src/app/sitemap.ts)
alter table public.blog_posts
  add column if not exists updated_at timestamptz not null default now();
```

Add a standard `set_updated_at()` Postgres trigger on `progress_entries`, `projects`, and `blog_posts`.

#### C. Zero-Leak Privacy Architecture (RLS + Public Projection Views)
Row-Level Security alone is **not** enough to protect `private_notes`, because if an admin is logged into the same browser and visits `/progress` or `/projects/[slug]`, `public.is_admin()` evaluates to `true` and a `select *` query would pull `private_notes` into the Server Component payload (and potentially into ISR caches!).

To guarantee **zero leakage** into public API responses, RSC payloads, or static builds:

1. **RLS Policies on Base Tables:**
   - `progress_entries`: `select` using `visibility = 'public' or public.is_admin()`; `all` for `public.is_admin()`.
   - `projects`: replace `using (true)` with `select` using `visibility = 'public' or public.is_admin()`; `all` for `public.is_admin()`.
2. **Public Projection Views (Physical Column Stripping):**
   - Create `public.public_progress_entries` (`security_invoker = true`) selecting **only** public columns (`id, title, category, status, summary, public_metrics, links, project_id, featured, happened_at, updated_at`) with `where visibility = 'public'`. **`private_notes` does not exist in this view.**
   - Create `public.public_projects` (`security_invoker = true`) selecting **only** public columns (omitting `private_notes`) with `where visibility = 'public'`.
3. **Strict Client Separation (`src/lib/supabase/anon.ts`):**
   - Create a cookie-free `createAnonClient()` helper for all public Server Components (`/`, `/progress`, `/projects`, `/projects/[slug]`, `/blog`, `/sitemap.ts`).
   - Because `createAnonClient()` never reads user session cookies:
     - Public routes stay eligible for Next.js static generation / ISR (`revalidate`).
     - Even when the admin is signed in, public routes **never** execute with admin privileges and **never** see `private`, `draft`, or `private_notes` data.

### 2.2 Safe Public Preview Architecture (Zero-Iframe Client Projection)

No `/api/admin/preview`, Next.js `draftMode()`, or iframe routes are needed. Instead, previews run directly from live React form state inside a reusable `PublicPreviewToggle` component:

| File / Route | Purpose |
| :--- | :--- |
| `src/lib/supabase/anon.ts` | Cookie-free anon client for all public reads and `generateStaticParams`. |
| `src/lib/progressQueries.ts` | Typed public queries against `public_progress_entries` + `toPublicProgressDTO()` sanitizer that strips `private_notes` at the TypeScript boundary as a second layer of defense. |
| `src/lib/projectQueries.ts` | Typed public queries against `public_projects` + linked `public_progress_entries` join. |
| `src/app/admin/PublicPreviewToggle.tsx` | Reusable `Edit \| Public Preview` + `Desktop \| Mobile` width switcher wrapping the real public React component inside a scoped `.verdant-preview` light-theme container, explicitly stripping `private_notes`. |
| `src/app/admin/actions.ts` | Server Actions for creating/updating/deleting `progress_entries`, `projects`, and `blog_posts`. Enforces `isAdmin()`, validates payloads, and calls `revalidatePath()` on affected public routes and `/sitemap.xml`. |
| `src/middleware.ts` | Scope matcher strictly to `["/admin/:path*", "/api/admin/:path*"]` so public routes incur zero auth latency. |

### 2.3 Content Sync (Zero Duplication)
- **Progress → Project Linking:** `progress_entries.project_id` references `projects.id`.
  - When logging a weekly milestone (e.g., *"Automated Shopify/ERP inventory reconciliation script"*), select the parent Project from a dropdown.
  - On `/projects/[slug]`, the Case Study page automatically queries `public_progress_entries` where `project_id = project.id` and renders a **"Live Build & Operations Log"** section.
  - On `/progress`, entries with a `project_id` display a clickable Case Study pill linking to `/projects/[slug]`.
- **Progress → Blog Linking:** Store any related blog post URL directly inside `links` jsonb (`{ label, url, kind: "post" }`)—no extra FK needed.
- **One-Time Data Backfill:** An idempotent script (`scripts/backfill-projects.ts`) copies the existing `PROJECT_CONTENT`, `PROJECT_YEAR`, and `PROJECT_ROLE` from `transform.ts` into `projects.case_study`, `projects.year`, and `projects.role`.

---

## 3. Admin Panel & Public Preview UX Spec

### 3.1 60-Second "Quick Log" Flow
- **Entry Points:**
  - Persistent `+ Quick Log` primary button in `src/app/admin/AdminTopNav.tsx`.
  - Global keyboard shortcut `Ctrl/Cmd + J` anywhere inside `/admin`.
  - Inline button on the Admin Dashboard and `/admin/progress`.
- **UI Pattern:** Focused slide-over drawer (`src/app/admin/(protected)/progress/QuickLogDrawer.tsx`) so logging never loses your place.
- **Fields (ordered for <60s completion):**
  1. **Title** (required, auto-generates slug)
  2. **Category pills:** `Ecommerce Ops` | `Full-Stack` | `AI` | `Learning`
  3. **Status pills:** `In Progress` | `Shipped` | `Planned` | `Paused`
  4. **Visibility segmented control:** `Private` *(default—fail-safe)* | `Draft` | `Public`
  5. **Public Summary** (2–3 sentences, character guidance ~240 chars)
  6. **Optional Row (collapsed by default or inline chips):**
     - Link to Project (dropdown)
     - `+ Metric` (inline `label` + `value` pair, e.g., `Return Rate` / `-12%`)
     - `+ Link` (`label` + `url`)
  7. **Private Notes (Internal / Never Published):** Visually distinct amber-bordered container with a lock icon and explicit label: *"Stored privately. Stripped from all public views and APIs."*
- **Submit:** `Ctrl/Cmd + Enter` saves via `src/app/admin/actions.ts`, triggers `revalidatePath`, and displays a toast with **Preview as Public** and **Edit Full Entry** actions.

### 3.2 Toggleable Public Preview (`PublicPreviewToggle`)
Applies to **Progress Editor** (`/admin/progress`), **Projects Editor** (`ProjectsAdminClient.tsx`), and **Blog Post Editor** (`PostEditor.tsx`).

- **Toolbar Controls:**
  - **View Mode:** `Edit` | `Public Preview`
  - **Viewport Toggle (when previewing):** `Desktop (100% / 1280px)` | `Mobile (390px)`
- **Isolated Light-Theme Rendering:**
  - Renders the **real public React component** directly from live form state inside a scoped `.verdant-preview` container (`background: var(--site-bg); color: var(--site-text)`)—zero iframes, zero extra API routes, instant feedback as you type.
- **Privacy Verification Banner:**
  - Top of preview shows a green verification pill: **`Public Projection Active — private_notes stripped`**. If visibility is `private` or `draft`, a badge indicates *"Not yet live on public site"*.

### 3.3 Upgraded Admin Dashboard (`/admin/page.tsx`)
Transform `src/app/admin/(protected)/page.tsx` from a blog-only counter into an **Operations & Publishing Command Center**:
1. **Top Action Bar:** `Dashboard` heading + primary `+ Quick Log` button + `Preview Public Site` link.
2. **Active Tracks Row (4 compact cards):** One card per category (`Ecommerce Ops`, `Full-Stack`, `AI`, `Learning`) showing count of `in-progress` items and timestamp of the latest update.
3. **Attention / Stale Items Panel:** Lists any `in-progress` progress entry with `updated_at > 14 days` ago, with one-click **Log Update**, **Mark Shipped**, or **Pause** actions.
4. **Content Pipeline Matrix:** Clean 3-column summary table (`Private` | `Draft` | `Public`) across **Progress Entries**, **Projects**, and **Blog Posts** so you always know what is ready to publish.
5. **Recent Activity & Engagement:** Retains the existing Blog Views / Likes / Recent Comments card below the operational fold.

### 3.4 Admin Navigation & Route Structure
Update `NAV_ITEMS` in `src/app/admin/AdminTopNav.tsx`:
- `Dashboard` (`/admin`)
- `Progress` (`/admin/progress` — filterable list by category, status, visibility + Quick Log & inline edit)
- `Projects` (`/admin/projects` — keep editing inside `ProjectsAdminClient.tsx` with lean case-study fields & `PublicPreviewToggle`)
- `Posts` (`/admin/posts` — upgraded `PostEditor.tsx` with `PublicPreviewToggle`)
- `Profile` (`/admin/profile`)
- `Services` (`/admin/services`) & `Comments` (`/admin/comments`)

*(Cleanup: delete unused `src/app/admin/AdminSidebar.tsx` and `src/app/admin/AdminTopBar.tsx`.)*

---

## 4. Public Portfolio UI/UX Redesign Spec

All public upgrades extend the existing **Verdant Mist** design system (`--site-bg`, `--site-surface`, `--site-primary`, `--site-digital-accent`) without breaking visual continuity.

### 4.1 Hero & Positioning Refresh (`src/app/page.tsx`, `src/app/components/EnhancedHome.tsx`)
- **Problem Today:** `RoleRotator.tsx` hides two of your three pillars at any given second, and the homepage ends immediately after the nav links—giving recruiters or founders no immediate proof of recent execution.
- **Upgrade:**
  1. **Unified Eyebrow & Positioning Line:** Replace the single-role-at-a-time rotator with a crisp, scannable identity line in `IBM Plex Mono`:  
     `ECOMMERCE & GARMENTS OPS · FULL-STACK ENGINEERING · APPLIED AI`  
     paired with a sharper value proposition in `src/lib/site.ts`: *"Running e-commerce & garments operations while building full-stack systems and practical AI tools that remove operational bottlenecks."*
  2. **"Now / Recently Shipped" Proof-of-Work Strip:** Directly below the primary navigation on `/`, add a compact, high-contrast Verdant Mist surface card (`ml-card`) showing the **2–3 most recent `public` progress entries** (category label, status dot, title, 1-line summary, metric pill) with a `"View full progress log →"` link to `/progress`.
  3. **Navigation Update (`src/lib/navigation.ts`):** Add `{ href: "/progress", label: "Progress" }` right after `Projects` so both desktop (`menu.tsx`), mobile (`mobileMenu.tsx`), and `sitemap.ts` stay synced.

### 4.2 New `/progress` Timeline & Changelog (`src/app/(portfolio)/progress/page.tsx`)
- **Header:** Breadcrumb (`Home / Progress`), mono eyebrow `PROOF OF WORK`, `type-h1` heading *"What I'm building, operating, and shipping"*, and a concise subtitle.
- **Active Tracks Bar:** Compact 3-to-4 column strip showing current active focus (`in-progress` count + latest milestone title per track: `Ecommerce Ops`, `Full-Stack`, `AI`, `Learning`).
- **Filter Controls (URL-synced `?category=...&status=...`):**
  - Category pills: `All`, `Ecommerce Ops`, `Full-Stack`, `AI`, `Learning`
  - Status filter: `All`, `Shipped`, `In Progress`, `Planned`
- **Chronological Timeline Feed:**
  - Grouped by month (`December 2026`, `November 2026`, etc.) with a subtle left vertical rule (`1px solid var(--site-border)`).
  - Each entry card displays:
    - Date (`IBM Plex Mono`), Category tag, and semantic Status badge:
      - `Shipped`: `--site-primary` (`#176C52`) dot + tint
      - `In Progress`: `--site-digital-accent` (`#4F5FD0`) dot + tint
      - `Planned` / `Paused`: `--site-text-muted` on `--site-surface-soft`
    - Title (`type-h3`) + Public Summary (`type-body measure`)
    - **Public Metric Chips** (high-signal outcomes, e.g., `SKU Sync: 100% automated`, `Ops Time: -6 hrs/wk`)
    - Footer row: external links (`Repo`, `Live`, `Write-up`) + linked **Case Study pill** (`/projects/[slug]`) when `project_id` is set.

### 4.3 Business-Outcome Case Study Template (`src/app/(portfolio)/projects/[slug]/page.tsx`)
Upgrade `/projects/[slug]` to read from `projects.case_study` JSONB and tell an executive-ready story:
1. **Hero & KPI Impact Row:** Add a prominent 2–4 column **Outcome Metrics Bar** (`case_study.metrics`) directly under `ProjectFactRow` so operational/business results are visible above the fold.
2. **Structured 3-Act Narrative:**
   - **01 / Context & Operational Problem** (`case_study.problem`)
   - **02 / System & Tech Built** (`case_study.solution`, plus fallback support for backfilled `overview` / `features` / `technical_decisions`)
   - **03 / Operational & Business Outcome** (`case_study.outcome`)
3. **04 / Linked Progress Log:** Auto-rendered timeline of `public_progress_entries` referencing `project.id`, proving ongoing iteration without duplicating content.
4. **Projects Index Fix (`ProjectShowcase.tsx`):** Replace hardcoded `"Five projects, shipped end to end"` with dynamic copy based on `projects.length`, and add category filter pills (`All`, `Ecommerce Ops`, `Full-Stack`, `AI`) on `/projects`.

### 4.4 Visual Hierarchy, CSS Restraint & Mobile Fixes
1. **CSS Restraint (No Big `globals.css` Split):** Keep `src/app/globals.css` intact; only add `src/app/styles/progress.css` for the new `/progress` timeline and `.verdant-preview` scope, and scope `.ProseMirror` dark heading rules strictly under `.admin-cursor-reset` so they never bleed into public pages or the light Public Preview pane.
2. **Homepage Floating Actions Collision Prevention:** On `768px–1100px` viewports, `.floating-action--floating` (`globals.css` lines 354–364) uses fixed right offsets that will collide with the new homepage "Now" strip. Move quick actions (CV + Socials) cleanly into the top bar or inline hero action row on `< 1280px` viewports.
3. **Mobile Table & Card Responsiveness:** Ensure `/progress` filter pills use horizontal scroll-snap without viewport overflow (`min-w-0`), and add visible left/right scroll-fade indicators to `ProjectRail.tsx` on mobile.
4. **Cleanup Dead Code:** Remove unused `src/app/admin/AdminSidebar.tsx` and `src/app/admin/AdminTopBar.tsx`.

---

## 5. Phased Implementation Roadmap

Ordered by **highest impact / lowest risk**, so every phase ships cleanly without breaking the live site.

### Phase A: Schema, Privacy & Core Plumbing (Foundation — Zero Public Regression)
- [ ] **A1.** Author `supabase/migrations/0004_progress_and_case_studies.sql` (lean `progress_entries` without `slug`/`blog_post_id`, `projects` extensions with lean `case_study`, `blog_posts.updated_at`, RLS policies, and `public_progress_entries` / `public_projects` projection views).
- [ ] **A2.** Update `src/lib/supabase/types.ts` with `ProgressEntry`, `PublicProgressEntry`, `ProjectCaseStudyData`, and updated `ProjectRow` / `BlogPost`.
- [ ] **A3.** Add `src/lib/supabase/anon.ts`, `src/lib/progressQueries.ts`, and `src/lib/projectQueries.ts` using strict public column allowlists / projection views and `toPublicProgressDTO()` / `toPublicProjectDTO()` sanitizers.
- [ ] **A4.** Create `scripts/backfill-projects.ts` to backfill `projects.case_study`, `year`, `role`, `category`, and `featured`, and update `src/app/(portfolio)/projects/transform.ts` to prefer DB columns with safe fallbacks to existing backfilled maps.
- [ ] **A5.** Scope `src/middleware.ts` matcher strictly to `["/admin/:path*", "/api/admin/:path*"]`; fix `src/app/sitemap.ts` (`createAnonClient()`, `archived = false`, `/progress`); add `src/app/admin/actions.ts` with `revalidatePath()`; switch `projects/page.tsx` and `projects/[slug]/page.tsx` to cookie-free anon queries.
- **Verification:** `npm run build` passes cleanly; `public_progress_entries` / `public_projects` never expose `private_notes` or non-public rows.

### Phase B: Admin Workspace, Quick Log & Public Preview (Unlocks Weekly Habit)
- [ ] **B1.** Build `QuickLogDrawer.tsx` + wire `+ Quick Log` button and `Ctrl/Cmd + J` shortcut into `src/app/admin/AdminTopNav.tsx`.
- [ ] **B2.** Build `/admin/progress` list & inline editor (category/status/visibility filters, inline status/visibility toggles).
- [ ] **B3.** Build `src/app/admin/PublicPreviewToggle.tsx` (`Edit | Public Preview` + `Desktop | Mobile` width switch rendering live form state inside `.verdant-preview` with `private_notes` stripped).
- [ ] **B4.** Upgrade `ProjectsAdminClient.tsx` in-place with lean case-study fields (`problem`, `solution`, `outcome`, `metrics`), `visibility`, `category`, `private_notes`, and `PublicPreviewToggle`.
- [ ] **B5.** Add `PublicPreviewToggle` to `src/app/admin/(protected)/posts/PostEditor.tsx`.
- [ ] **B6.** Upgrade `/admin/page.tsx` Dashboard with Active Tracks, Stale Items (>14 days), and Private/Draft/Public pipeline counts.
- [ ] **B7.** Scope `.ProseMirror` dark styles under `.admin-cursor-reset` in `src/app/globals.css` and remove unused `AdminSidebar.tsx` / `AdminTopBar.tsx`.
- **Verification:** Log a `private` entry with `private_notes` in <60s -> verify `PublicPreviewToggle` renders Verdant Mist light theme with `private_notes` stripped -> switch to `public` -> verify immediate revalidation.

### Phase C: Public Portfolio UI/UX Upgrade (Ships Proof-of-Work Experience)
- [ ] **C1.** Add `src/app/styles/progress.css` and build `/progress` (`src/app/(portfolio)/progress/page.tsx`) with Active Tracks bar, category/status filters, monthly timeline, metric pills, and linked Case Study badges; add `Progress` to `src/lib/navigation.ts`.
- [ ] **C2.** Refresh `/` (`src/app/page.tsx`, `EnhancedHome.tsx`, `src/lib/site.ts`) with unified E-commerce Ops + Full-Stack + AI positioning and the live **"Now / Recently Shipped"** strip; fix tablet `FloatingActions` overlap.
- [ ] **C3.** Upgrade `/projects` (`ProjectShowcase.tsx` dynamic heading + category filters) and `/projects/[slug]/page.tsx` (top KPI bar, 3-act *Problem → Solution → Outcome* narrative, and auto-synced **Linked Progress Log**).
- **Verification:** Full desktop (1440px) & mobile (390px) walkthrough across `/`, `/progress`, `/projects`, `/projects/[slug]`, `/blog`, and `/admin`; zero console errors; confirm zero `private_notes` strings appear anywhere in public HTML or RSC payloads.
