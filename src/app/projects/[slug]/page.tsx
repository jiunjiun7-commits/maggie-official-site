import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectArticle from "@/app/_components/ProjectArticle";
import { SiteFooter, SiteHeader } from "@/app/_components/SiteChrome";
import { listPublishedProjects } from "@/lib/project-store";
import { sortForList } from "@/lib/projects";
import "../../site.css";
import "../../projects.css";
import "../../desktop.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const all = sortForList(await listPublishedProjects());
  const project = all.find((p) => p.slug === slug) || null;
  return { project, related: project ? all.filter((p) => p.id !== project.id).slice(0, 3) : [] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { project } = await load(slug);
  if (!project) return { title: "找不到文章", robots: { index: false } };

  const title = project.seoTitle || project.title;
  const description = project.seoDescription || project.summary;
  const image = /^https:\/\//.test(project.coverUrl) ? [{ url: project.coverUrl, alt: project.title }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { type: "article", title, description, url: `/projects/${project.slug}`, images: image },
    twitter: { card: "summary_large_image", title, description }
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const { project, related } = await load(slug);
  if (!project) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: project.title,
    description: project.seoDescription || project.summary,
    datePublished: project.publishedAt,
    dateModified: project.updatedAt,
    author: { "@type": "Person", name: "林俞君 Maggie" },
    ...(/^https:\/\//.test(project.coverUrl) ? { image: project.coverUrl } : {})
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader current="projects" />
      <main id="main">
        <ProjectArticle project={project} related={related} />
      </main>
      <SiteFooter />
    </>
  );
}
