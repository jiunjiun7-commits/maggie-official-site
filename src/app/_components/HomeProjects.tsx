import Link from "next/link";
import ProjectCard from "@/app/_components/ProjectCard";
import { PROJECT_DISCLAIMER, type Project } from "@/lib/projects";

/**
 * 首頁「專業服務實錄」精選。沒有精選文章時整塊不出現。
 * 手機與平板暫不顯示（CSS 控制），維持既有版面。
 */
export default function HomeProjects({ projects }: { projects: Project[] }) {
  if (!projects.length) return null;
  return (
    <section className="section pj-home" id="projects">
      <div className="wrap">
        <div className="pj-home__head">
          <div>
            <p className="eyebrow">Projects</p>
            <h2 className="section__title">專業服務實錄</h2>
            <p className="pj-home__sub">每一個專案，我都親自參與。從市場調查、銷售規劃到交屋後的服務，這裡記錄我做過的事。</p>
          </div>
          <Link className="btn btn--ghost pj-home__all" href="/projects">查看全部專案 <span aria-hidden="true">→</span></Link>
        </div>
        <div className="pj-grid">
          {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
        </div>
        <p className="pj-disclaimer">{PROJECT_DISCLAIMER}</p>
      </div>
    </section>
  );
}
