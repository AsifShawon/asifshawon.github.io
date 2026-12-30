"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type {
  MetricItem,
  ProgressCategory,
  ProgressEntry,
  ProgressLink,
  ProgressStatus,
  ProjectCaseStudyData,
  ProjectCategory,
  ProjectRow,
  Visibility,
} from "@/lib/supabase/types";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    throw new Error("Unauthorized: admin access required.");
  }

  return supabase;
}

function revalidatePublicPortfolio(paths: string[] = []) {
  revalidatePath("/");
  revalidatePath("/progress");
  revalidatePath("/projects");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
  for (const p of paths) {
    revalidatePath(p);
  }
}

export interface UpsertProgressInput {
  id?: string;
  title: string;
  category: ProgressCategory;
  status: ProgressStatus;
  visibility: Visibility;
  summary: string;
  private_notes?: string | null;
  public_metrics?: MetricItem[];
  links?: ProgressLink[];
  project_id?: string | null;
  featured?: boolean;
  happened_at?: string;
}

export async function saveProgressEntry(
  input: UpsertProgressInput
): Promise<{ data?: ProgressEntry; error?: string }> {
  try {
    const supabase = await requireAdmin();
    const title = input.title.trim();
    if (!title) return { error: "Title is required." };

    const payload = {
      title,
      category: input.category,
      status: input.status,
      visibility: input.visibility,
      summary: (input.summary ?? "").trim(),
      private_notes: input.private_notes?.trim() || null,
      public_metrics: (input.public_metrics ?? []).filter(
        (m) => m.label.trim() && m.value.trim()
      ),
      links: (input.links ?? []).filter((l) => l.label.trim() && l.url.trim()),
      project_id: input.project_id || null,
      featured: Boolean(input.featured),
      happened_at: input.happened_at || new Date().toISOString(),
    };

    const { data, error } = input.id
      ? await supabase
          .from("progress_entries")
          .update(payload)
          .eq("id", input.id)
          .select()
          .single<ProgressEntry>()
      : await supabase
          .from("progress_entries")
          .insert(payload)
          .select()
          .single<ProgressEntry>();

    if (error || !data) {
      return { error: error?.message ?? "Failed to save progress entry." };
    }

    revalidatePublicPortfolio(["/admin/progress"]);
    return { data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save progress entry." };
  }
}

export async function deleteProgressEntry(id: string): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin();
    const { error } = await supabase.from("progress_entries").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePublicPortfolio(["/admin/progress"]);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to delete progress entry." };
  }
}

export interface UpsertProjectInput {
  id?: string;
  title: string;
  slug: string;
  short_description?: string | null;
  description?: string | null;
  cover_image_url?: string | null;
  gallery_images?: string[] | null;
  background_color?: string | null;
  live_link?: string | null;
  github_link?: string | null;
  tech_stack?: string[] | null;
  sort_order: number;
  visibility?: Visibility;
  category?: ProjectCategory;
  year?: number | null;
  role?: string | null;
  duration?: string | null;
  featured?: boolean;
  case_study?: ProjectCaseStudyData | null;
  private_notes?: string | null;
}

export async function saveProject(
  input: UpsertProjectInput
): Promise<{ data?: ProjectRow; error?: string }> {
  try {
    const supabase = await requireAdmin();
    const title = input.title.trim();
    if (!title) return { error: "Title is required." };

    const slug =
      input.slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const payload = {
      title,
      slug,
      short_description: input.short_description ?? null,
      description: input.description ?? null,
      cover_image_url: input.cover_image_url || null,
      gallery_images: input.gallery_images ?? [],
      background_color: input.background_color || null,
      live_link: input.live_link || null,
      github_link: input.github_link || null,
      tech_stack: input.tech_stack ?? [],
      sort_order: Number(input.sort_order) || 0,
      visibility: input.visibility ?? "public",
      category: input.category ?? "full-stack",
      year: input.year ?? null,
      role: input.role?.trim() || null,
      duration: input.duration?.trim() || null,
      featured: Boolean(input.featured),
      case_study: input.case_study ?? {},
      private_notes: input.private_notes?.trim() || null,
    };

    const { data, error } = input.id
      ? await supabase
          .from("projects")
          .update(payload)
          .eq("id", input.id)
          .select()
          .single<ProjectRow>()
      : await supabase
          .from("projects")
          .insert(payload)
          .select()
          .single<ProjectRow>();

    if (error || !data) {
      return { error: error?.message ?? "Failed to save project." };
    }

    revalidatePublicPortfolio(["/admin/projects", `/projects/${data.slug}`]);
    return { data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save project." };
  }
}

export async function revalidateBlogRoutes(slug?: string): Promise<void> {
  await requireAdmin();
  revalidatePath("/blog");
  revalidatePath("/blog/archive");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  if (slug) revalidatePath(`/blog/${slug}`);
}
