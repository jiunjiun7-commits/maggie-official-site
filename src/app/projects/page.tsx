import type { Metadata } from "next";
import ProjectCard from "@/app/_components/ProjectCard";
import { SiteFooter, SiteHeader } from "@/app/_components/SiteChrome";
import { listPublishedProjects } from "@/lib/project-store";
import { PROJECT_DISCLAIMER, sortForList } from "@/lib/projects";
import "../site.css";
import "../projects.css";
import "../desktop.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "專業服務實錄",
  description: "林俞君 Maggie 實際參與的高雄不動產專案與服務經歷：市場調查、銷售規劃、帶看與交屋後服務的完整紀錄。",
  alternates: { canonical: "/projects" },
  openGraph: { title: "專業服務實錄｜林俞君 Maggie", url: "/projects", type: "website" }
};

export default async function ProjectsPage() {
  const projects = sortForList(await listPublishedProjects());
  return (
    <>
      <SiteHeader current="projects" />
      <main id="main">
        <section className="pj-listhero">
          <div className="wrap">
            <p className="eyebrow eyebrow--light">Projects</p>
            <h1>專業服務實錄</h1>
            <p className="pj-listhero__sub">
              這裡記錄我實際參與過的不動產專案與服務經歷。有些成交了，有些還在進行，
              每一篇都寫下當時遇到的問題，以及我怎麼處理。
            </p>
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
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
