"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProgressEntryCard, {
  PROGRESS_CATEGORY_LABELS,
  PROGRESS_STATUS_LABELS,
} from "@/app/components/ProgressEntryCard";
import type {
  ProgressCategory,
  ProgressStatus,
  PublicProgressEntry,
} from "@/lib/supabase/types";

const TRACKS: ProgressCategory[] = ["ecommerce-ops", "full-stack", "ai", "learning"];
const STATUS_FILTERS: (ProgressStatus | "all")[] = ["all", "shipped", "in-progress", "planned"];

function monthKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default function ProgressFeedClient({
  entries,
  projectLinks,
}: {
  entries: PublicProgressEntry[];
  projectLinks: Record<string, { title: string; slug: string }>;
}) {
  const [category, setCategory] = useState<ProgressCategory | "all">("all");
  const [status, setStatus] = useState<ProgressStatus | "all">("all");

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (status !== "all" && entry.status !== status) return false;
      return true;
    });
  }, [entries, category, status]);

  const groupedByMonth = useMemo(() => {
    const groups: { month: string; items: PublicProgressEntry[] }[] = [];
    for (const item of filtered) {
      const month = monthKey(item.happened_at);
      const last = groups[groups.length - 1];
      if (last && last.month === month) {
        last.items.push(item);
      } else {
        groups.push({ month, items: [item] });
      }
    }
    return groups;
  }, [filtered]);

  return (
    <div className="mt-12 space-y-12 lg:mt-14">
      {/* Active Tracks Strip */}
      <section aria-label="Active tracks">
        <div className="progress-tracks">
          {TRACKS.map((track) => {
            const trackEntries = entries.filter((e) => e.category === track);
            const activeCount = trackEntries.filter((e) => e.status === "in-progress").length;
            const shippedCount = trackEntries.filter((e) => e.status === "shipped").length;
            const latest = trackEntries[0];
            const isSelected = category === track;

            return (
              <button
                key={track}
                type="button"
                onClick={() => setCategory(isSelected ? "all" : track)}
                className={`progress-track-card${isSelected ? " progress-track-card--active" : ""}`}
              >
                <span className="progress-track-card__label">
                  {PROGRESS_CATEGORY_LABELS[track]}
                </span>
                <span className="progress-track-card__counts">
                  {activeCount} active · {shippedCount} shipped
                </span>
                <span className="progress-track-card__latest">
                  {latest ? latest.title : "Updates coming soon"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="progress-filters">
        <div className="progress-filters__group" role="group" aria-label="Filter by track">
          {(["all", ...TRACKS] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`progress-filter-pill${category === cat ? " progress-filter-pill--active" : ""}`}
            >
              {cat === "all" ? "All Tracks" : PROGRESS_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="progress-filters__group" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`progress-filter-pill${status === st ? " progress-filter-pill--active" : ""}`}
            >
              {st === "all" ? "Any Status" : PROGRESS_STATUS_LABELS[st]}
            </button>
          ))}
        </div>
      </div>

      {/* Chronological Timeline */}
      {groupedByMonth.length > 0 ? (
        <div className="space-y-12">
          {groupedByMonth.map((group) => (
            <section key={group.month} className="progress-month">
              <h2 className="progress-month__heading">{group.month}</h2>
              <div className="progress-timeline">
                {group.items.map((entry) => (
                  <div key={entry.id} className="progress-timeline__item">
                    <span className="progress-timeline__node" aria-hidden="true" />
                    <ProgressEntryCard
                      entry={entry}
                      projectLink={entry.project_id ? projectLinks[entry.project_id] ?? null : null}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="ml-card ml-card--mist p-8 text-center">
          <p className="type-h3 text-[var(--site-text-strong)]">
            {entries.length === 0 ? "First public log coming soon" : "No milestones match this filter"}
          </p>
          <p className="type-small mx-auto mt-2 max-w-md text-[var(--site-text-muted)]">
            {entries.length === 0
              ? "Public updates across E-commerce Ops, Full-Stack, and AI will appear here as they are published."
              : "Try clearing a filter above to see the full timeline."}
          </p>
          {entries.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setStatus("all");
              }}
              className="progress-filter-pill progress-filter-pill--active mt-5"
            >
              Reset filters
            </button>
          ) : (
            <Link href="/projects" className="progress-chip progress-chip--project mt-5 inline-flex">
              Explore shipped projects
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
