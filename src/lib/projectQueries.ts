import { createAnonClient } from "@/lib/supabase/anon";
import type { ProjectRow, PublicProjectRow } from "@/lib/supabase/types";

const PUBLIC_PROJECT_COLUMNS =
  "id, title, slug, short_description, description, cover_image_url, gallery_images, background_color, live_link, github_link, tech_stack, sort_order, category, year, role, duration, featured, case_study, updated_at";

const LEGACY_PROJECT_COLUMNS =
  "id, title, slug, short_description, description, cover_image_url, gallery_images, background_color, live_link, github_link, tech_stack, sort_order";

/**
 * Explicit allowlist serializer. Guarantees `private_notes` and `visibility`
 * are never forwarded into public React components or `PublicPreviewToggle`.
 */
export function toPublicProjectDTO(row: ProjectRow | PublicProjectRow): PublicProjectRow {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    short_description: row.short_description,
    description: row.description,
    cover_image_url: row.cover_image_url,
    gallery_images: row.gallery_images,
    background_color: row.background_color,
    live_link: row.live_link,
    github_link: row.github_link,
    tech_stack: row.tech_stack,
    sort_order: row.sort_order,
    category: row.category,
    year: row.year,
    role: row.role,
    duration: row.duration,
    featured: row.featured,
    case_study: row.case_study,
    updated_at: row.updated_at,
  };
}

/**
 * Public projects in display order. Reads from the zero-leak `public_projects`
 * view via the cookie-free anon client, falling back gracefully to legacy
 * `projects` columns if migration 0004 has not been applied yet.
 */
export async function fetchPublicProjects(): Promise<PublicProjectRow[]> {
  const supabase = createAnonClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("public_projects")
    .select(PUBLIC_PROJECT_COLUMNS)
    .order("sort_order", { ascending: true })
    .returns<PublicProjectRow[]>();

  if (!error && data) {
    return data.map(toPublicProjectDTO);
  }

  // Fallback for environments where 0004_progress_and_case_studies.sql hasn't run yet.
  const legacy = await supabase
    .from("projects")
    .select(LEGACY_PROJECT_COLUMNS)
    .order("sort_order", { ascending: true })
    .returns<PublicProjectRow[]>();

  return (legacy.data ?? []).map(toPublicProjectDTO);
}

/**
 * Slugs for `generateStaticParams` and `sitemap.ts` via the cookie-free anon client.
 */
export async function fetchPublicProjectSlugs(): Promise<{ slug: string; updated_at?: string | null }[]> {
  const supabase = createAnonClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("public_projects")
    .select("slug, updated_at")
    .order("sort_order", { ascending: true })
    .returns<{ slug: string; updated_at: string | null }[]>();

  if (!error && data) {
    return data.filter((row) => Boolean(row.slug));
  }

  const legacy = await supabase
    .from("projects")
    .select("slug")
    .order("sort_order", { ascending: true })
    .returns<{ slug: string }[]>();

  return (legacy.data ?? []).filter((row) => Boolean(row.slug));
}
