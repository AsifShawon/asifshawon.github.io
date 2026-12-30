import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { fetchPublicProjects, fetchPublicProjectSlugs } from "@/lib/projectQueries";
import { fetchPublicProgressForProject } from "@/lib/progressQueries";
import { OG_IMAGE, SITE_NAME, absoluteUrl } from "@/lib/site";
import { ExternalLink, Github } from "lucide-react";

import Container from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import CustomBreadcrumb from "@/app/comps/breadCrumb";
import ProgressEntryCard from "@/app/components/ProgressEntryCard";

import { toProjectCaseStudy, type ProjectCaseStudy } from "../transform";
import { findNextProject, findRelatedProjects } from "../relatedProjects";
import ProjectFactRow from "../ProjectFactRow";
import SectionBulletList from "../SectionBulletList";
import ProjectSidebar from "../ProjectSidebar";
import NextProjectPanel from "../NextProjectPanel";

/** Every public project, in display order — cookie-free anon read so ISR
 *  stays active and non-public projects / `private_notes` never leak. */
async function loadAllProjects(): Promise<ProjectCaseStudy[]> {
  const rows = await fetchPublicProjects();
  return rows.map((row, index) => toProjectCaseStudy(row, index));
}

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const rows = await fetchPublicProjectSlugs();
    return rows.map((row) => ({ slug: row.slug }));
  } catch {
    // Falls back to on-demand rendering for every slug — never fail the build.
    return [];
  }
}

// Case studies change rarely; regenerate at most once an hour so an edit in
// the admin dashboard shows up without a redeploy.
export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const projects = await loadAllProjects();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return { title: "Project not found" };

  const description = project.shortDescription.replace(/\*\*/g, "");
  const url = `/projects/${project.slug}`;
  const images = project.image ? [{ url: project.image, alt: project.projectTitle }] : [OG_IMAGE];

  return {
    title: project.projectTitle,
    description,
    alternates: { canonical: url },
    authors: [{ name: SITE_NAME }],
    openGraph: {
      type: "article",
      title: project.projectTitle,
      description,
      url,
      siteName: SITE_NAME,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: project.projectTitle,
      description,
      images: [project.image || OG_IMAGE.url],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await loadAllProjects();
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const related = findRelatedProjects(project, projects, 4);
  const nextProject = findNextProject(project, projects);
  const linkedProgress = await fetchPublicProgressForProject(project.id, 6);

  const canonicalUrl = absoluteUrl(`/projects/${project.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.projectTitle,
    description: project.shortDescription.replace(/\*\*/g, ""),
    image: project.image || undefined,
    url: canonicalUrl,
    author: { "@type": "Person", name: SITE_NAME },
    keywords: project.techStack.length > 0 ? project.techStack.join(", ") : undefined,
  };

  return (
    <div className="pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Container className="pt-8 sm:pt-10">
        <div className="font-mono opacity-70">
          <CustomBreadcrumb
            pageNames={[
              { name: "Home", href: "/" },
              { name: "Projects", href: "/projects" },
              { name: project.projectTitle, href: `/projects/${project.slug}` },
            ]}
          />
        </div>

        {/* --------------------------------------------------------- hero */}
        <header className="case-study-hero">
          <p className="case-study-hero__meta">
            <span>{String(project.number).padStart(2, "0")}</span>
            <span aria-hidden="true"> · </span>
            <span style={{ color: project.isAiRelated ? "var(--ml-indigo)" : undefined }}>
              {project.category}
            </span>
            {project.year && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{project.year}</span>
              </>
            )}
          </p>

          <h1 className="case-study-hero__title">{project.projectTitle}</h1>

          {project.shortDescription && (
            <p className="case-study-hero__intro measure">
              {project.shortDescription.replace(/\*\*/g, "")}
            </p>
          )}

          <ProjectFactRow project={project} />

          {project.metrics.length > 0 && (
            <div className="case-study-kpis" aria-label="Operational and business outcomes">
              {project.metrics.map((metric, idx) => (
                <div key={`${metric.label}-${idx}`} className="case-study-kpi">
                  <p className="case-study-kpi__value">{metric.value}</p>
                  <p className="case-study-kpi__label">{metric.label}</p>
                </div>
              ))}
            </div>
          )}

          {(project.links.live || project.links.github) && (
            <div className="mt-8 flex flex-wrap gap-3">
              {project.links.live && (
                <Button asChild variant="brand" size="cta">
                  <a href={project.links.live} target="_blank" rel="noopener noreferrer">
                    Live Demo
                    <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
                  </a>
                </Button>
              )}
              {project.links.github && (
                <Button asChild variant="surface" size="cta">
                  <a href={project.links.github} target="_blank" rel="noopener noreferrer">
                    <Github size={16} strokeWidth={1.9} aria-hidden="true" />
                    View Code
                  </a>
                </Button>
              )}
            </div>
          )}
        </header>
      </Container>

      {/* --------------------------------------------------- hero screenshot */}
      {project.image && (
        <Container width="wide" className="mt-10 lg:mt-14">
          <div className="case-study-hero__image">
            <Image
              src={project.image}
              alt={`${project.projectTitle} interface screenshot`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1400px"
              className="object-cover"
            />
          </div>
        </Container>
      )}

      {/* --------------------------------------------------- article + sidebar */}
      <Container className="mt-14 lg:mt-16">
        <div className="case-study-grid">
          <article className="case-study-article">
            {project.problem && (
              <section className="case-study-section">
                <h2>Context &amp; problem</h2>
                <p className="whitespace-pre-line">{project.problem}</p>
              </section>
            )}

            {project.solution && (
              <section className="case-study-section">
                <h2>System &amp; tech built</h2>
                <p className="whitespace-pre-line">{project.solution}</p>
              </section>
            )}

            {project.overview && (
              <section className="case-study-section">
                <h2>Overview</h2>
                <p>{project.overview}</p>
              </section>
            )}

            {project.contribution && (
              <section className="case-study-section">
                <h2>My role and contribution</h2>
                <p>{project.contribution}</p>
              </section>
            )}

            {project.features && project.features.length > 0 && (
              <section className="case-study-section">
                <h2>Key features</h2>
                <SectionBulletList
                  items={project.features}
                  accent={project.isAiRelated ? "indigo" : "green"}
                />
              </section>
            )}

            {project.technicalDecisions && project.technicalDecisions.length > 0 && (
              <section className="case-study-section">
                <h2>Technical decisions</h2>
                <SectionBulletList items={project.technicalDecisions} />
              </section>
            )}

            {project.gallery.length > 0 && (
              <section className="case-study-section">
                <h2>Gallery</h2>
                <div className="case-study-gallery">
                  {project.gallery.map((shot, i) => (
                    <figure key={shot.src}>
                      <div className="case-study-gallery__frame">
                        <Image
                          src={shot.src}
                          alt={`${project.projectTitle} additional screenshot ${i + 1}`}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 100vw, 50vw"
                          className="object-cover"
                        />
                      </div>
                      {shot.caption && <figcaption>{shot.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {project.outcome && project.outcome.length > 0 && (
              <section className="case-study-section">
                <h2>Operational &amp; business outcome</h2>
                <SectionBulletList
                  items={project.outcome}
                  accent={project.isAiRelated ? "indigo" : "green"}
                />
              </section>
            )}

            {project.lessonsLearned && (
              <section className="case-study-section">
                <h2>Lessons learned</h2>
                <p>{project.lessonsLearned}</p>
              </section>
            )}

            {linkedProgress.length > 0 && (
              <section className="case-study-section">
                <h2>Build &amp; operations log</h2>
                <div className="mt-4 flex flex-col gap-3">
                  {linkedProgress.map((entry) => (
                    <ProgressEntryCard key={entry.id} entry={entry} compact />
                  ))}
                </div>
              </section>
            )}
          </article>

          <ProjectSidebar projects={related} />
        </div>
      </Container>

      {/* --------------------------------------------------------- next project */}
      {nextProject && (
        <Container className="mt-20 lg:mt-24">
          <NextProjectPanel project={nextProject} />
        </Container>
      )}
    </div>
  );
}
