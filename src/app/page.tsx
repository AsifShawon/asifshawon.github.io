import type { Metadata } from "next";

import EnhancedHome from "./components/EnhancedHome";
import CursorFollower from "./components/CursorFollower";
import { createAnonClient } from "@/lib/supabase/anon";
import { fetchPublicProgress } from "@/lib/progressQueries";
import { fetchPublicProjects } from "@/lib/projectQueries";
import type { Profile } from "@/lib/supabase/types";
import {
  absoluteUrl,
  JOB_TITLE,
  PROFILE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_PROFILES,
} from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** ProfilePage + Person: this site *is* the portfolio of one person. */
const personLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": absoluteUrl("/#profilepage"),
  url: absoluteUrl("/"),
  name: `${SITE_NAME} — Portfolio`,
  mainEntity: {
    "@type": "Person",
    "@id": absoluteUrl("/#person"),
    name: SITE_NAME,
    url: absoluteUrl("/"),
    jobTitle: JOB_TITLE,
    description: PROFILE_DESCRIPTION,
    email: "mailto:asifbhuiyanshawon@gmail.com",
    sameAs: [...SOCIAL_PROFILES],
  },
};

export default async function Page() {
  const supabase = createAnonClient();

  const [profileResult, recentProgress, projects] = await Promise.all([
    supabase
      ? supabase
          .from("profiles")
          .select("full_name")
          .limit(1)
          .maybeSingle<Pick<Profile, "full_name">>()
      : Promise.resolve({ data: null }),
    fetchPublicProgress({ limit: 2 }),
    fetchPublicProjects(),
  ]);

  const projectLinks: Record<string, { title: string; slug: string }> = {};
  for (const project of projects) {
    projectLinks[project.id] = { title: project.title, slug: project.slug };
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
      />
      <CursorFollower />
      <main
        id="main-content"
        className="relative flex min-h-screen min-h-[100dvh] flex-col justify-center py-10 sm:py-12 lg:py-14"
      >
        <EnhancedHome
          fullName={profileResult.data?.full_name}
          recentProgress={recentProgress}
          projectLinks={projectLinks}
        />
      </main>
    </>
  );
}
