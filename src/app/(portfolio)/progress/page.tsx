import type { Metadata } from "next";

import Container from "@/components/ui/container";
import CustomBreadcrumb from "@/app/comps/breadCrumb";
import { fetchPublicProgress } from "@/lib/progressQueries";
import { fetchPublicProjects } from "@/lib/projectQueries";
import { pageMetadata } from "@/lib/site";
import ProgressFeedClient from "./ProgressFeedClient";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Progress",
  description:
    "Live proof-of-work changelog covering E-commerce & Garments Operations, Full-Stack Engineering, Applied AI, and ongoing learning.",
  path: "/progress",
});

export default async function ProgressPage() {
  const [entries, projects] = await Promise.all([
    fetchPublicProgress(),
    fetchPublicProjects(),
  ]);

  const projectLinks: Record<string, { title: string; slug: string }> = {};
  for (const project of projects) {
    projectLinks[project.id] = { title: project.title, slug: project.slug };
  }

  return (
    <Container className="pb-24 pt-8 sm:pt-10">
      <div className="font-mono opacity-70">
        <CustomBreadcrumb
          pageNames={[
            { name: "Home", href: "/" },
            { name: "Progress", href: "/progress" },
          ]}
        />
      </div>

      <header className="mt-12 max-w-2xl lg:mt-16">
        <p className="type-label text-[var(--site-primary)]">Proof of Work</p>
        <h1 className="type-h1 mt-4 text-[var(--site-text-strong)]">
          What I&apos;m operating, building, and shipping
        </h1>
        <p className="type-body-lg measure mt-5 text-[var(--site-text-muted)]">
          A running log of public milestones across e-commerce &amp; garments operations,
          full-stack systems, and practical AI builds.
        </p>
      </header>

      <ProgressFeedClient entries={entries} projectLinks={projectLinks} />
    </Container>
  );
}
