/**
 * 專業服務實錄（PROJECTS）。
 *
 * 這裡記錄的是 Maggie 實際參與過的專案與服務經歷，不限定成交，
 * 也不計入首頁「信任的累積」的成交件數與金額——兩者在前台必須清楚分開。
 */

export type ProjectStatus = "draft" | "published";

export type ProjectStat = { value: string; label: string };

/** 時間軸／步驟卡的一個節點 */
export type ProjectStep = { label: string; title: string; text: string };

export type ProjectBlock =
  /** 章節標題。寫成「01｜標題」時，前台會把編號放大顯示。 */
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  /**
   * 圖片。url 空白＝排版預留框（只在後台預覽出現）。
   * licensed＝Maggie 已確認這張圖可以公開；沒勾的圖不會出現在正式頁面。
   * hidden＝正式頁面隱藏這個區塊（例如只供排版參考的街景截圖）；隱藏的區塊不會擋發布。
   */
  | { type: "img"; url: string; caption: string; licensed: boolean; hidden: boolean; layout: "full" | "half" | "small" }
  /** 清單。grid＝編號卡片圖表（例如研究範疇），bullet＝一般條列。 */
  | { type: "list"; style: "grid" | "bullet"; title: string; items: string[] }
  /** timeline＝黑底專案歷程時間軸（整條橫跨版面），steps＝文章中的步驟卡。 */
  | { type: "timeline"; style: "timeline" | "steps"; title: string; items: ProjectStep[] }
  /** 引言／結語，可署名。 */
  | { type: "quote"; text: string; author: string };

export type ProjectMedia = { outlet: string; title: string; url: string };

export type Project = {
  id: string;
  slug: string;
  status: ProjectStatus;
  /** 專案編號，例如 PROJECT 001 */
  code: string;
  title: string;
  subtitle: string;
  /** 專案名稱（較正式的案名），例如「北高雄巨蛋商圈大型土地資產服務」 */
  projectName: string;
  category: string;
  categoryEn: string;
  caseStatus: string;
  location: string;
  period: string;
  coverUrl: string;
  /** 封面已確認授權可公開 */
  coverLicensed: boolean;
  /** 封面圖片說明，例如「土地開發概念示意圖，非實際基地規劃」；顯示在主視覺與首頁卡片上 */
  coverCaption: string;
  summary: string;
  stats: ProjectStat[];
  /** 數據下方的附註，例如「媒體報導金額不代表實際成交價格」 */
  statsNote: string;
  body: ProjectBlock[];
  media: ProjectMedia[];
  /** 文章底部的個別說明（另外還會固定顯示 PROJECT_DISCLAIMER） */
  footnote: string;
  featured: boolean;
  featuredOrder: number;
  /** 首頁「一大兩小」版型的大卡（主打專案）。同一時間只會有一篇。 */
  spotlight: boolean;
  seoTitle: string;
  seoDescription: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** 前台每個出現專案的地方都要放這句，避免被誤認成成交實績。（文案由 Maggie 定稿，2026/12/03） */
export const PROJECT_DISCLAIMER = "本專區文章為個人專業分享與服務經歷紀錄，不代表成交實績，亦非銷售廣告。";

/** 不動產專業札記的品牌文案（Maggie 定稿，2026/12/05 由「專業服務實錄」改名）。首頁區塊與 /projects 共用，改這裡就會一起更新。 */
export const PROJECT_COPY = {
  eyebrow: "INSIGHTS & STORIES",
  title: "不動產專業札記",
  tagline: "每一份委託，都是一份責任。",
  intro: "分享市場觀察、不動產知識、服務心得與職涯成長，記錄我在每一次服務中的思考與學習。",
  closing: "專業的價值，不只體現在成交的那一刻。"
} as const;

/** 後台輸入時的建議選項，仍可自行輸入其他文字。 */
export const CATEGORY_SUGGESTIONS = ["預售建案", "新成屋", "中古住宅", "高級住宅", "土地", "店面商辦", "社區服務"];
export const CASE_STATUS_SUGGESTIONS = ["服務中", "已完成", "已結案", "持續追蹤"];

export const MAX_STATS = 4;
export const HOME_FEATURED_LIMIT = 3;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const longText = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\r\n/g, "\n").slice(0, max) : "");

/** 圖片只收：https 網址、本機開發的 data URL、站內 /site/ 的既有圖片。 */
export function safeImageUrl(value: unknown): string {
  const url = text(value, 2_000_000);
  if (/^https:\/\//.test(url) || /^data:image\/(jpeg|png|webp);base64,/.test(url) || /^\/site\//.test(url)) return url;
  return "";
}

/** 連結只收 http(s)、站內路徑與 #錨點，擋掉 javascript: 之類的網址。 */
export function safeLinkUrl(value: unknown): string {
  const url = text(value, 600);
  if (/^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url) || /^#/.test(url)) return url;
  return "";
}

function normalizeBlock(raw: unknown): ProjectBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const block = raw as Record<string, unknown>;
  if (block.type === "h2") return { type: "h2", text: text(block.text, 80) };
  if (block.type === "p") return { type: "p", text: longText(block.text, 6000) };
  if (block.type === "img") {
    const url = safeImageUrl(block.url);
    return {
      type: "img",
      url,
      caption: text(block.caption, 120),
      licensed: Boolean(url) && block.licensed === true,
      hidden: block.hidden === true,
      layout: block.layout === "half" || block.layout === "small" ? block.layout : "full"
    };
  }
  if (block.type === "list") {
    const items = Array.isArray(block.items) ? block.items.map((item) => text(item, 80)).filter(Boolean).slice(0, 24) : [];
    return { type: "list", style: block.style === "bullet" ? "bullet" : "grid", title: text(block.title, 60), items };
  }
  if (block.type === "timeline") {
    const items = Array.isArray(block.items)
      ? block.items
          .map((raw) => {
            const step = (raw || {}) as Record<string, unknown>;
            return { label: text(step.label, 20), title: text(step.title, 40), text: longText(step.text, 400).trim() };
          })
          .filter((step) => step.label || step.title || step.text)
          .slice(0, 12)
      : [];
    return { type: "timeline", style: block.style === "steps" ? "steps" : "timeline", title: text(block.title, 60), items };
  }
  if (block.type === "quote") return { type: "quote", text: longText(block.text, 300), author: text(block.author, 40) };
  return null;
}

export function blankProject(): Project {
  const now = new Date().toISOString();
  return {
    id: "",
    slug: "",
    status: "draft",
    code: "",
    title: "",
    subtitle: "",
    projectName: "",
    category: "",
    categoryEn: "",
    caseStatus: "",
    location: "",
    period: "",
    coverUrl: "",
    coverLicensed: false,
    coverCaption: "",
    summary: "",
    stats: [{ value: "", label: "" }],
    statsNote: "",
    body: [{ type: "p", text: "" }],
    media: [],
    footnote: "",
    featured: false,
    featuredOrder: 1,
    spotlight: false,
    seoTitle: "",
    seoDescription: "",
    publishedAt: null,
    createdAt: now,
    updatedAt: now
  };
}

/** 把後台送來（或資料庫讀出）的資料整理成安全、完整的格式。 */
export function normalizeProject(raw: unknown): Project {
  const base = blankProject();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Record<string, unknown>;

  const stats = Array.isArray(input.stats)
    ? input.stats
        .map((s) => ({ value: text((s as ProjectStat)?.value, 24), label: text((s as ProjectStat)?.label, 24) }))
        .filter((s) => s.value || s.label)
        .slice(0, MAX_STATS)
    : [];

  const body = Array.isArray(input.body)
    ? input.body.map(normalizeBlock).filter((b): b is ProjectBlock => Boolean(b))
    : [];

  const media = Array.isArray(input.media)
    ? input.media
        .map((m) => ({
          outlet: text((m as ProjectMedia)?.outlet, 40),
          title: text((m as ProjectMedia)?.title, 120),
          url: safeLinkUrl((m as ProjectMedia)?.url)
        }))
        .filter((m) => m.title && m.url)
        .slice(0, 20)
    : [];

  const order = Number(input.featuredOrder);

  return {
    id: text(input.id, 64),
    slug: text(input.slug, 80).toLowerCase().replace(/^-+|-+$/g, ""),
    status: input.status === "published" ? "published" : "draft",
    code: text(input.code, 24),
    title: text(input.title, 80),
    subtitle: text(input.subtitle, 60),
    projectName: text(input.projectName, 60),
    category: text(input.category, 20),
    categoryEn: text(input.categoryEn, 40),
    caseStatus: text(input.caseStatus, 20),
    location: text(input.location, 40),
    period: text(input.period, 40),
    coverUrl: safeImageUrl(input.coverUrl),
    coverLicensed: Boolean(safeImageUrl(input.coverUrl)) && input.coverLicensed === true,
    coverCaption: text(input.coverCaption, 60),
    summary: text(input.summary, 200),
    stats,
    statsNote: text(input.statsNote, 120),
    body,
    media,
    footnote: longText(input.footnote, 400).trim(),
    featured: input.featured === true,
    // 主打一定也是首頁精選
    spotlight: input.featured === true && input.spotlight === true,
    featuredOrder: Number.isFinite(order) ? Math.min(99, Math.max(1, Math.round(order))) : 1,
    seoTitle: text(input.seoTitle, 70),
    seoDescription: text(input.seoDescription, 160),
    publishedAt: typeof input.publishedAt === "string" ? input.publishedAt : null,
    createdAt: typeof input.createdAt === "string" ? input.createdAt : base.createdAt,
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : base.updatedAt
  };
}

/** 發布前的檢查；草稿只檢查網址格式，方便先存半成品。 */
export function validateProject(project: Project): string | null {
  if (!project.title) return "請填寫專案標題。";
  if (project.slug && !SLUG_PATTERN.test(project.slug)) {
    return "自訂網址只能用小寫英文、數字與連字號（-），例如 meishuguan-2025。";
  }
  if (project.status === "published") {
    if (!project.slug) return "發布前請填寫自訂網址。";
    if (!project.coverUrl) return "發布前請上傳封面圖片。";
    if (!project.summary) return "發布前請填寫專案摘要。";
    if (!project.coverLicensed) return "封面圖片尚未勾選「已確認授權，可公開」，無法發布。";
    const images = project.body.filter((b): b is Extract<ProjectBlock, { type: "img" }> => b.type === "img" && !b.hidden);
    if (images.some((img) => !img.url)) return "文章裡還有空白的圖片預留框，請上傳圖片、勾選「正式頁面隱藏」或刪除後再發布。";
    if (images.some((img) => !img.licensed)) return "文章裡有圖片尚未勾選「已確認授權，可公開」，請確認授權或勾選「正式頁面隱藏」後再發布。";
  }
  return null;
}

/** 首頁精選：已發布＋勾選精選，依排序數字由小到大，最多三篇。 */
export function pickFeatured(projects: Project[]): Project[] {
  const featured = projects
    .filter((p) => p.status === "published" && p.featured)
    .sort((a, b) => a.featuredOrder - b.featuredOrder || (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  // 有主打專案時固定排第一個（首頁用大卡呈現），其餘依排序補滿
  const lead = featured.find((p) => p.spotlight);
  const ordered = lead ? [lead, ...featured.filter((p) => p !== lead)] : featured;
  return ordered.slice(0, HOME_FEATURED_LIMIT);
}

/** 列表頁：精選的排前面，其餘依發布時間新到舊。 */
export function sortForList(projects: Project[]): Project[] {
  return projects
    .filter((p) => p.status === "published")
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.featured && b.featured && a.featuredOrder !== b.featuredOrder) return a.featuredOrder - b.featuredOrder;
      return (b.publishedAt || "").localeCompare(a.publishedAt || "");
    });
}

/** 段落內的 [文字](網址) 與 **粗體**，拆成可安全渲染的片段（不使用 HTML 字串）。 */
export type InlinePart = { kind: "text" | "bold"; value: string } | { kind: "link"; value: string; href: string };

export function parseInline(source: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const pattern = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    if (match.index > last) parts.push({ kind: "text", value: source.slice(last, match.index) });
    if (match[1]) {
      const href = safeLinkUrl(match[2]);
      parts.push(href ? { kind: "link", value: match[1], href } : { kind: "text", value: match[0] });
    } else {
      parts.push({ kind: "bold", value: match[3] });
    }
    last = pattern.lastIndex;
  }
  if (last < source.length) parts.push({ kind: "text", value: source.slice(last) });
  return parts;
}

/** 「01｜標題」拆成編號與標題；沒有編號就回傳 null。 */
export function splitChapter(source: string): { no: string; title: string } | null {
  const match = /^\s*(\d{1,3})\s*[｜|]\s*(.+)$/.exec(source);
  return match ? { no: match[1], title: match[2] } : null;
}

/** 正式頁面只顯示已確認授權、未設為隱藏的圖片；後台預覽則全部顯示（含預留框）。 */
export function publicBody(project: Project): ProjectBlock[] {
  return project.body.filter((b) => b.type !== "img" || (b.url && b.licensed && !b.hidden));
}

/** 列表與 SEO 用的純文字摘要。 */
export function plainText(source: string) {
  return source.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
}
