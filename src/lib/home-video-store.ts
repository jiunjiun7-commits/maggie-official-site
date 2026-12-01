import { promises as fs } from "node:fs";
import path from "node:path";
import { DEFAULT_HOME_VIDEOS, normalizeHomeVideos, type HomeVideoSettings } from "@/lib/home-videos";
import { getSupabaseClient } from "@/lib/supabase";

// 沒接資料庫的本機開發，改存在這個檔案（不進版控）
const LOCAL_FILE = path.join(process.cwd(), "data", "home-videos.local.json");

export async function getHomeVideos(): Promise<HomeVideoSettings> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) return normalizeHomeVideos(JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")));

    const { data, error } = await supabase.from("home_video_settings").select("data").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data ? normalizeHomeVideos(data.data) : DEFAULT_HOME_VIDEOS;
  } catch {
    // 資料表還沒建、檔案還不存在或資料庫出狀況：當作區塊關閉，不能拖垮首頁
    return DEFAULT_HOME_VIDEOS;
  }
}

export async function saveHomeVideos(settings: HomeVideoSettings) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    if (process.env.NODE_ENV === "production") throw new Error("尚未設定資料庫，無法儲存。");
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, JSON.stringify(settings, null, 2), "utf8");
    return;
  }

  const { error } = await supabase
    .from("home_video_settings")
    .upsert({ id: 1, data: settings, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
