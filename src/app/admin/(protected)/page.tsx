import Link from "next/link";
import { AlertTriangle, Activity, Eye, Heart, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PROGRESS_CATEGORY_LABELS } from "@/app/components/ProgressEntryCard";
import type {
  Comment,
  ProgressCategory,
  ProgressEntry,
  Visibility,
} from "@/lib/supabase/types";
import { AdminCard, AdminHeading, Avatar, StatTile, StatusPill } from "../ui";

const TRACKS: ProgressCategory[] = ["ecommerce-ops", "full-stack", "ai", "learning"];
const STALE_DAYS = 14;

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [progressResult, projectsResult, postsResult, likesResult, commentsResult] =
    await Promise.all([
      supabase
        .from("progress_entries")
        .select("id, title, category, status, visibility, updated_at, happened_at")
        .order("updated_at", { ascending: false })
        .returns<
          Pick<
            ProgressEntry,
            "id" | "title" | "category" | "status" | "visibility" | "updated_at" | "happened_at"
          >[]
        >(),
      supabase
        .from("projects")
        .select("id, visibility")
        .returns<{ id: string; visibility?: Visibility }[]>(),
      supabase
        .from("blog_posts")
        .select("id, views, published, archived")
        .returns<{ id: string; views: number | null; published: boolean; archived: boolean }[]>(),
      supabase.from("likes").select("*", { count: "exact", head: true }),
      supabase
        .from("comments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5)
        .returns<Comment[]>(),
    ]);

  const progressEntries = progressResult.data ?? [];
  const projects = projectsResult.data ?? [];
  const posts = postsResult.data ?? [];
  const totalViews = posts.reduce((sum, row) => sum + (row.views ?? 0), 0);
  const totalLikes = likesResult.count ?? 0;
  const recentComments = commentsResult.data ?? [];

  const staleCutoffMs = Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000;
  const staleItems = progressEntries.filter(
    (entry) =>
      entry.status === "in-progress" &&
      new Date(entry.updated_at).getTime() < staleCutoffMs
  );

  const pipeline = [
    {
      label: "Progress Entries",
      href: "/admin/progress",
      privateCount: progressEntries.filter((e) => e.visibility === "private").length,
      draftCount: progressEntries.filter((e) => e.visibility === "draft").length,
      publicCount: progressEntries.filter((e) => e.visibility === "public").length,
    },
    {
      label: "Projects",
      href: "/admin/projects",
      privateCount: projects.filter((p) => p.visibility === "private").length,
      draftCount: projects.filter((p) => p.visibility === "draft").length,
      publicCount: projects.filter((p) => (p.visibility ?? "public") === "public").length,
    },
    {
      label: "Blog Posts",
      href: "/admin/posts",
      privateCount: posts.filter((p) => p.archived).length,
      draftCount: posts.filter((p) => !p.published && !p.archived).length,
      publicCount: posts.filter((p) => p.published && !p.archived).length,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminHeading
        title="Command Center"
        subtitle="Active tracks, stale milestones, and publishing pipeline"
        action={
          <Link
            href="/admin/progress"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#76ABAE] to-[#5a9ca0] px-5 text-sm font-semibold text-[#061317] transition-opacity hover:opacity-90 sm:w-auto"
          >
            <Activity size={16} />
            Open Progress Log
          </Link>
        }
      />

      {/* Active Tracks */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Active Tracks
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TRACKS.map((track) => {
            const trackItems = progressEntries.filter((e) => e.category === track);
            const activeCount = trackItems.filter((e) => e.status === "in-progress").length;
            const shippedCount = trackItems.filter((e) => e.status === "shipped").length;
            const latest = trackItems[0];
            return (
              <Link key={track} href="/admin/progress" className="block">
                <AdminCard className="h-full transition-colors hover:border-[#76ABAE]/40">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76ABAE]">
                    {PROGRESS_CATEGORY_LABELS[track]}
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-white">
                    {activeCount} <span className="text-xs font-normal text-zinc-400">active</span>
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {shippedCount} shipped ·{" "}
                    {latest
                      ? `Updated ${new Date(latest.updated_at).toLocaleDateString()}`
                      : "No logs yet"}
                  </p>
                </AdminCard>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Pipeline + Stale Items */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AdminCard>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">
              Publishing Pipeline
            </h2>
            <span className="text-[11px] text-zinc-500">Private / Draft / Public</span>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {pipeline.map((row) => (
              <Link
                key={row.label}
                href={row.href}
                className="flex items-center justify-between py-3 transition-colors hover:text-[#76ABAE]"
              >
                <span className="text-sm font-medium text-zinc-200">{row.label}</span>
                <div className="flex items-center gap-2 text-xs">
                  <StatusPill tone="neutral">{row.privateCount} priv</StatusPill>
                  <StatusPill tone="warning">{row.draftCount} draft</StatusPill>
                  <StatusPill tone="success">{row.publicCount} pub</StatusPill>
                </div>
              </Link>
            ))}
          </div>
        </AdminCard>

        <AdminCard>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <AlertTriangle size={16} className="text-amber-400" />
              Stale In-Progress (&gt;{STALE_DAYS}d)
            </h2>
            <Link href="/admin/progress" className="text-xs text-[#76ABAE] hover:underline">
              Manage
            </Link>
          </div>
          {staleItems.length === 0 ? (
            <p className="text-sm text-zinc-500">
              All in-progress milestones have been updated within the last {STALE_DAYS} days.
            </p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {staleItems.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{item.title}</p>
                    <p className="text-xs text-zinc-500">
                      {PROGRESS_CATEGORY_LABELS[item.category]} · last updated{" "}
                      {new Date(item.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Link
                    href="/admin/progress"
                    className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
                  >
                    Update
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>

      {/* Blog Engagement */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Total Blog Views" value={totalViews} icon={<Eye size={20} />} />
        <StatTile label="Total Blog Likes" value={totalLikes} icon={<Heart size={20} />} />
        <StatTile
          label="Recent Comments"
          value={recentComments.length}
          icon={<MessageSquare size={20} />}
        />
      </div>

      <AdminCard>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">Recent Comments</h2>
          <Link href="/admin/comments" className="text-xs text-[#76ABAE] hover:underline">
            View all
          </Link>
        </div>

        {recentComments.length === 0 ? (
          <p className="text-sm text-gray-500">No comments yet.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {recentComments.map((comment) => (
              <li key={comment.id} className="flex gap-3 py-3">
                <Avatar label={comment.author_name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">
                      {comment.author_name}
                    </span>
                    <span className="shrink-0 text-xs text-gray-500">
                      {new Date(comment.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-400">{comment.content}</p>
                  {!comment.is_approved && (
                    <div className="mt-1.5">
                      <StatusPill tone="warning">Unapproved</StatusPill>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  );
}
