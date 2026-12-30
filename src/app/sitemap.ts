import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";
import { createAnonClient } from "@/lib/supabase/anon";
import { fetchPublicProjectSlugs } from "@/lib/projectQueries";

/** Rebuilt hourly so newly published posts appear without a redeploy. */
export const revalidate = 3600;

interface SitemapPost {
  slug: string;
  updated_at?: string | null;
  published_at: string | null;
}

/**
 * Published, non-archived posts only, via the cookie-free anon client so this
 * route stays static/ISR-eligible and never sees drafts.
 */
async function fetchPostEntries(): Promise<SitemapPost[]> {
  const supabase = createAnonClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("slug, updated_at, published_at")
      .eq("published", true)
      .eq("archived", false)
      .order("published_at", { ascending: false })
      .returns<SitemapPost[]>();

    if (!error && data) return data;

    // Fallback before migration 0004 adds `updated_at` to `blog_posts`.
    const legacy = await supabase
      .from("blog_posts")
      .select("slug, published_at")
      .eq("published", true)
      .eq("archived", false)
      .order("published_at", { ascending: false })
      .returns<SitemapPost[]>();

    return legacy.data ?? [];
  } catch {
    // A sitemap is not worth failing a build over.
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // Public routes only — /admin, /api and auth pages are excluded here and
  // disallowed in robots.ts.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "monthly", priority: 1 },
    {
      url: absoluteUrl("/projects"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/progress"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/aboutme"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "yearly", priority: 0.8 },
    {
      url: absoluteUrl("/tools"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/tools/calculate-cgpa"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    { url: absoluteUrl("/blog"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    {
      url: absoluteUrl("/blog/archive"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
  ];

  const [posts, projects] = await Promise.all([
    fetchPostEntries(),
    fetchPublicProjectSlugs(),
  ]);

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: new Date(post.updated_at ?? post.published_at ?? now),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: absoluteUrl(`/projects/${project.slug}`),
    lastModified: project.updated_at ? new Date(project.updated_at) : now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...postRoutes, ...projectRoutes];
}
