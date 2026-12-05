import type { Metadata } from "next";
import ProjectCard from "@/app/_components/ProjectCard";
import { SiteFooter, SiteHeader } from "@/app/_components/SiteChrome";
import { listPublishedProjects } from "@/lib/project-store";
import { PROJECT_COPY, PROJECT_DISCLAIMER, sortForList } from "@/lib/projects";
import "../site.css";
import "../projects.css";
import "../desktop.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "不動產專業札記",
  description: `${PROJECT_COPY.tagline}${PROJECT_COPY.intro}`,
  alternates: { canonical: "/projects" },
  openGraph: { title: "不動產專業札記｜林俞君 Maggie", url: "/projects", type: "website" }
};

export default async function ProjectsPage() {
  const projects = sortForList(await listPublishedProjects());
  return (
    <>
      <SiteHeader current="projects" />
      <main id="main">
        <section className="pj-listhero">
          <div className="wrap">
            <p className="eyebrow eyebrow--light">{PROJECT_COPY.eyebrow}</p>
            <h1>{PROJECT_COPY.title}</h1>
            <p className="pj-tagline pj-tagline--light">{PROJECT_COPY.tagline}</p>
            <p className="pj-listhero__sub">{PROJECT_COPY.intro}</p>
            <p className="pj-disclaimer pj-disclaimer--light">{PROJECT_DISCLAIMER}</p>
          </div>
        </section>
        <section className="section pj-list">
          <div className="wrap">
            {projects.length ? (
              <div className="pj-grid">
                {projects.map((project, i) => <ProjectCard eager={i < 3} key={project.id} project={project} />)}
              </div>
            ) : (
              <p className="pj-empty">文章整理中，敬請期待。</p>
            )}
            <p className="pj-closing pj-closing--center">{PROJECT_COPY.closing}</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
