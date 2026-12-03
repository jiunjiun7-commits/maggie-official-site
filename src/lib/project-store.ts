import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { normalizeProject, type Project } from "@/lib/projects";
import { getSupabaseClient } from "@/lib/supabase";

/**
 * 專業服務實錄的資料存取。
 * 正式環境存 Supabase 的 projects 資料表；沒接資料庫的本機開發改存 data/projects.local.json（不進版控），
 * 本機預覽完全不會碰到正式資料庫。
 */
const LOCAL_FILE = path.join(process.cwd(), "data", "projects.local.json");
const TABLE = "projects";

type Row = { id: string; slug: string | null; status: string; data: unknown; created_at: string; updated_at: string };

const fromRow = (row: Row): Project =>
  normalizeProject({
    ...(row.data as object),
    id: row.id,
    slug: row.slug || "",
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  });

async function readLocal(): Promise<Project[]> {
  try {
    const raw = JSON.parse(await fs.readFile(LOCAL_FILE, "utf8"));
    return Array.isArray(raw) ? raw.map(normalizeProject) : [];
  } catch {
    return [];
  }
}

async function writeLocal(projects: Project[]) {
  if (process.env.NODE_ENV === "production") throw new Error("尚未設定資料庫，無法儲存。");
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(projects, null, 2), "utf8");
}

/** 後台用：全部文章（含草稿），最近修改的在前。 */
export async function listAllProjects(): Promise<Project[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return (await readLocal()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const { data, error } = await supabase.from(TABLE).select("*").order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Row[]).map(fromRow);
}

/** 前台用：只拿已發布的文章。資料庫出狀況時回空陣列，不拖垮首頁。 */
export async function listPublishedProjects(): Promise<Project[]> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) return (await readLocal()).filter((p) => p.status === "published");

    const { data, error } = await supabase.from(TABLE).select("*").eq("status", "published");
    if (error) throw error;
    return (data as Row[]).map(fromRow);
  } catch {
    return [];
  }
}

export async function getProjectById(id: string): Promise<Project | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return (await readLocal()).find((p) => p.id === id) || null;

  const { data, error } = await supabase.from(TABLE).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}

export async function getPublishedProjectBySlug(slug: string): Promise<Project | null> {
  const projects = await listPublishedProjects();
  return projects.find((p) => p.slug === slug) || null;
}

/** 新增或更新。網址重複時丟出看得懂的錯誤。設為主打時，其他文章的主打會自動取消。 */
export async function saveProject(input: Project): Promise<Project> {
  const saved = await saveOne(input);
  if (saved.spotlight) {
    const others = (await listAllProjects()).filter((p) => p.spotlight && p.id !== saved.id);
    for (const other of others) await saveOne({ ...other, spotlight: false });
  }
  return saved;
}

async function saveOne(input: Project): Promise<Project> {
  const now = new Date().toISOString();
  const project: Project = {
    ...input,
    id: input.id || crypto.randomUUID(),
    publishedAt: input.status === "published" ? input.publishedAt || now : input.publishedAt,
    updatedAt: now
  };

  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = await readLocal();
    if (project.slug && all.some((p) => p.slug === project.slug && p.id !== project.id)) {
      throw new Error("這個自訂網址已經被其他文章使用了。");
    }
    const index = all.findIndex((p) => p.id === project.id);
    if (index >= 0) all[index] = project;
    else all.push(project);
    await writeLocal(all);
    return project;
  }

  const { id, slug, status, createdAt, updatedAt, ...data } = project;
  const { data: saved, error } = await supabase
    .from(TABLE)
    .upsert({ id, slug: slug || null, status, data, created_at: createdAt, updated_at: updatedAt })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("這個自訂網址已經被其他文章使用了。");
    throw new Error(error.message);
  }
  return fromRow(saved as Row);
}

export async function deleteProject(id: string) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    await writeLocal((await readLocal()).filter((p) => p.id !== id));
    return;
  }
  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  if (error) throw new Error(error.message);
}
