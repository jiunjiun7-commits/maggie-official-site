import crypto from "node:crypto";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

const BUCKET = "project-images";
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel 的請求上限約 4.5MB

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** 上傳文章封面或內文圖片：保留原比例，最長邊縮到 1800px。由 src/middleware.ts 保護。 */
export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) return fail("沒有收到檔案。");
  if (!ALLOWED_TYPES.has(file.type)) return fail("只支援 JPEG、PNG、WEBP 格式的圖片。");
  if (file.size > MAX_UPLOAD_BYTES) return fail("檔案太大，圖片請控制在 4MB 以內。");

  try {
    const image = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();

    const supabase = getSupabaseClient();
    if (!supabase) {
      if (process.env.NODE_ENV === "production") return fail("尚未設定資料庫，無法上傳。", 500);
      return NextResponse.json({ ok: true, url: `data:image/jpeg;base64,${image.toString("base64")}` });
    }

    const name = `${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(name, image, { contentType: "image/jpeg" });
    if (error) throw error;
    return NextResponse.json({ ok: true, url: supabase.storage.from(BUCKET).getPublicUrl(name).data.publicUrl });
  } catch (caught) {
    return fail(caught instanceof Error ? caught.message : "上傳失敗", 500);
  }
}
