import HomeView from "@/app/HomeView";
import { listAllProjects } from "@/lib/project-store";
import { pickFeatured } from "@/lib/projects";

export const dynamic = "force-dynamic";
export const metadata = { title: "首頁預覽（含草稿）", robots: { index: false, follow: false } };

/**
 * 後台「首頁預覽」：把勾選首頁精選的草稿也當成已發布，看看放上首頁的樣子。
 * 路徑在 /admin 底下，受登入保護；不記造訪次數。卡片連到後台文章預覽。
 */
export default async function HomePreviewPage() {
  const all = await listAllProjects();
  const projects = pickFeatured(all.map((p) => ({ ...p, status: "published" as const })));
  return (
    <>
      <div className="pj-previewbar">首頁預覽（含草稿，尚未公開）・專業服務實錄區塊只在電腦版顯示，請用寬螢幕檢視</div>
      <HomeView previewProjects={projects} />
    </>
  );
}
