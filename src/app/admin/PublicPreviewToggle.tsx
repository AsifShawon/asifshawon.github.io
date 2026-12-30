"use client";

import { useState } from "react";
import { Eye, Monitor, Pencil, ShieldCheck, Smartphone } from "lucide-react";
import type { Visibility } from "@/lib/supabase/types";

interface PublicPreviewToggleProps {
  /** Current visibility of the item being edited, shown in the status badge. */
  visibility?: Visibility;
  /** Whether private notes exist on this item (reassures the author they're stripped). */
  hasPrivateNotes?: boolean;
  /** Editor content shown when mode === "edit". */
  editor: React.ReactNode;
  /** Real public React component rendered from live form state (omitting private_notes). */
  preview: React.ReactNode;
  /** Optional extra controls placed on the right side of the toggle bar. */
  rightSlot?: React.ReactNode;
}

/**
 * Reusable Admin preview toggle (`Edit | Public Preview` + `Desktop | Mobile`).
 * Renders the real public React component directly inside a scoped
 * `.verdant-preview` light-theme canvas with zero iframes or draftMode routes.
 */
export default function PublicPreviewToggle({
  visibility = "draft",
  hasPrivateNotes = false,
  editor,
  preview,
  rightSlot,
}: PublicPreviewToggleProps) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0A141A] px-3 py-2">
        <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5">
          <button
            type="button"
            onClick={() => setMode("edit")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "edit"
                ? "bg-white text-[#0C161C]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Pencil size={13} />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "preview"
                ? "bg-white text-[#0C161C]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Eye size={13} />
            Public Preview
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "preview" && (
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  viewport === "desktop"
                    ? "bg-[#76ABAE]/20 text-[#76ABAE]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Monitor size={12} />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  viewport === "mobile"
                    ? "bg-[#76ABAE]/20 text-[#76ABAE]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Smartphone size={12} />
                Mobile (390px)
              </button>
            </div>
          )}
          {rightSlot}
        </div>
      </div>

      {mode === "edit" ? (
        editor
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} className="shrink-0" />
              Public Projection Active — {hasPrivateNotes ? "your private notes are stripped" : "private_notes omitted"}
            </span>
            {visibility !== "public" && (
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                {visibility} · not yet live
              </span>
            )}
          </div>

          <div className="flex justify-center overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/70 p-3 sm:p-5">
            <div
              className={`verdant-preview w-full rounded-2xl border border-[var(--site-border)] p-4 sm:p-8 shadow-xl transition-all ${
                viewport === "mobile" ? "max-w-[390px]" : "max-w-4xl"
              }`}
            >
              {preview}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
