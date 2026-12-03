import Link from "next/link";
import type { Project } from "@/lib/projects";

/** 專案卡片：首頁精選與 /projects 列表共用。 */
export default function ProjectCard({ project, eager = false }: { project: Project; eager?: boolean }) {
  const meta = [project.caseStatus, project.location].filter(Boolean);
  return (
    <Link className="pj-card" href={`/projects/${project.slug}`}>
      <div className="pj-card__media">
        {project.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" loading={eager ? "eager" : "lazy"} src={project.coverUrl} />
        ) : null}
        {project.category ? <span className="pj-card__cat">{project.category}</span> : null}
      </div>
      <div className="pj-card__body">
        {meta.length ? <p className="pj-card__meta">{meta.join("｜")}</p> : null}
        <h3 className="pj-card__title">{project.title}</h3>
        {project.stats.length ? (
          <dl className="pj-card__stats">
            {project.stats.slice(0, 3).map((stat) => (
              <div key={`${stat.label}-${stat.value}`}>
                <dd>{stat.value}</dd>
                <dt>{stat.label}</dt>
              </div>
            ))}
          </dl>
        ) : null}
        <p className="pj-card__sum">{project.summary}</p>
        <span className="pj-card__more">閱讀完整專案 <span aria-hidden="true">→</span></span>
      </div>
    </Link>
  );
}
