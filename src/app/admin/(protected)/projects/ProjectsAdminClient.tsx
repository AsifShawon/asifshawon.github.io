"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { saveProject } from "@/app/admin/actions";
import PublicPreviewToggle from "@/app/admin/PublicPreviewToggle";
import { toPublicProjectDTO } from "@/lib/projectQueries";
import { toProjectCaseStudy } from "@/app/(portfolio)/projects/transform";
import type {
  MetricItem,
  ProjectCaseStudyData,
  ProjectCategory,
  ProjectRow,
  Visibility,
} from "@/lib/supabase/types";
import {
  AdminButton,
  AdminCard,
  AdminHeading,
  AdminInput,
  AdminLabel,
  AdminTextarea,
  IconChip,
  StatusPill,
} from "../../ui";
import ImageUploadField from "../../ImageUploadField";
import { FolderKanban, Lock, Pencil, Plus, Trash2, X } from "lucide-react";

type ProjectForm = {
  id?: string;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  cover_image_url: string;
  gallery_images: string[];
  background_color: string;
  live_link: string;
  github_link: string;
  tech_stack: string[];
  sort_order: number;
  visibility: Visibility;
  category: ProjectCategory;
  year: string;
  role: string;
  featured: boolean;
  case_study: ProjectCaseStudyData;
  private_notes: string;
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const EMPTY_FORM: ProjectForm = {
  title: "",
  slug: "",
  short_description: "",
  description: "",
  cover_image_url: "",
  gallery_images: [],
  background_color: "#176C52",
  live_link: "",
  github_link: "",
  tech_stack: [],
  sort_order: 0,
  visibility: "draft",
  category: "full-stack",
  year: String(new Date().getFullYear()),
  role: "",
  featured: false,
  case_study: { problem: "", solution: "", outcome: "", metrics: [] },
  private_notes: "",
};

const VISIBILITY_TONE: Record<Visibility, "neutral" | "warning" | "success"> = {
  private: "neutral",
  draft: "warning",
  public: "success",
};

function rowToForm(row: ProjectRow): ProjectForm {
  const cs = row.case_study ?? {};
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    short_description: row.short_description ?? "",
    description: row.description ?? "",
    cover_image_url: row.cover_image_url ?? "",
    gallery_images: row.gallery_images ?? [],
    background_color: row.background_color ?? "#176C52",
    live_link: row.live_link ?? "",
    github_link: row.github_link ?? "",
    tech_stack: row.tech_stack ?? [],
    sort_order: row.sort_order,
    visibility: row.visibility ?? "public",
    category: row.category ?? "full-stack",
    year: row.year ? String(row.year) : "",
    role: row.role ?? "",
    featured: Boolean(row.featured),
    case_study: {
      ...cs,
      problem: cs.problem ?? "",
      solution: cs.solution ?? "",
      outcome: cs.outcome ?? "",
      metrics: cs.metrics ?? [],
    },
    private_notes: row.private_notes ?? "",
  };
}

export default function ProjectsAdminClient({
  initialProjects,
}: {
  initialProjects: ProjectRow[];
}) {
  const [projects, setProjects] = useState<ProjectRow[]>(initialProjects);
  const [form, setForm] = useState<ProjectForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  useEffect(() => {
    const editId = searchParams?.get("edit");
    if (!editId) return;
    const match = projects.find((p) => p.id === editId);
    if (match) setForm(rowToForm(match));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function startNew() {
    setForm({ ...EMPTY_FORM, sort_order: projects.length });
    setError(null);
  }

  function startEdit(project: ProjectRow) {
    setForm(rowToForm(project));
    setError(null);
  }

  function updateCaseStudy(patch: Partial<ProjectCaseStudyData>) {
    if (!form) return;
    setForm({
      ...form,
      case_study: { ...form.case_study, ...patch },
    });
  }

  async function handleSave() {
    if (!form) return;
    setSaving(true);
    setError(null);

    const parsedYear = form.year.trim() ? Number(form.year.trim()) : null;
    const res = await saveProject({
      id: form.id,
      title: form.title,
      slug: form.slug.trim() || slugify(form.title),
      short_description: form.short_description,
      description: form.description,
      cover_image_url: form.cover_image_url,
      gallery_images: form.gallery_images,
      background_color: form.background_color,
      live_link: form.live_link,
      github_link: form.github_link,
      tech_stack: form.tech_stack,
      sort_order: form.sort_order,
      visibility: form.visibility,
      category: form.category,
      year: Number.isFinite(parsedYear) ? parsedYear : null,
      role: form.role,
      featured: form.featured,
      case_study: {
        ...form.case_study,
        metrics: (form.case_study.metrics ?? []).filter(
          (m) => m.label.trim() && m.value.trim()
        ),
      },
      private_notes: form.private_notes,
    });

    setSaving(false);

    if (res.error || !res.data) {
      setError(res.error ?? "Failed to save project");
      return;
    }

    const saved = res.data;
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      const next = exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
      return next.sort((a, b) => a.sort_order - b.sort_order);
    });
    setForm(null);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("projects").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }

  const previewCaseStudy = form
    ? toProjectCaseStudy(
        toPublicProjectDTO({
          id: form.id ?? "preview",
          title: form.title || "Untitled Case Study",
          slug: form.slug || slugify(form.title || "preview"),
          short_description: form.short_description,
          description: form.description,
          cover_image_url: form.cover_image_url || null,
          gallery_images: form.gallery_images,
          background_color: form.background_color,
          live_link: form.live_link || null,
          github_link: form.github_link || null,
          tech_stack: form.tech_stack,
          sort_order: form.sort_order,
          category: form.category,
          year: form.year ? Number(form.year) : null,
          role: form.role || null,
          featured: form.featured,
          case_study: form.case_study,
        }),
        0
      )
    : null;

  const metrics: MetricItem[] = form?.case_study.metrics ?? [];

  return (
    <div>
      <AdminHeading
        title="Projects & Case Studies"
        subtitle="Manage public case studies, business outcomes, and visibility"
        action={
          !form && (
            <AdminButton onClick={startNew}>
              <Plus size={16} /> New Project
            </AdminButton>
          )
        }
      />

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {form && previewCaseStudy && (
        <AdminCard className="mb-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              {form.id ? "Edit Case Study" : "New Case Study"}
            </h2>
            <button onClick={() => setForm(null)} className="text-gray-400 hover:text-white">
              <X size={18} />
            </button>
          </div>

          <PublicPreviewToggle
            visibility={form.visibility}
            hasPrivateNotes={form.private_notes.trim().length > 0}
            preview={
              <div className="space-y-6">
                <div>
                  <p className="type-label text-[var(--site-primary)]">
                    01 · {previewCaseStudy.category}
                    {previewCaseStudy.year ? ` · ${previewCaseStudy.year}` : ""}
                  </p>
                  <h1 className="type-h1 mt-2 text-[var(--site-text-strong)]">
                    {previewCaseStudy.projectTitle}
                  </h1>
                  {previewCaseStudy.shortDescription && (
                    <p className="type-body-lg mt-3 text-[var(--site-text)]">
                      {previewCaseStudy.shortDescription}
                    </p>
                  )}
                </div>

                {previewCaseStudy.metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {previewCaseStudy.metrics.map((m, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface-raised)] p-3.5"
                      >
                        <p className="font-mono text-lg font-medium text-[var(--site-primary)]">
                          {m.value}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--site-text-on-surface)]">
                          {m.label}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {previewCaseStudy.problem && (
                  <section className="space-y-1.5">
                    <h2 className="type-h3">01 / Context &amp; Problem</h2>
                    <p className="type-body whitespace-pre-line">{previewCaseStudy.problem}</p>
                  </section>
                )}

                {previewCaseStudy.solution && (
                  <section className="space-y-1.5">
                    <h2 className="type-h3">02 / System &amp; Tech Built</h2>
                    <p className="type-body whitespace-pre-line">{previewCaseStudy.solution}</p>
                  </section>
                )}

                {previewCaseStudy.outcomeText && (
                  <section className="space-y-1.5">
                    <h2 className="type-h3">03 / Operational &amp; Business Outcome</h2>
                    <p className="type-body whitespace-pre-line">{previewCaseStudy.outcomeText}</p>
                  </section>
                )}

                {!previewCaseStudy.problem &&
                  !previewCaseStudy.solution &&
                  previewCaseStudy.overview && (
                    <section className="space-y-1.5">
                      <h2 className="type-h3">Overview</h2>
                      <p className="type-body">{previewCaseStudy.overview}</p>
                    </section>
                  )}

                {previewCaseStudy.techStack.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {previewCaseStudy.techStack.map((tech) => (
                      <span key={tech} className="progress-chip">
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            }
            editor={
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <AdminLabel>Title</AdminLabel>
                  <AdminInput
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <AdminLabel>Slug</AdminLabel>
                  <AdminInput
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder={slugify(form.title) || "auto-generated-from-title"}
                  />
                </div>

                <div>
                  <AdminLabel>Category</AdminLabel>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProjectCategory })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                  >
                    <option value="ecommerce-ops">Ecommerce &amp; Ops</option>
                    <option value="full-stack">Full-Stack</option>
                    <option value="ai">AI &amp; ML</option>
                  </select>
                </div>

                <div>
                  <AdminLabel>Visibility</AdminLabel>
                  <select
                    value={form.visibility}
                    onChange={(e) =>
                      setForm({ ...form, visibility: e.target.value as Visibility })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0A141A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#76ABAE]"
                  >
                    <option value="private">Private</option>
                    <option value="draft">Draft</option>
                    <option value="public">Public</option>
                  </select>
                </div>

                <div>
                  <AdminLabel>Year</AdminLabel>
                  <AdminInput
                    type="number"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    placeholder="2026"
                  />
                </div>

                <div>
                  <AdminLabel>Role</AdminLabel>
                  <AdminInput
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Solo Developer / Ecommerce Ops Lead"
                  />
                </div>

                <div className="md:col-span-2">
                  <AdminLabel>Short Description (teaser line)</AdminLabel>
                  <AdminInput
                    value={form.short_description}
                    onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  />
                </div>

                {/* Lean Case Study Fields */}
                <div className="md:col-span-2 rounded-xl border border-white/10 bg-[#081016] p-4 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#76ABAE]">
                    Case Study Structure (Problem → Solution → Outcome)
                  </p>

                  <div>
                    <AdminLabel>01 / Context &amp; Problem</AdminLabel>
                    <AdminTextarea
                      rows={3}
                      value={form.case_study.problem ?? ""}
                      onChange={(e) => updateCaseStudy({ problem: e.target.value })}
                      placeholder="What operational or user bottleneck needed solving?"
                    />
                  </div>

                  <div>
                    <AdminLabel>02 / System &amp; Tech Built (Solution)</AdminLabel>
                    <AdminTextarea
                      rows={4}
                      value={form.case_study.solution ?? ""}
                      onChange={(e) => updateCaseStudy({ solution: e.target.value })}
                      placeholder="Architecture, key workflows, and engineering decisions."
                    />
                  </div>

                  <div>
                    <AdminLabel>03 / Operational &amp; Business Outcome</AdminLabel>
                    <AdminTextarea
                      rows={3}
                      value={form.case_study.outcome ?? ""}
                      onChange={(e) => updateCaseStudy({ outcome: e.target.value })}
                      placeholder="Measurable impact (one bullet per line or a short paragraph)."
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <AdminLabel className="mb-0">KPI / Outcome Metrics</AdminLabel>
                      <button
                        type="button"
                        onClick={() =>
                          updateCaseStudy({
                            metrics: [...metrics, { label: "", value: "" }],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#76ABAE] hover:underline"
                      >
                        <Plus size={13} /> Add metric
                      </button>
                    </div>
                    <div className="space-y-2">
                      {metrics.map((metric, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <AdminInput
                            placeholder="Value (e.g. -40%)"
                            value={metric.value}
                            onChange={(e) => {
                              const next = [...metrics];
                              next[idx] = { ...metric, value: e.target.value };
                              updateCaseStudy({ metrics: next });
                            }}
                            className="w-36 shrink-0"
                          />
                          <AdminInput
                            placeholder="Label (e.g. Manual catalog prep)"
                            value={metric.label}
                            onChange={(e) => {
                              const next = [...metrics];
                              next[idx] = { ...metric, label: e.target.value };
                              updateCaseStudy({ metrics: next });
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateCaseStudy({
                                metrics: metrics.filter((_, i) => i !== idx),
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
                </div>

                <div className="md:col-span-2">
                  <ImageUploadField
                    label="Cover Image"
                    value={form.cover_image_url}
                    onChange={(url) => setForm({ ...form, cover_image_url: url })}
                    folder="projects"
                  />
                </div>

                <div className="md:col-span-2">
                  <AdminLabel>Gallery Images (one URL per line)</AdminLabel>
                  <AdminTextarea
                    rows={2}
                    value={form.gallery_images.join("\n")}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gallery_images: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>

                <div>
                  <AdminLabel>Live Link</AdminLabel>
                  <AdminInput
                    value={form.live_link}
                    onChange={(e) => setForm({ ...form, live_link: e.target.value })}
                  />
                </div>
                <div>
                  <AdminLabel>GitHub Link</AdminLabel>
                  <AdminInput
                    value={form.github_link}
                    onChange={(e) => setForm({ ...form, github_link: e.target.value })}
                  />
                </div>

                <div>
                  <AdminLabel>Tech Stack (comma-separated)</AdminLabel>
                  <AdminInput
                    value={form.tech_stack.join(", ")}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tech_stack: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>

                <div>
                  <AdminLabel>Sort Order</AdminLabel>
                  <AdminInput
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                  />
                </div>

                <div className="md:col-span-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-3.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <Lock size={12} />
                    Private Notes (Never Published)
                  </div>
                  <AdminTextarea
                    rows={2}
                    value={form.private_notes}
                    onChange={(e) => setForm({ ...form, private_notes: e.target.value })}
                    placeholder="Internal client/company details — stripped from all public views and previews."
                  />
                </div>
              </div>
            }
          />

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <AdminButton
              onClick={handleSave}
              disabled={saving || !form.title}
              className="w-full sm:w-auto"
            >
              {saving ? "Saving…" : "Save Case Study"}
            </AdminButton>
            <AdminButton
              variant="secondary"
              onClick={() => setForm(null)}
              className="w-full sm:w-auto"
            >
              Cancel
            </AdminButton>
          </div>
        </AdminCard>
      )}

      <div className="grid grid-cols-1 gap-3">
        {projects.map((project) => {
          const vis: Visibility = project.visibility ?? "public";
          return (
            <AdminCard
              key={project.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <IconChip tone="accent">
                  <FolderKanban size={18} />
                </IconChip>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-white">{project.title}</p>
                    <StatusPill tone={VISIBILITY_TONE[vis]}>{vis}</StatusPill>
                  </div>
                  <p className="truncate text-xs text-gray-500">
                    /{project.slug}
                    {project.category ? ` · ${project.category}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/[0.06] pt-2 sm:border-t-0 sm:pt-0">
                <button
                  onClick={() => startEdit(project)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl p-2 text-gray-400 hover:bg-white/5 hover:text-white sm:h-8 sm:w-8"
                  aria-label={`Edit ${project.title}`}
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => handleDelete(project.id)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl p-2 text-gray-400 hover:bg-red-500/10 hover:text-red-400 sm:h-8 sm:w-8"
                  aria-label={`Delete ${project.title}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </AdminCard>
          );
        })}
        {projects.length === 0 && !form && (
          <p className="text-sm text-gray-500">No projects yet. Create one to get started.</p>
        )}
      </div>
    </div>
  );
}
