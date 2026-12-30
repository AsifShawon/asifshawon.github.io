-- =========================================================================
-- Phase A: Progress Tracker + Case Study Upgrade + Zero-Leak Public Views
--
-- Additive and idempotent: safe to run in the Supabase Dashboard SQL Editor.
-- =========================================================================

-- ---------------------------------------------------------------------
-- Shared updated_at trigger helper
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Progress Entries (lean schema: no slug, no blog_post_id — use links jsonb)
-- ---------------------------------------------------------------------
create table if not exists public.progress_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('ecommerce-ops', 'full-stack', 'ai', 'learning')),
  status text not null default 'in-progress' check (status in ('planned', 'in-progress', 'shipped', 'paused')),
  visibility text not null default 'private' check (visibility in ('private', 'draft', 'public')),
  summary text not null default '',
  private_notes text,
  public_metrics jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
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

drop trigger if exists trg_progress_entries_updated_at on public.progress_entries;
create trigger trg_progress_entries_updated_at
  before update on public.progress_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Projects: visibility, category, metadata & lean case_study JSONB
-- Lean case_study shape:
--   { "problem": string, "solution": string, "outcome": string,
--     "metrics": [{ "label": string, "value": string }],
--     optional legacy fallback keys: "overview", "features",
--     "technical_decisions", "lessons_learned" }
-- ---------------------------------------------------------------------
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
  add column if not exists private_notes text,
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Blog Posts: add missing updated_at column (fixes sitemap.ts)
-- ---------------------------------------------------------------------
alter table public.blog_posts
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists trg_blog_posts_updated_at on public.blog_posts;
create trigger trg_blog_posts_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS Policies
-- ---------------------------------------------------------------------
alter table public.progress_entries enable row level security;

drop policy if exists "public read public progress" on public.progress_entries;
create policy "public read public progress" on public.progress_entries
  for select using (visibility = 'public' or public.is_admin());

drop policy if exists "admin write progress" on public.progress_entries;
create policy "admin write progress" on public.progress_entries
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read projects" on public.projects;
create policy "public read projects" on public.projects
  for select using (visibility = 'public' or public.is_admin());

-- ---------------------------------------------------------------------
-- Zero-Leak Public Projection Views
-- Physically omit `private_notes` and filter `visibility = 'public'`.
-- Public routes and anon clients should query ONLY these views.
-- ---------------------------------------------------------------------
create or replace view public.public_progress_entries
with (security_invoker = true) as
select
  id,
  title,
  category,
  status,
  summary,
  public_metrics,
  links,
  project_id,
  featured,
  happened_at,
  updated_at
from public.progress_entries
where visibility = 'public';

create or replace view public.public_projects
with (security_invoker = true) as
select
  id,
  title,
  slug,
  short_description,
  description,
  cover_image_url,
  gallery_images,
  background_color,
  live_link,
  github_link,
  tech_stack,
  sort_order,
  category,
  year,
  role,
  duration,
  featured,
  case_study,
  updated_at
from public.projects
where visibility = 'public';

grant select on public.public_progress_entries, public.public_projects to anon, authenticated;
