import type { Metadata } from "next";

import { fetchPublicProjects } from "@/lib/projectQueries";
import { pageMetadata } from "@/lib/site";
import ProjectsView from "./ProjectsView";
import { toProjectCaseStudy } from "./transform";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Projects",
  description:
    "Selected work by Asif Bhuiyan Shawon — ecommerce builds, full-stack web applications and AI-powered features, with the stack behind each one.",
  path: "/projects",
});

export default async function ProjectsPage() {
  const rows = await fetchPublicProjects();
  const projects = rows.map((row, index) => toProjectCaseStudy(row, index));

  return <ProjectsView projects={projects} />;
}
