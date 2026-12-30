import Link from "next/link";
import { ArrowUpRight, FolderKanban } from "lucide-react";
import type {
  ProgressCategory,
  ProgressStatus,
  PublicProgressEntry,
} from "@/lib/supabase/types";

export const PROGRESS_CATEGORY_LABELS: Record<ProgressCategory, string> = {
  "ecommerce-ops": "Ecommerce Ops",
  "full-stack": "Full-Stack",
  ai: "AI",
  learning: "Learning",
};

export const PROGRESS_STATUS_LABELS: Record<ProgressStatus, string> = {
  planned: "Planned",
  "in-progress": "In Progress",
  shipped: "Shipped",
  paused: "Paused",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export interface ProgressEntryCardProps {
  entry: PublicProgressEntry;
  projectLink?: { title: string; slug: string } | null;
  compact?: boolean;
}

/**
 * Public-safe progress entry card rendered on `/progress`, the homepage "Now"
 * strip, and inside Admin's `PublicPreviewToggle`.
 * Accepts ONLY `PublicProgressEntry` — `private_notes` is never part of its API.
 */
export default function ProgressEntryCard({
  entry,
  projectLink,
  compact = false,
}: ProgressEntryCardProps) {
  const dateLabel = formatDate(entry.happened_at);

  return (
    <article className={`progress-card${compact ? " progress-card--compact" : ""}`}>
      <div className="progress-card__meta">
        <span className="progress-card__category">
          {PROGRESS_CATEGORY_LABELS[entry.category] ?? entry.category}
        </span>
        <span className={`progress-status progress-status--${entry.status}`}>
          <span className="progress-status__dot" aria-hidden="true" />
          {PROGRESS_STATUS_LABELS[entry.status] ?? entry.status}
        </span>
        {dateLabel && (
          <time dateTime={entry.happened_at} className="progress-card__date">
            {dateLabel}
          </time>
        )}
      </div>

      <h3 className="progress-card__title">{entry.title || "Untitled progress update"}</h3>

      {entry.summary && (
        <p className="progress-card__summary">{entry.summary}</p>
      )}

      {entry.public_metrics.length > 0 && (
        <ul className="progress-card__metrics" aria-label="Measured outcomes">
          {entry.public_metrics.map((metric, idx) => (
            <li key={`${metric.label}-${idx}`} className="progress-metric">
              <span className="progress-metric__value">{metric.value}</span>
              <span className="progress-metric__label">{metric.label}</span>
            </li>
          ))}
        </ul>
      )}

      {(projectLink || entry.links.length > 0) && (
        <div className="progress-card__footer">
          {projectLink && (
            <Link
              href={`/projects/${projectLink.slug}`}
              className="progress-chip progress-chip--project"
            >
              <FolderKanban size={13} strokeWidth={1.9} aria-hidden="true" />
              <span>{projectLink.title}</span>
            </Link>
          )}

          {entry.links.map((link, idx) => (
            <a
              key={`${link.url}-${idx}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="progress-chip"
            >
              <span>{link.label}</span>
              <ArrowUpRight size={13} strokeWidth={1.9} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </article>
  );
}
