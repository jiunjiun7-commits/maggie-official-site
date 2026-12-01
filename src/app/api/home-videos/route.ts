import { NextResponse } from "next/server";
import { saveHomeVideos } from "@/lib/home-video-store";
import { normalizeHomeVideos, reelCode } from "@/lib/home-videos";

/** 後台儲存首頁影音設定。由 src/middleware.ts 保護。 */
export async function PUT(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: "資料格式不正確。" }, { status: 400 });

  const settings = normalizeHomeVideos(body);
  for (const slot of settings.slots) {
    if (!slot.reelUrl) continue;
    const code = reelCode(slot.reelUrl);
    if (!code) {
      return NextResponse.json(
        { ok: false, error: `「${slot.name}」的網址不是 Instagram Reels 連結。` },
        { status: 400 }
      );
    }
    slot.reelUrl = `https://www.instagram.com/reel/${code}/`;
  }

  try {
    await saveHomeVideos(settings);
    return NextResponse.json({ ok: true, settings });
  } catch (caught) {
    return NextResponse.json(
      { ok: false, error: caught instanceof Error ? caught.message : "儲存失敗" },
      { status: 500 }
    );
  }
}
