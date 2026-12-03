import Link from "next/link";
import type { Project } from "@/lib/projects";

type Variant = "default" | "lead" | "compact";

/**
 * 專案卡片：首頁精選與 /projects 列表共用。
 * lead＝首頁主打大卡（封面滿版、文字疊在圖上），compact＝主打旁邊的橫式小卡。
 */
export default function ProjectCard({ project, eager = false, variant = "default" }: { project: Project; eager?: boolean; variant?: Variant }) {
  const meta = [project.caseStatus, project.location].filter(Boolean);
  const statCount = variant === "lead" ? 4 : variant === "compact" ? 2 : 3;
  return (
    <Link className={variant === "default" ? "pj-card" : `pj-card pj-card--${variant}`} href={`/projects/${project.slug}`}>
      <div className="pj-card__media">
        {project.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" loading={eager ? "eager" : "lazy"} src={project.coverUrl} />
        ) : null}
        {project.category ? <span className="pj-card__cat">{project.category}</span> : null}
        {variant === "lead" ? <span className="pj-card__lead">主打專案</span> : null}
      </div>
      <div className="pj-card__body">
        {meta.length ? <p className="pj-card__meta">{meta.join("｜")}</p> : null}
        <h3 className="pj-card__title">{project.title}</h3>
        {project.stats.length ? (
          <dl className="pj-card__stats">
            {project.stats.slice(0, statCount).map((stat) => (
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
