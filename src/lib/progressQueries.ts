import { createAnonClient } from "@/lib/supabase/anon";
import type {
  MetricItem,
  ProgressCategory,
  ProgressEntry,
  ProgressLink,
  ProgressStatus,
  PublicProgressEntry,
} from "@/lib/supabase/types";

const PUBLIC_PROGRESS_COLUMNS =
  "id, title, category, status, summary, public_metrics, links, project_id, featured, happened_at, updated_at";

function normalizeMetrics(raw: unknown): MetricItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is MetricItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as MetricItem).label === "string" &&
        typeof (item as MetricItem).value === "string"
    )
    .map((item) => ({ label: item.label.trim(), value: item.value.trim() }))
    .filter((item) => item.label.length > 0 && item.value.length > 0);
}

function normalizeLinks(raw: unknown): ProgressLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is ProgressLink =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as ProgressLink).label === "string" &&
        typeof (item as ProgressLink).url === "string"
    )
    .map((item) => ({
      label: item.label.trim(),
      url: item.url.trim(),
      kind: item.kind,
    }))
    .filter((item) => item.label.length > 0 && item.url.length > 0);
}

/**
 * Explicit allowlist serializer. Guarantees `private_notes` and `visibility`
 * are physically stripped before entering any public React component or
 * `PublicPreviewToggle` render.
 */
export function toPublicProgressDTO(
  row: Partial<ProgressEntry> & Pick<ProgressEntry, "id" | "title" | "category" | "status">
): PublicProgressEntry {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    status: row.status,
    summary: row.summary ?? "",
    public_metrics: normalizeMetrics(row.public_metrics),
    links: normalizeLinks(row.links),
    project_id: row.project_id ?? null,
    featured: Boolean(row.featured),
    happened_at: row.happened_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? row.happened_at ?? new Date().toISOString(),
  };
}

export interface ProgressFeedFilter {
  category?: ProgressCategory;
  status?: ProgressStatus;
  limit?: number;
}

/**
 * Public progress timeline feed. Reads exclusively from the zero-leak
 * `public_progress_entries` view through the cookie-free anon client.
 */
export async function fetchPublicProgress(
  filter: ProgressFeedFilter = {}
): Promise<PublicProgressEntry[]> {
  const supabase = createAnonClient();
  if (!supabase) return [];

  let query = supabase
    .from("public_progress_entries")
    .select(PUBLIC_PROGRESS_COLUMNS)
    .order("happened_at", { ascending: false });

  if (filter.category) {
    query = query.eq("category", filter.category);
  }
  if (filter.status) {
    query = query.eq("status", filter.status);
  }
  if (filter.limit && filter.limit > 0) {
    query = query.limit(filter.limit);
  }

  const { data, error } = await query.returns<PublicProgressEntry[]>();
  if (error || !data) return [];

  return data.map((row) => toPublicProgressDTO(row));
}

/**
 * Public progress entries linked to a specific parent project.
 * Powers the "Live Build & Operations Log" section on `/projects/[slug]`.
 */
export async function fetchPublicProgressForProject(
  projectId: string,
  limit = 10
): Promise<PublicProgressEntry[]> {
  const supabase = createAnonClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("public_progress_entries")
    .select(PUBLIC_PROGRESS_COLUMNS)
    .eq("project_id", projectId)
    .order("happened_at", { ascending: false })
    .limit(limit)
    .returns<PublicProgressEntry[]>();

  if (error || !data) return [];
  return data.map((row) => toPublicProgressDTO(row));
}
