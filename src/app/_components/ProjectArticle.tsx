import Link from "next/link";
import ProjectCard from "@/app/_components/ProjectCard";
import { PROFILE } from "@/lib/profile";
import {
  PROJECT_DISCLAIMER,
  parseInline,
  publicBody,
  splitChapter,
  type Project,
  type ProjectBlock
} from "@/lib/projects";

type Img = Extract<ProjectBlock, { type: "img" }>;
type Timeline = Extract<ProjectBlock, { type: "timeline" }>;
type Section = { kind: "chapter"; heading: string; blocks: ProjectBlock[] } | { kind: "band"; block: Timeline };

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

function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, j, lines) => (
        <span key={j}>
          <Inline source={line} />
          {j < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </>
  );
}

/** 依「章節標題」把內容切成一段一段，黑底時間軸自成一條橫跨版面的區塊。 */
function toSections(blocks: ProjectBlock[]): Section[] {
  const sections: Section[] = [];
  let current: Extract<Section, { kind: "chapter" }> | null = null;
  for (const block of blocks) {
    if (block.type === "h2") {
      current = { kind: "chapter", heading: block.text, blocks: [] };
      sections.push(current);
    } else if (block.type === "timeline" && block.style === "timeline") {
      sections.push({ kind: "band", block });
      current = null;
    } else {
      if (!current) {
        current = { kind: "chapter", heading: "", blocks: [] };
        sections.push(current);
      }
      current.blocks.push(block);
    }
  }
  return sections;
}

/** 連續的「半寬」圖片並排成一組。 */
function groupImages(blocks: ProjectBlock[]): (ProjectBlock | { type: "gallery"; images: Img[] })[] {
  const out: (ProjectBlock | { type: "gallery"; images: Img[] })[] = [];
  for (const block of blocks) {
    const last = out[out.length - 1];
    if (block.type === "img" && block.layout === "half") {
      if (last && last.type === "gallery") last.images.push(block);
      else out.push({ type: "gallery", images: [block] });
    } else out.push(block);
  }
  return out;
}

function Figure({ img, alt, preview }: { img: Img; alt: string; preview: boolean }) {
  return (
    <figure className="pj-fig" data-hidden={img.hidden ? "yes" : undefined} data-layout={img.layout}>
      {img.url ? (
        <div className="pj-fig__frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={img.caption || alt} loading="lazy" src={img.url} />
          {preview && img.hidden ? <span className="pj-unlicensed pj-unlicensed--hidden">正式頁面隱藏</span> : preview && !img.licensed ? <span className="pj-unlicensed">未確認授權・僅供排版參考</span> : null}
        </div>
      ) : (
        <div className="pj-ph">
          <span className="pj-ph__tag">{img.hidden ? "圖片預留框・正式頁面隱藏" : "圖片預留框"}</span>
          <span className="pj-ph__label">{img.caption || "待上傳圖片"}</span>
          <span className="pj-ph__hint">{img.hidden ? "此區塊已設為正式頁面隱藏，不影響發布" : "於後台上傳並確認授權後才會公開"}</span>
        </div>
      )}
      {img.caption && img.url ? <figcaption>{img.caption}</figcaption> : null}
    </figure>
  );
}

function Block({ block, alt, preview }: { block: ProjectBlock | { type: "gallery"; images: Img[] }; alt: string; preview: boolean }) {
  switch (block.type) {
    case "gallery":
      return (
        <div className="pj-gallery" data-count={block.images.length}>
          {block.images.map((img, i) => <Figure alt={alt} img={img} key={i} preview={preview} />)}
        </div>
      );
    case "img":
      return <Figure alt={alt} img={block} preview={preview} />;
    case "p":
      return block.text.trim() ? <p><Lines text={block.text} /></p> : null;
    case "list":
      if (!block.items.length) return null;
      if (block.style === "bullet") {
        return (
          <ul className="pj-bullets">
            {block.items.map((item, i) => <li key={i}><Inline source={item} /></li>)}
          </ul>
        );
      }
      return (
        <div className="pj-scope">
          <div className="pj-scope__head">
            <span className="pj-scope__en">RESEARCH SCOPE</span>
            {block.title ? <p className="pj-scope__title">{block.title}</p> : null}
            <span className="pj-scope__count">{block.items.length} 大面向</span>
          </div>
          <ol>
            {block.items.map((item, i) => (
              <li key={i}>
                <span className="pj-scope__no">{String(i + 1).padStart(2, "0")}</span>
                <span className="pj-scope__text">{item}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "timeline":
      return (
        <div className="pj-steps">
          {block.title ? <p className="pj-steps__title">{block.title}</p> : null}
          <ol>
            {block.items.map((step, i) => (
              <li key={i}>
                <span className="pj-steps__label">{step.label || String(i + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                {step.text ? <p>{step.text}</p> : null}
              </li>
            ))}
          </ol>
        </div>
      );
    case "quote":
      return block.text.trim() ? (
        <blockquote className="pj-quote">
          <p><Lines text={block.text} /></p>
          {block.author ? <footer>—— {block.author}</footer> : null}
        </blockquote>
      ) : null;
    case "h2":
      return null;
  }
}

/**
 * 完整專案文章：前台 /projects/[slug] 與後台預覽共用同一份畫面。
 * preview＝後台預覽：會顯示圖片預留框與尚未確認授權的圖片（加註標示）；正式頁面一律不顯示。
 */
export default function ProjectArticle({ project, related = [], preview = false }: { project: Project; related?: Project[]; preview?: boolean }) {
  const body = preview ? project.body : publicBody(project);
  const sections = toSections(body);
  const showCover = Boolean(project.coverUrl) && (preview || project.coverLicensed);
  const meta = [project.projectName, project.location, project.period].filter(Boolean);
  let chapterIndex = 0;

  return (
    <article className="pj-article">
      <header className="pj-hero" data-cover={showCover || preview ? "yes" : "no"}>
        <div aria-hidden="true" className="pj-hero__bg">
          {showCover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" src={project.coverUrl} />
          ) : preview ? (
            <span className="pj-hero__ph">封面照片預留（建議大型橫式照片）</span>
          ) : null}
        </div>
        {showCover && project.coverCaption ? <p className="pj-hero__capt">{project.coverCaption}</p> : null}
        {preview && showCover && !project.coverLicensed ? <span className="pj-unlicensed pj-unlicensed--hero">封面未確認授權・僅供排版參考</span> : null}
        <div className="wrap pj-hero__inner">
          <nav aria-label="頁面路徑" className="pj-crumb">
            <Link href="/">首頁</Link>
            <span aria-hidden="true">/</span>
            <Link href="/projects">專業服務實錄</Link>
          </nav>
          {project.code || project.categoryEn ? (
            <p className="pj-hero__code">
              {project.code ? <span>{project.code}</span> : null}
              {project.categoryEn ? <span>{project.categoryEn}</span> : null}
            </p>
          ) : null}
          <h1>{project.title}</h1>
          {project.subtitle ? <p className="pj-hero__sub">{project.subtitle}</p> : null}
          <div className="pj-chips">
            {project.category ? <span className="pj-chip pj-chip--gold">{project.category}</span> : null}
            {project.caseStatus ? <span className="pj-chip">{project.caseStatus}</span> : null}
          </div>
          {meta.length ? <p className="pj-hero__meta">{meta.join("　｜　")}</p> : null}
          {project.stats.length ? (
            <dl className="pj-stats" data-count={project.stats.length}>
              {project.stats.map((stat) => (
                <div key={`${stat.label}-${stat.value}`}>
                  <dd>{stat.value}</dd>
                  <dt>{stat.label}</dt>
                </div>
              ))}
            </dl>
          ) : null}
          {project.statsNote ? <p className="pj-hero__note">＊{project.statsNote}</p> : null}
        </div>
      </header>

      {project.summary ? (
        <section className="pj-lede">
          <div className="pj-col">
            <p>{project.summary}</p>
          </div>
        </section>
      ) : null}

      {sections.map((section, i) => {
        if (section.kind === "band") {
          const { block } = section;
          return (
            <section className="pj-band" key={i}>
              <div className="wrap">
                <p className="pj-band__en">PROJECT TIMELINE</p>
                {block.title ? <h2>{block.title}</h2> : null}
                <ol className="pj-timeline" style={{ ["--n" as string]: block.items.length }}>
                  {block.items.map((step, j) => (
                    <li key={j}>
                      <span aria-hidden="true" className="pj-timeline__dot" />
                      <span className="pj-timeline__label">{step.label || String(j + 1).padStart(2, "0")}</span>
                      <h3>{step.title}</h3>
                      {step.text ? <p>{step.text}</p> : null}
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          );
        }
        const tone = chapterIndex++ % 2 === 0 ? "paper" : "warm";
        const chapter = splitChapter(section.heading);
        return (
          <section className="pj-chapter" data-tone={tone} key={i}>
            <div className="pj-col">
              {section.heading ? (
                <h2 className="pj-chapter__head">
                  {chapter ? <span className="pj-chapter__no">{chapter.no}</span> : null}
                  <span className="pj-chapter__title">{chapter ? chapter.title : section.heading}</span>
                </h2>
              ) : null}
              <div className="pj-body">
                {groupImages(section.blocks).map((block, j) => <Block alt={project.title} block={block} key={j} preview={preview} />)}
              </div>
            </div>
          </section>
        );
      })}

      <section className="pj-after">
        <div className="pj-col">
          {project.media.length ? (
            <div aria-labelledby="pj-media-title" className="pj-media">
              <h2 id="pj-media-title">相關媒體報導</h2>
              <ul>
                {project.media.map((item) => (
                  <li key={item.url}>
                    <a href={item.url} rel="noopener noreferrer" target="_blank">
                      <span className="pj-media__top">
                        {item.outlet ? <span className="pj-media__outlet">{item.outlet}</span> : null}
                        <span className="pj-media__ext">外部新聞連結・另開新視窗</span>
                      </span>
                      <span className="pj-media__title">{item.title}</span>
                      <span className="pj-media__go">
                        前往閱讀報導 <span aria-hidden="true">↗</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {project.footnote ? <p className="pj-footnote">{project.footnote}</p> : null}
          <p className="pj-disclaimer pj-disclaimer--article">{PROJECT_DISCLAIMER}</p>
        </div>
      </section>

      <section className="pj-cta">
        <div className="wrap pj-cta__inner">
          <div>
            <p className="eyebrow eyebrow--light">Consultation</p>
            <h2>想聊聊你的房子或土地資產？</h2>
            <p>買房、賣房或資產規劃，先把狀況說給我聽，見面時就不用從頭問起。</p>
          </div>
          <div className="pj-cta__actions">
            <Link className="btn btn--line" data-track="book_project" href="/card/booking">預約一對一諮詢</Link>
            <a className="btn btn--ghost-light" data-track="line_click" href={PROFILE.social.line} rel="noreferrer" target="_blank">
              先用 LINE 問問看
            </a>
          </div>
        </div>
      </section>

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
