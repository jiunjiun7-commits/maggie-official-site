import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteProject, getProjectById, saveProject } from "@/lib/project-store";
import { normalizeProject, validateProject } from "@/lib/projects";

type Context = { params: Promise<{ id: string }> };

/** 後台：更新、刪除單篇文章。由 src/middleware.ts 保護。 */
export async function PUT(request: Request, context: Context) {
  const { id } = await context.params;
  const existing = await getProjectById(id).catch(() => null);
  if (!existing) return NextResponse.json({ ok: false, error: "找不到這篇文章。" }, { status: 404 });

  const project = normalizeProject({
    ...(await request.json().catch(() => ({}))),
    id,
    createdAt: existing.createdAt,
    publishedAt: existing.publishedAt
  });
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

export async function DELETE(_request: Request, context: Context) {
  const { id } = await context.params;
  try {
    await deleteProject(id);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (caught) {
    return NextResponse.json({ ok: false, error: caught instanceof Error ? caught.message : "刪除失敗" }, { status: 500 });
  }
}
