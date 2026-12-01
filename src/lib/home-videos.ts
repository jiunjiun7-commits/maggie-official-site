/** 首頁 IG 影音區塊的共用型別與規則（前台、後台、API 都會用到，不可放伺服器專用的東西）。 */

export type VideoSlot = {
  name: string;
  title: string;
  reelUrl: string;
  coverUrl: string;
  visible: boolean;
};

export type HomeVideoSettings = {
  enabled: boolean;
  heading: string;
  subtitle: string;
  slots: VideoSlot[];
};

export const SLOT_COUNT = 3;

const emptySlot = (name: string): VideoSlot => ({ name, title: "", reelUrl: "", coverUrl: "", visible: true });

export const DEFAULT_HOME_VIDEOS: HomeVideoSettings = {
  // 預設關閉：沒有在後台打開之前，首頁不會多出任何東西
  enabled: false,
  heading: "跟著 Maggie 看房｜影音專區",
  subtitle: "不只帶你看房，更帶你認識高雄的生活。",
  slots: [emptySlot("熱門影音"), emptySlot("精選好房"), emptySlot("認識 Maggie")]
};

/** 從分享連結取出貼文代碼；不是 Instagram 的影片網址就回傳 null。 */
export function reelCode(url: string): string | null {
  const match = url
    .trim()
    .match(/^https?:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:reel|reels|p)\/([\w-]+)/i);
  return match ? match[1] : null;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export function normalizeHomeVideos(input: unknown): HomeVideoSettings {
  const raw = (input ?? {}) as Partial<HomeVideoSettings>;
  const slots = Array.isArray(raw.slots) ? raw.slots : [];

  return {
    enabled: raw.enabled === true,
    heading: text(raw.heading, 40) || DEFAULT_HOME_VIDEOS.heading,
    subtitle: text(raw.subtitle, 80),
    slots: DEFAULT_HOME_VIDEOS.slots.map((fallback, i) => {
      const slot = (slots[i] ?? {}) as Partial<VideoSlot>;
      const cover = typeof slot.coverUrl === "string" ? slot.coverUrl : "";
      return {
        name: text(slot.name, 20) || fallback.name,
        title: text(slot.title, 60),
        reelUrl: text(slot.reelUrl, 300),
        coverUrl: /^(https:\/\/|data:image\/jpeg;base64,)/.test(cover) ? cover : "",
        visible: slot.visible !== false
      };
    })
  };
}
