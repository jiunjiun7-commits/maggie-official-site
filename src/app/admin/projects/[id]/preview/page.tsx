import { notFound } from "next/navigation";
import ProjectArticle from "@/app/_components/ProjectArticle";
import { SiteFooter, SiteHeader } from "@/app/_components/SiteChrome";
import { getProjectById } from "@/lib/project-store";
import "../../../../site.css";
import "../../../../projects.css";
import "../../../../desktop.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "文章預覽", robots: { index: false, follow: false } };

/** 後台預覽：草稿也看得到，路徑在 /admin 底下，受登入保護。 */
export default async function PreviewProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectById(id);
  if (!project) notFound();

  return (
    <>
      <div className="pj-previewbar">
        後台預覽{project.status === "draft" ? "（草稿，尚未公開）" : ""}・儲存後重新整理即可看到最新內容
      </div>
      <SiteHeader current="projects" />
      <main id="main">
        <ProjectArticle preview project={project} />
      </main>
      <SiteFooter />
    </>
  );
}
