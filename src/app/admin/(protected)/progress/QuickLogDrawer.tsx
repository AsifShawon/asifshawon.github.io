"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveProgressEntry } from "@/app/admin/actions";
import PublicPreviewToggle from "@/app/admin/PublicPreviewToggle";
import ProgressEntryCard from "@/app/components/ProgressEntryCard";
import { toPublicProgressDTO } from "@/lib/progressQueries";
import type {
  MetricItem,
  ProgressCategory,
  ProgressEntry,
  ProgressLink,
  ProgressStatus,
  Visibility,
} from "@/lib/supabase/types";
import { AdminButton, AdminInput, AdminLabel, AdminTextarea } from "../../ui";

interface ProjectOption {
  id: string;
  title: string;
  slug: string;
}

const CATEGORIES: { value: ProgressCategory; label: string }[] = [
  { value: "ecommerce-ops", label: "Ecommerce Ops" },
  { value: "full-stack", label: "Full-Stack" },
  { value: "ai", label: "AI" },
  { value: "learning", label: "Learning" },
];

const STATUSES: { value: ProgressStatus; label: string }[] = [
  { value: "in-progress", label: "In Progress" },
  { value: "shipped", label: "Shipped" },
  { value: "planned", label: "Planned" },
  { value: "paused", label: "Paused" },
];

const VISIBILITIES: { value: Visibility; label: string }[] = [
  { value: "private", label: "Private" },
  { value: "draft", label: "Draft" },
  { value: "public", label: "Public" },
];

interface QuickLogDrawerProps {
  open: boolean;
  onClose: () => void;
  projects?: ProjectOption[];
  onSaved?: (entry: ProgressEntry) => void;
}

export default function QuickLogDrawer({
  open,
  onClose,
  projects: initialProjects,
  onSaved,
}: QuickLogDrawerProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectOption[]>(initialProjects ?? []);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ProgressCategory>("ecommerce-ops");
  const [status, setStatus] = useState<ProgressStatus>("in-progress");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [summary, setSummary] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [projectId, setProjectId] = useState("");
  const [featured, setFeatured] = useState(false);
  const [metrics, setMetrics] = useState<MetricItem[]>([]);
  const [links, setLinks] = useState<ProgressLink[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialProjects) {
      setProjects(initialProjects);
      return;
    }
    if (projects.length > 0) return;

    const supabase = createClient();
    void supabase
      .from("projects")
      .select("id, title, slug")
      .order("sort_order", { ascending: true })
      .then(({ data }) => {
        if (data) setProjects(data as ProjectOption[]);
      });
  }, [open, initialProjects, projects.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && title.trim() && !saving) {
        e.preventDefault();
        void handleSubmit();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, title, category, status, visibility, summary, privateNotes, projectId, featured, metrics, links, saving]);

  function resetForm() {
    setTitle("");
    setCategory("ecommerce-ops");
    setStatus("in-progress");
    setVisibility("private");
    setSummary("");
    setPrivateNotes("");
    setProjectId("");
    setFeatured(false);
    setMetrics([]);
    setLinks([]);
    setError(null);
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError(null);

    const res = await saveProgressEntry({
      title,
      category,
      status,
      visibility,
      summary,
      private_notes: privateNotes,
      public_metrics: metrics,
      links,
      project_id: projectId || null,
      featured,
    });

    setSaving(false);

    if (res.error || !res.data) {
      setError(res.error ?? "Failed to save progress entry.");
      return;
    }

    onSaved?.(res.data);
    resetForm();
    onClose();
    router.refresh();
  }

  if (!open) return null;

  const selectedProject = projects.find((p) => p.id === projectId) ?? null;
  const previewDto = toPublicProgressDTO({
    id: "preview",
    title: title || "Weekly progress milestone",
    category,
    status,
    summary,
    public_metrics: metrics,
    links,
    project_id: projectId || null,
    featured,
    happened_at: new Date().toISOString(),
  });

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/65 backdrop-blur-sm">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Progress Log"
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-[#0C161C] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Quick Progress Log</h2>
            <p className="text-xs text-zinc-400">
              60-second weekly log · <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+Enter</kbd> to save
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Log"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <p className="mb-4 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <PublicPreviewToggle
            visibility={visibility}
            hasPrivateNotes={privateNotes.trim().length > 0}
            preview={
              <ProgressEntryCard
                entry={previewDto}
                projectLink={selectedProject ? { title: selectedProject.title, slug: selectedProject.slug } : null}
              />
            }
            editor={
              <div className="space-y-4">
                <div>
                  <AdminLabel>Title *</AdminLabel>
                  <AdminInput
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Automated weekly SKU stock reconciliation"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <AdminLabel>Category</AdminLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORIES.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setCategory(c.value)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            category === c.value
                              ? "border-[#76ABAE] bg-[#76ABAE]/20 text-[#76ABAE]"
                              : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <AdminLabel>Status</AdminLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {STATUSES.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => setStatus(s.value)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            status === s.value
                              ? "border-[#76ABAE] bg-[#76ABAE]/20 text-[#76ABAE]"
                              : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <AdminLabel>Visibility (defaults to Private)</AdminLabel>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#0A141A] p-1">
                      {VISIBILITIES.map((v) => (
                        <button
                          key={v.value}
                          type="button"
                          onClick={() => setVisibility(v.value)}
                          className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                            visibility === v.value
                              ? v.value === "public"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : v.value === "draft"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-white/15 text-white"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <AdminLabel>Link to Project (Optional)</AdminLabel>
                    <select
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                    >
                      <option value="">None (Standalone log)</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <AdminLabel>Public Summary (2–3 sentences)</AdminLabel>
                  <AdminTextarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="What you shipped, solved, or learned — safe for recruiters and public visitors."
                  />
                </div>

                {/* Metrics */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <AdminLabel className="mb-0">Public Metrics</AdminLabel>
                    <button
                      type="button"
                      onClick={() => setMetrics((m) => [...m, { label: "", value: "" }])}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#76ABAE] hover:underline"
                    >
                      <Plus size={13} /> Add metric
                    </button>
                  </div>
                  {metrics.length > 0 && (
                    <div className="space-y-2">
                      {metrics.map((metric, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <AdminInput
                            placeholder="Value (e.g. -35%)"
                            value={metric.value}
                            onChange={(e) => {
                              const next = [...metrics];
                              next[idx] = { ...metric, value: e.target.value };
                              setMetrics(next);
                            }}
                            className="w-36 shrink-0"
                          />
                          <AdminInput
                            placeholder="Label (e.g. Weekly QC time)"
                            value={metric.label}
                            onChange={(e) => {
                              const next = [...metrics];
                              next[idx] = { ...metric, label: e.target.value };
                              setMetrics(next);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setMetrics(metrics.filter((_, i) => i !== idx))}
                            className="p-2 text-zinc-500 hover:text-red-400"
                            aria-label="Remove metric"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Links */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <AdminLabel className="mb-0">Links (Demo, Repo, Blog Post)</AdminLabel>
                    <button
                      type="button"
                      onClick={() => setLinks((l) => [...l, { label: "", url: "" }])}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#76ABAE] hover:underline"
                    >
                      <Plus size={13} /> Add link
                    </button>
                  </div>
                  {links.length > 0 && (
                    <div className="space-y-2">
                      {links.map((link, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <AdminInput
                            placeholder="Label (e.g. Write-up)"
                            value={link.label}
                            onChange={(e) => {
                              const next = [...links];
                              next[idx] = { ...link, label: e.target.value };
                              setLinks(next);
                            }}
                            className="w-36 shrink-0"
                          />
                          <AdminInput
                            placeholder="https://... or /blog/..."
                            value={link.url}
                            onChange={(e) => {
                              const next = [...links];
                              next[idx] = { ...link, url: e.target.value };
                              setLinks(next);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setLinks(links.filter((_, i) => i !== idx))}
                            className="p-2 text-zinc-500 hover:text-red-400"
                            aria-label="Remove link"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Private Notes */}
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-3.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <Lock size={12} />
                    Private Notes (Never Published)
                  </div>
                  <p className="mb-2 text-[11px] text-amber-200/70">
                    Internal company details, raw numbers, or blockers. Physically stripped from all public views and previews.
                  </p>
                  <AdminTextarea
                    rows={3}
                    value={privateNotes}
                    onChange={(e) => setPrivateNotes(e.target.value)}
                    placeholder="Internal context only visible to you in Admin..."
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#76ABAE]"
                  />
                  Pin as featured on the homepage &ldquo;Now&rdquo; strip
                </label>
              </div>
            }
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] px-5 py-3.5">
          <AdminButton variant="secondary" type="button" onClick={onClose}>
            Cancel
          </AdminButton>
          <AdminButton
            type="button"
            onClick={handleSubmit}
            disabled={saving || !title.trim()}
          >
            {saving ? "Saving…" : `Save (${visibility})`}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}
