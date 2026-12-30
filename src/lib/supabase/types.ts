import type { JSONContent } from "@tiptap/core";

export type Visibility = "private" | "draft" | "public";

export type ProgressCategory = "ecommerce-ops" | "full-stack" | "ai" | "learning";

export type ProgressStatus = "planned" | "in-progress" | "shipped" | "paused";

export type ProjectCategory = "ecommerce-ops" | "full-stack" | "ai";

export interface MetricItem {
  label: string;
  value: string;
}

export interface ProgressLink {
  label: string;
  url: string;
  kind?: "demo" | "repo" | "doc" | "post" | "other";
}

export interface ProgressEntry {
  id: string;
  title: string;
  category: ProgressCategory;
  status: ProgressStatus;
  visibility: Visibility;
  summary: string;
  private_notes: string | null;
  public_metrics: MetricItem[];
  links: ProgressLink[];
  project_id: string | null;
  featured: boolean;
  happened_at: string;
  created_at: string;
  updated_at: string;
}

/** Public-safe projection of a progress entry — `private_notes` and `visibility`
 *  never exist on this type. */
export type PublicProgressEntry = Omit<
  ProgressEntry,
  "private_notes" | "visibility" | "created_at"
>;

export interface ProjectCaseStudyData {
  problem?: string;
  solution?: string;
  outcome?: string;
  metrics?: MetricItem[];
  /** Optional fallback fields preserved for backfilled legacy content. */
  overview?: string;
  features?: string[];
  technical_decisions?: string[];
  lessons_learned?: string;
}

export interface AchievementEntry {
  title: string;
  description: string;
  icon: string;
}

export interface TimelineEntry {
  title: string;
  subtitle: string;
  period: string;
  description: string | string[];
}

export interface ProfileBio {
  intro?: string;
  achievements?: AchievementEntry[];
  timeline?: TimelineEntry[];
}

export interface ProfileSocials {
  email?: string;
  phone?: string;
  location?: string;
  website?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
  discord?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  tagline: string | null;
  bio: ProfileBio | null;
  avatar_url: string | null;
  resume_url: string | null;
  socials: ProfileSocials | null;
  updated_at: string | null;
}

export interface Service {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
}

export interface ProjectRow {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  cover_image_url: string | null;
  gallery_images: string[] | null;
  background_color: string | null;
  live_link: string | null;
  github_link: string | null;
  tech_stack: string[] | null;
  sort_order: number;
  visibility?: Visibility;
  category?: ProjectCategory;
  year?: number | null;
  role?: string | null;
  duration?: string | null;
  featured?: boolean;
  case_study?: ProjectCaseStudyData | null;
  private_notes?: string | null;
  updated_at?: string | null;
}

/** Public-safe projection of a project row — `private_notes` and `visibility`
 *  never exist on this type. */
export type PublicProjectRow = Omit<ProjectRow, "private_notes" | "visibility">;

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  content: JSONContent;
  published: boolean;
  archived: boolean;
  views: number;
  tags: string[] | null;
  published_at: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface Comment {
  id: string;
  post_id: string;
  author_name: string;
  content: string;
  is_approved: boolean;
  created_at: string;
}

export interface Like {
  id: string;
  post_id: string;
  voter_hash: string;
  created_at: string;
}
