"use client";

import { useMemo, useState } from "react";
import { Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteProgressEntry, saveProgressEntry } from "@/app/admin/actions";
import PublicPreviewToggle from "@/app/admin/PublicPreviewToggle";
import ProgressEntryCard, {
  PROGRESS_CATEGORY_LABELS,
  PROGRESS_STATUS_LABELS,
} from "@/app/components/ProgressEntryCard";
import { toPublicProgressDTO } from "@/lib/progressQueries";
import type {
  MetricItem,
  ProgressCategory,
  ProgressEntry,
  ProgressLink,
  ProgressStatus,
  Visibility,
} from "@/lib/supabase/types";
import {
  AdminButton,
  AdminCard,
  AdminHeading,
  AdminInput,
  AdminLabel,
  AdminTextarea,
  StatusPill,
} from "../../ui";
import QuickLogDrawer from "./QuickLogDrawer";

interface ProjectOption {
  id: string;
  title: string;
  slug: string;
}

type EditForm = {
  id: string;
  title: string;
  category: ProgressCategory;
  status: ProgressStatus;
  visibility: Visibility;
  summary: string;
  private_notes: string;
  public_metrics: MetricItem[];
  links: ProgressLink[];
  project_id: string;
  featured: boolean;
  happened_at: string;
};

const VISIBILITY_TONE: Record<Visibility, "neutral" | "warning" | "success"> = {
  private: "neutral",
  draft: "warning",
  public: "success",
};

const STATUS_TONE: Record<ProgressStatus, "neutral" | "accent" | "success" | "warning"> = {
  planned: "neutral",
  "in-progress": "accent",
  shipped: "success",
  paused: "warning",
};

export default function ProgressAdminClient({
  initialEntries,
  projects,
  migrationMissing,
}: {
  initialEntries: ProgressEntry[];
  projects: ProjectOption[];
  migrationMissing?: boolean;
}) {
  const [entries, setEntries] = useState<ProgressEntry[]>(initialEntries);
  const [categoryFilter, setCategoryFilter] = useState<ProgressCategory | "all">("all");
  const [visibilityFilter, setVisibilityFilter] = useState<Visibility | "all">("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<EditForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (categoryFilter !== "all" && entry.category !== categoryFilter) return false;
      if (visibilityFilter !== "all" && entry.visibility !== visibilityFilter) return false;
      return true;
    });
  }, [entries, categoryFilter, visibilityFilter]);

  function startEdit(entry: ProgressEntry) {
    setEditing({
      id: entry.id,
      title: entry.title,
      category: entry.category,
      status: entry.status,
      visibility: entry.visibility,
      summary: entry.summary ?? "",
      private_notes: entry.private_notes ?? "",
      public_metrics: entry.public_metrics ?? [],
      links: entry.links ?? [],
      project_id: entry.project_id ?? "",
      featured: entry.featured,
      happened_at: entry.happened_at.slice(0, 10),
    });
    setError(null);
  }

  async function handleSaveEdit() {
    if (!editing) return;
    setSaving(true);
    setError(null);

    const res = await saveProgressEntry({
      id: editing.id,
      title: editing.title,
      category: editing.category,
      status: editing.status,
      visibility: editing.visibility,
      summary: editing.summary,
      private_notes: editing.private_notes,
      public_metrics: editing.public_metrics,
      links: editing.links,
      project_id: editing.project_id || null,
      featured: editing.featured,
      happened_at: editing.happened_at
        ? new Date(`${editing.happened_at}T12:00:00Z`).toISOString()
        : undefined,
    });

    setSaving(false);
    if (res.error || !res.data) {
      setError(res.error ?? "Failed to update progress entry.");
      return;
    }

    setEntries((prev) => prev.map((e) => (e.id === res.data!.id ? res.data! : e)));
    setEditing(null);
  }

  async function quickUpdate(entry: ProgressEntry, patch: Partial<ProgressEntry>) {
    setError(null);
    const res = await saveProgressEntry({
      id: entry.id,
      title: entry.title,
      category: patch.category ?? entry.category,
      status: patch.status ?? entry.status,
      visibility: patch.visibility ?? entry.visibility,
      summary: entry.summary,
      private_notes: entry.private_notes,
      public_metrics: entry.public_metrics,
      links: entry.links,
      project_id: entry.project_id,
      featured: entry.featured,
      happened_at: entry.happened_at,
    });
    if (res.error || !res.data) {
      setError(res.error ?? "Quick update failed.");
      return;
    }
    setEntries((prev) => prev.map((e) => (e.id === res.data!.id ? res.data! : e)));
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    const res = await deleteProgressEntry(id);
    if (res.error) {
      setError(res.error);
      return;
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (editing?.id === id) setEditing(null);
  }

  return (
    <div>
      <AdminHeading
        title="Progress Log"
        subtitle="Track Ecommerce Ops, Full-Stack, AI & Learning milestones with private-first controls"
        action={
          <AdminButton onClick={() => setDrawerOpen(true)} className="w-full sm:w-auto">
            <Plus size={16} /> Quick Log
          </AdminButton>
        }
      />

      {migrationMissing && (
        <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Run <code className="font-mono">supabase/migrations/0004_progress_and_case_studies.sql</code> in Supabase SQL Editor to enable the <code className="font-mono">progress_entries</code> table.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Inline Editor with Public Preview */}
      {editing && (
        <AdminCard className="mb-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Edit Progress Entry</h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-zinc-400 hover:text-white"
              aria-label="Close editor"
            >
              <X size={18} />
            </button>
          </div>

          <PublicPreviewToggle
            visibility={editing.visibility}
            hasPrivateNotes={editing.private_notes.trim().length > 0}
            preview={
              <ProgressEntryCard
                entry={toPublicProgressDTO({
                  id: editing.id,
                  title: editing.title,
                  category: editing.category,
                  status: editing.status,
                  summary: editing.summary,
                  public_metrics: editing.public_metrics,
                  links: editing.links,
                  project_id: editing.project_id || null,
                  featured: editing.featured,
                  happened_at: editing.happened_at
                    ? new Date(`${editing.happened_at}T12:00:00Z`).toISOString()
                    : new Date().toISOString(),
                })}
                projectLink={editing.project_id ? projectMap.get(editing.project_id) ?? null : null}
              />
            }
            editor={
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <AdminLabel>Title</AdminLabel>
                  <AdminInput
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  />
                </div>

                <div>
                  <AdminLabel>Category</AdminLabel>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as ProgressCategory })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                  >
                    {Object.entries(PROGRESS_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <AdminLabel>Status</AdminLabel>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as ProgressStatus })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                  >
                    {Object.entries(PROGRESS_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <AdminLabel>Visibility</AdminLabel>
                  <select
                    value={editing.visibility}
                    onChange={(e) =>
                      setEditing({ ...editing, visibility: e.target.value as Visibility })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                  >
                    <option value="private">Private</option>
                    <option value="draft">Draft</option>
                    <option value="public">Public</option>
                  </select>
                </div>

                <div>
                  <AdminLabel>Date</AdminLabel>
                  <AdminInput
                    type="date"
                    value={editing.happened_at}
                    onChange={(e) => setEditing({ ...editing, happened_at: e.target.value })}
                  />
                </div>

                <div className="md:col-span-2">
                  <AdminLabel>Linked Project</AdminLabel>
                  <select
                    value={editing.project_id}
                    onChange={(e) => setEditing({ ...editing, project_id: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <AdminLabel>Public Summary</AdminLabel>
                  <AdminTextarea
                    rows={3}
                    value={editing.summary}
                    onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <AdminLabel className="mb-0">Public Metrics</AdminLabel>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          public_metrics: [...editing.public_metrics, { label: "", value: "" }],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#76ABAE] hover:underline"
                    >
                      <Plus size={13} /> Add metric
                    </button>
                  </div>
                  <div className="space-y-2">
                    {editing.public_metrics.map((m, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <AdminInput
                          placeholder="Value"
                          value={m.value}
                          onChange={(e) => {
                            const next = [...editing.public_metrics];
                            next[idx] = { ...m, value: e.target.value };
                            setEditing({ ...editing, public_metrics: next });
                          }}
                          className="w-36 shrink-0"
                        />
                        <AdminInput
                          placeholder="Label"
                          value={m.label}
                          onChange={(e) => {
                            const next = [...editing.public_metrics];
                            next[idx] = { ...m, label: e.target.value };
                            setEditing({ ...editing, public_metrics: next });
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              public_metrics: editing.public_metrics.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-2 text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <AdminLabel className="mb-0">Links</AdminLabel>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          links: [...editing.links, { label: "", url: "" }],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#76ABAE] hover:underline"
                    >
                      <Plus size={13} /> Add link
                    </button>
                  </div>
                  <div className="space-y-2">
                    {editing.links.map((l, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <AdminInput
                          placeholder="Label"
                          value={l.label}
                          onChange={(e) => {
                            const next = [...editing.links];
                            next[idx] = { ...l, label: e.target.value };
                            setEditing({ ...editing, links: next });
                          }}
                          className="w-36 shrink-0"
                        />
                        <AdminInput
                          placeholder="URL"
                          value={l.url}
                          onChange={(e) => {
                            const next = [...editing.links];
                            next[idx] = { ...l, url: e.target.value };
                            setEditing({ ...editing, links: next });
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              links: editing.links.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-2 text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-3.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <Lock size={12} />
                    Private Notes (Never Published)
                  </div>
                  <AdminTextarea
                    rows={3}
                    value={editing.private_notes}
                    onChange={(e) => setEditing({ ...editing, private_notes: e.target.value })}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center gap-2.5 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={editing.featured}
                      onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                      className="h-4 w-4 accent-[#76ABAE]"
                    />
                    Featured on homepage &ldquo;Now&rdquo; strip
                  </label>
                </div>
              </div>
            }
          />

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <AdminButton onClick={handleSaveEdit} disabled={saving || !editing.title.trim()}>
              {saving ? "Saving…" : "Save Changes"}
            </AdminButton>
            <AdminButton variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </AdminButton>
          </div>
        </AdminCard>
      )}

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "ecommerce-ops", "full-stack", "ai", "learning"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? "border-[#76ABAE] bg-[#76ABAE]/15 text-[#76ABAE]"
                  : "border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {cat === "all" ? "All Tracks" : PROGRESS_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "public", "draft", "private"] as const).map((vis) => (
            <button
              key={vis}
              onClick={() => setVisibilityFilter(vis)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                visibilityFilter === vis
                  ? "border-white/40 bg-white/15 text-white"
                  : "border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {vis}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div className="grid grid-cols-1 gap-3">
        {filtered.map((entry) => {
          const linkedProject = entry.project_id ? projectMap.get(entry.project_id) : null;
          return (
            <AdminCard
              key={entry.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#76ABAE]">
                    {PROGRESS_CATEGORY_LABELS[entry.category]}
                  </span>
                  <StatusPill tone={STATUS_TONE[entry.status]}>
                    {PROGRESS_STATUS_LABELS[entry.status]}
                  </StatusPill>
                  <StatusPill tone={VISIBILITY_TONE[entry.visibility]}>
                    {entry.visibility}
                  </StatusPill>
                  {entry.private_notes && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-amber-300/80">
                      <Lock size={11} /> Has private notes
                    </span>
                  )}
                </div>

                <p className="truncate font-semibold text-white">{entry.title}</p>
                {entry.summary && (
                  <p className="line-clamp-2 text-xs text-zinc-400">{entry.summary}</p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                  <span>{new Date(entry.happened_at).toLocaleDateString()}</span>
                  {linkedProject && <span>Project: {linkedProject.title}</span>}
                  {entry.public_metrics.length > 0 && (
                    <span>{entry.public_metrics.length} metric(s)</span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/[0.06] pt-2 sm:border-t-0 sm:pt-0">
                <select
                  aria-label={`Change visibility for ${entry.title}`}
                  value={entry.visibility}
                  onChange={(e) =>
                    void quickUpdate(entry, { visibility: e.target.value as Visibility })
                  }
                  className="rounded-lg border border-white/10 bg-[#0A141A] px-2 py-1 text-xs text-zinc-200 outline-none focus:border-[#76ABAE]"
                >
                  <option value="private">Private</option>
                  <option value="draft">Draft</option>
                  <option value="public">Public</option>
                </select>

                <button
                  type="button"
                  onClick={() => startEdit(entry)}
                  aria-label={`Edit ${entry.title}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(entry.id, entry.title)}
                  aria-label={`Delete ${entry.title}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </AdminCard>
          );
        })}

        {filtered.length === 0 && (
          <AdminCard className="py-12 text-center">
            <p className="text-sm font-medium text-white">No progress entries match this filter.</p>
            <p className="mt-1 text-xs text-zinc-500">
              Use <span className="font-semibold text-[#76ABAE]">+ Quick Log</span> (or Ctrl+J) to log your first milestone.
            </p>
          </AdminCard>
        )}
      </div>

      <QuickLogDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        projects={projects}
        onSaved={(entry) => setEntries((prev) => [entry, ...prev])}
      />
    </div>
  );
}
