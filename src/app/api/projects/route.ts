import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { listAllProjects, saveProject } from "@/lib/project-store";
import { normalizeProject, validateProject } from "@/lib/projects";

/** 後台：列出全部文章、新增文章。由 src/middleware.ts 保護。 */
export async function GET() {
  try {
    return NextResponse.json({ ok: true, projects: await listAllProjects() });
  } catch (caught) {
    return NextResponse.json({ ok: false, error: caught instanceof Error ? caught.message : "讀取失敗" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const project = normalizeProject({ ...(await request.json().catch(() => ({}))), id: "" });
  const problem = validateProject(project);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400 });

  try {
    const saved = await saveProject(project);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, project: saved });
  } catch (caught) {
    return NextResponse.json({ ok: false, error: caught instanceof Error ? caught.message : "儲存失敗" }, { status: 400 });
  }
}
