import Link from "next/link";
import ProjectCard from "@/app/_components/ProjectCard";
import { PROJECT_COPY, PROJECT_DISCLAIMER, type Project } from "@/lib/projects";

/**
 * 首頁「專業服務實錄」精選。沒有精選文章時整塊不出現。
 * 手機與平板暫不顯示（CSS 控制），維持既有版面。
 */
export default function HomeProjects({ projects, preview = false }: { projects: Project[]; preview?: boolean }) {
  if (!projects.length) return null;
  return (
    <section className="section pj-home" id="projects">
      <div className="wrap">
        <div className="pj-home__head">
          <div>
            <p className="eyebrow">{PROJECT_COPY.eyebrow}</p>
            <h2 className="section__title">{PROJECT_COPY.title}</h2>
            <p className="pj-tagline">{PROJECT_COPY.tagline}</p>
            <p className="pj-home__sub">{PROJECT_COPY.intro}</p>
          </div>
          <Link className="btn btn--ghost pj-home__all" href="/projects">查看全部專案 <span aria-hidden="true">→</span></Link>
        </div>
        {projects.length === 1 ? (
          // 只有一篇精選：單篇大卡橫跨整排，不留空白卡位
          <div className="pj-feature pj-feature--single">
            <ProjectCard eager preview={preview} project={projects[0]} variant="lead" />
          </div>
        ) : projects[0].spotlight ? (
          // 一大兩小：主打專案放大卡，其餘放右側小卡
          <div className="pj-feature">
            <ProjectCard preview={preview} project={projects[0]} variant="lead" />
            <div className="pj-feature__side">
              {projects.slice(1).map((project) => <ProjectCard key={project.id} preview={preview} project={project} variant="compact" />)}
            </div>
          </div>
        ) : (
          <div className="pj-grid" data-count={projects.length}>
            {projects.map((project) => <ProjectCard key={project.id} preview={preview} project={project} />)}
          </div>
        )}
        <div className="pj-foot">
          <p className="pj-closing">{PROJECT_COPY.closing}</p>
          <p className="pj-disclaimer">{PROJECT_DISCLAIMER}</p>
        </div>
      </div>
    </section>
  );
}
