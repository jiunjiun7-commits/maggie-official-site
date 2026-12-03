import Link from "next/link";
import ProjectCard from "@/app/_components/ProjectCard";
import { PROFILE } from "@/lib/profile";
import { PROJECT_DISCLAIMER, parseInline, type Project } from "@/lib/projects";

function Inline({ source }: { source: string }) {
  return (
    <>
      {parseInline(source).map((part, i) => {
        if (part.kind === "bold") return <strong key={i}>{part.value}</strong>;
        if (part.kind === "link") {
          const external = /^https?:/i.test(part.href);
          return (
            <a href={part.href} key={i} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {part.value}
            </a>
          );
        }
        return <span key={i}>{part.value}</span>;
      })}
    </>
  );
}

/** 完整專案文章：前台 /projects/[slug] 與後台預覽共用同一份畫面。 */
export default function ProjectArticle({ project, related = [] }: { project: Project; related?: Project[] }) {
  const meta = [project.location, project.period].filter(Boolean);
  return (
    <article className="pj-article">
      <header className="pj-hero">
        <div className="wrap">
          <nav className="pj-crumb" aria-label="頁面路徑">
            <Link href="/">首頁</Link>
            <span aria-hidden="true">/</span>
            <Link href="/projects">專業服務實錄</Link>
          </nav>
          <div className="pj-hero__grid">
            <div className="pj-hero__text">
              <div className="pj-chips">
                {project.category ? <span className="pj-chip pj-chip--gold">{project.category}</span> : null}
                {project.caseStatus ? <span className="pj-chip">{project.caseStatus}</span> : null}
              </div>
              <h1>{project.title}</h1>
              {meta.length ? <p className="pj-hero__meta">{meta.join("　｜　")}</p> : null}
              {project.summary ? <p className="pj-hero__lede">{project.summary}</p> : null}
            </div>
            {project.coverUrl ? (
              <figure className="pj-hero__cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={project.title} src={project.coverUrl} />
              </figure>
            ) : null}
          </div>
          {project.stats.length ? (
            <dl className="pj-stats">
              {project.stats.map((stat) => (
                <div key={`${stat.label}-${stat.value}`}>
                  <dd>{stat.value}</dd>
                  <dt>{stat.label}</dt>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </header>

      <div className="wrap pj-layout">
        <div className="pj-body">
          {project.body.map((block, i) => {
            if (block.type === "h2") return block.text ? <h2 key={i}>{block.text}</h2> : null;
            if (block.type === "img") {
              return (
                <figure key={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt={block.caption || project.title} loading="lazy" src={block.url} />
                  {block.caption ? <figcaption>{block.caption}</figcaption> : null}
                </figure>
              );
            }
            if (!block.text.trim()) return null;
            return (
              <p key={i}>
                {block.text.split("\n").map((line, j, lines) => (
                  <span key={j}>
                    <Inline source={line} />
                    {j < lines.length - 1 ? <br /> : null}
                  </span>
                ))}
              </p>
            );
          })}

          {project.media.length ? (
            <section className="pj-media" aria-labelledby="pj-media-title">
              <h2 id="pj-media-title">相關媒體報導</h2>
              <ul>
                {project.media.map((item) => (
                  <li key={item.url}>
                    <a href={item.url} rel="noopener noreferrer" target="_blank">
                      {item.outlet ? <span className="pj-media__outlet">{item.outlet}</span> : null}
                      <span className="pj-media__title">{item.title}</span>
                      <span aria-hidden="true" className="pj-media__arrow">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <p className="pj-disclaimer pj-disclaimer--article">{PROJECT_DISCLAIMER}</p>
        </div>

        <aside className="pj-aside">
          <div className="pj-cta">
            <p className="eyebrow eyebrow--light">Consultation</p>
            <h2>想聊聊你的房子？</h2>
            <p>買房、賣房或資產規劃，先把狀況說給我聽，見面時就不用從頭問起。</p>
            <Link className="btn btn--line btn--block" data-track="book_project" href="/card/booking">預約一對一諮詢</Link>
            <a className="btn btn--ghost-light btn--block" data-track="line_click" href={PROFILE.social.line} rel="noreferrer" target="_blank">
              先用 LINE 問問看
            </a>
          </div>
        </aside>
      </div>

      {related.length ? (
        <section className="pj-related">
          <div className="wrap">
            <div className="pj-related__head">
              <h2>其他服務實錄</h2>
              <Link href="/projects">查看全部 →</Link>
            </div>
            <div className="pj-grid">
              {related.map((item) => <ProjectCard key={item.id} project={item} />)}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  );
}
