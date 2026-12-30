import { createClient } from "@/lib/supabase/server";
import type { ProgressEntry } from "@/lib/supabase/types";
import ProgressAdminClient from "./ProgressAdminClient";

export default async function AdminProgressPage() {
  const supabase = await createClient();

  const [entriesResult, projectsResult] = await Promise.all([
    supabase
      .from("progress_entries")
      .select("*")
      .order("happened_at", { ascending: false })
      .returns<ProgressEntry[]>(),
    supabase
      .from("projects")
      .select("id, title, slug")
      .order("sort_order", { ascending: true })
      .returns<{ id: string; title: string; slug: string }[]>(),
  ]);

  return (
    <ProgressAdminClient
      initialEntries={entriesResult.data ?? []}
      projects={projectsResult.data ?? []}
      migrationMissing={Boolean(entriesResult.error)}
    />
  );
}
