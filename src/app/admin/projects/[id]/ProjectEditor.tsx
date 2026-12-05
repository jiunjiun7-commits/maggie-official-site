"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CASE_STATUS_SUGGESTIONS,
  CATEGORY_SUGGESTIONS,
  MAX_STATS,
  type Project,
  type ProjectBlock,
  type ProjectMedia,
  type ProjectStat,
  type ProjectStep
} from "@/lib/projects";

const BLOCK_NAMES: Record<ProjectBlock["type"], string> = {
  h2: "章節標題",
  p: "段落",
  img: "圖片",
  list: "清單／研究範疇圖表",
  timeline: "時間軸／步驟卡",
  quote: "引言／結語"
};

const emptyStep = (): ProjectStep => ({ label: "", title: "", text: "" });

const SITE = "www.maggie-realty.com";

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch("/api/projects/image", { method: "POST", body });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "上傳失敗");
  return payload.url as string;
}

function swap<T>(list: T[], index: number, step: -1 | 1): T[] {
  const next = [...list];
  const target = index + step;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export default function ProjectEditor({ initial }: { initial: Project }) {
  const router = useRouter();
  const [project, setProject] = useState(initial);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ text: string; tone: "info" | "ok" | "err" } | null>(null);
  const [dirty, setDirty] = useState(false);
  const isNew = !project.id;

  function update(patch: Partial<Project>) {
    setProject((current) => ({ ...current, ...patch }));
    setDirty(true);
    setMessage({ text: "有尚未儲存的修改", tone: "info" });
  }

  const setStats = (stats: ProjectStat[]) => update({ stats });
  const setBody = (body: ProjectBlock[]) => update({ body });
  const setMedia = (media: ProjectMedia[]) => update({ media });

  function updateBlock(index: number, patch: Partial<ProjectBlock>) {
    setBody(project.body.map((block, i) => (i === index ? ({ ...block, ...patch } as ProjectBlock) : block)));
  }

  function addBlock(block: ProjectBlock) {
    setBody([...project.body, block]);
  }

  /** 在段落游標處把選取文字包成連結或粗體 */
  function wrapSelection(index: number, kind: "link" | "bold") {
    const area = document.getElementById(`pja-block-${index}`) as HTMLTextAreaElement | null;
    const block = project.body[index];
    if (!area || block.type !== "p") return;
    const { selectionStart: start, selectionEnd: end } = area;
    const selected = block.text.slice(start, end) || (kind === "link" ? "連結文字" : "粗體文字");
    let insert = `**${selected}**`;
    if (kind === "link") {
      const url = window.prompt("請貼上連結網址（https:// 開頭）", "https://");
      if (!url || url === "https://") return;
      insert = `[${selected}](${url.trim()})`;
    }
    updateBlock(index, { text: block.text.slice(0, start) + insert + block.text.slice(end) });
  }

  async function handleUpload(file: File | undefined, apply: (url: string) => void) {
    if (!file) return;
    setBusy("upload");
    setMessage({ text: "圖片上傳中...", tone: "info" });
    try {
      apply(await uploadImage(file));
      setMessage({ text: "圖片已上傳，記得儲存", tone: "info" });
    } catch (caught) {
      setMessage({ text: caught instanceof Error ? caught.message : "上傳失敗", tone: "err" });
    } finally {
      setBusy("");
    }
  }

  async function save(status: Project["status"]) {
    setBusy("save");
    setMessage({ text: "儲存中...", tone: "info" });
    try {
      const response = await fetch(isNew ? "/api/projects" : `/api/projects/${project.id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...project, status })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "儲存失敗");
      setProject(payload.project);
      setDirty(false);
      setMessage({ text: status === "published" ? "已發布，前台已更新" : "已儲存草稿", tone: "ok" });
      if (isNew) router.replace(`/admin/projects/${payload.project.id}`);
    } catch (caught) {
      setMessage({ text: caught instanceof Error ? caught.message : "儲存失敗", tone: "err" });
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (isNew) return router.push("/admin/projects");
    if (!window.confirm(`確定要刪除「${project.title || "未命名文章"}」嗎？刪除後無法復原。`)) return;
    setBusy("delete");
    const response = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (response.ok) return router.push("/admin/projects");
    const payload = await response.json().catch(() => ({}));
    setMessage({ text: payload.error || "刪除失敗", tone: "err" });
    setBusy("");
  }

  const published = project.status === "published";
  const seoTitle = project.seoTitle || project.title || "文章標題";
  const seoDesc = project.seoDescription || project.summary || "文章描述會顯示在這裡。";

  return (
    <main className="admin-shell pja-editor">
      <div className="pja-bar">
        <div className="pja-bar__left">
          <Link className="pja-back" href="/admin/projects">← 文章列表</Link>
          <span className="pja-badge" data-status={project.status}>{published ? "已發布" : "草稿"}</span>
          {message ? <span className="pja-bar__msg" data-tone={message.tone} role="status">{message.text}</span> : null}
        </div>
        <div className="pja-bar__right">
          {!isNew ? (
            <a className="button-secondary" href={`/admin/projects/${project.id}/preview`} rel="noreferrer" target="_blank" title={dirty ? "先儲存才會看到最新內容" : undefined}>
              預覽
            </a>
          ) : null}
          {published ? (
            <>
              <button className="button-secondary" disabled={Boolean(busy)} onClick={() => save("draft")} type="button">轉回草稿</button>
              <button className="button" disabled={Boolean(busy)} onClick={() => save("published")} type="button">更新發布內容</button>
            </>
          ) : (
            <>
              <button className="button-secondary" disabled={Boolean(busy)} onClick={() => save("draft")} type="button">儲存草稿</button>
              <button className="button" disabled={Boolean(busy)} onClick={() => save("published")} type="button">發布</button>
            </>
          )}
        </div>
      </div>

      <h1 className="pja-title">{isNew ? "新增專案文章" : "編輯專案文章"}</h1>
      <p className="pja-warn">提醒：文章會公開在官網，請勿寫入底價、屋主姓名電話或其他個資。</p>

      <div className="pja-cols">
        <div className="pja-main">
          <section className="pja-panel">
            <h2>基本資料</h2>
            <div className="pja-row2">
              <label>
                專案編號（選填）
                <input maxLength={24} onChange={(e) => update({ code: e.target.value })} placeholder="例如：PROJECT 001" value={project.code} />
              </label>
              <label>
                專案名稱（選填）
                <input maxLength={60} onChange={(e) => update({ projectName: e.target.value })} placeholder="較正式的案名" value={project.projectName} />
              </label>
            </div>
            <label>
              文章主標題 <i>*</i>
              <input maxLength={80} onChange={(e) => update({ title: e.target.value })} placeholder="例如：美術館特區 ○○社區 換屋規劃" value={project.title} />
            </label>
            <label>
              副標題（選填）
              <input maxLength={60} onChange={(e) => update({ subtitle: e.target.value })} value={project.subtitle} />
            </label>
            <div className="pja-row2">
              <label>
                中文分類
                <input list="pja-cat" maxLength={20} onChange={(e) => update({ category: e.target.value })} value={project.category} />
                <datalist id="pja-cat">{CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}</datalist>
              </label>
              <label>
                英文分類（選填）
                <input maxLength={40} onChange={(e) => update({ categoryEn: e.target.value })} placeholder="例如：LAND & ASSET DEVELOPMENT" value={project.categoryEn} />
              </label>
            </div>
            <div className="pja-row2">
              <label>
                案件狀態
                <input list="pja-status" maxLength={20} onChange={(e) => update({ caseStatus: e.target.value })} value={project.caseStatus} />
                <datalist id="pja-status">{CASE_STATUS_SUGGESTIONS.map((c) => <option key={c} value={c} />)}</datalist>
              </label>
              <label>
                專案年份／服務期間（選填）
                <input maxLength={40} onChange={(e) => update({ period: e.target.value })} placeholder="例如：2025" value={project.period} />
              </label>
            </div>
            <label>
              地點／區域（選填）
              <input maxLength={40} onChange={(e) => update({ location: e.target.value })} placeholder="例如：高雄市鼓山區" value={project.location} />
            </label>
            <label>
              專案摘要（卡片與搜尋結果會用到，{project.summary.length}/200）
              <textarea maxLength={200} onChange={(e) => update({ summary: e.target.value })} rows={3} value={project.summary} />
            </label>
          </section>

          <section className="pja-panel">
            <h2>特色數據 <small>最多 {MAX_STATS} 組，卡片上顯示前 3 組</small></h2>
            {project.stats.map((stat, i) => (
              <div className="pja-stat" key={i}>
                <input aria-label="數值" maxLength={24} onChange={(e) => setStats(project.stats.map((s, j) => (j === i ? { ...s, value: e.target.value } : s)))} placeholder="數值，例如 120 戶" value={stat.value} />
                <input aria-label="說明" maxLength={24} onChange={(e) => setStats(project.stats.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)))} placeholder="說明，例如 社區規模" value={stat.label} />
                <button aria-label="刪除這組數據" className="pja-icon" onClick={() => setStats(project.stats.filter((_, j) => j !== i))} type="button">×</button>
              </div>
            ))}
            {project.stats.length < MAX_STATS ? (
              <button className="pja-add" onClick={() => setStats([...project.stats, { value: "", label: "" }])} type="button">＋ 新增一組數據</button>
            ) : null}
            <label>
              數據附註（選填，顯示在文章主視覺數據下方）
              <input maxLength={120} onChange={(e) => update({ statsNote: e.target.value })} placeholder="例如：媒體報導之銷售金額不代表實際成交價格" value={project.statsNote} />
            </label>
          </section>

          <section className="pja-panel">
            <h2>完整文章內容</h2>
            <p className="pja-hint">
              段落內可以選取文字後按「連結」或「粗體」。也可以直接輸入：連結 <code>[文字](https://網址)</code>、粗體 <code>**文字**</code>。
              章節標題寫成「01｜標題」，前台會把編號放大顯示，章節之間自動米白／淺米交替。
            </p>
            {project.body.map((block, i) => (
              <div className="pja-block" data-type={block.type} key={i}>
                <div className="pja-block__bar">
                  <span>{BLOCK_NAMES[block.type]}</span>
                  <span>
                    {block.type === "p" ? (
                      <>
                        <button onClick={() => wrapSelection(i, "link")} type="button">連結</button>
                        <button onClick={() => wrapSelection(i, "bold")} type="button">粗體</button>
                      </>
                    ) : null}
                    <button aria-label="往上移" disabled={i === 0} onClick={() => setBody(swap(project.body, i, -1))} type="button">↑</button>
                    <button aria-label="往下移" disabled={i === project.body.length - 1} onClick={() => setBody(swap(project.body, i, 1))} type="button">↓</button>
                    <button aria-label="刪除這個區塊" className="pja-danger" onClick={() => setBody(project.body.filter((_, j) => j !== i))} type="button">刪除</button>
                  </span>
                </div>
                {block.type === "h2" ? (
                  <input className="pja-h2" maxLength={80} onChange={(e) => updateBlock(i, { text: e.target.value })} placeholder="例如：01｜一份源自日常服務的信任" value={block.text} />
                ) : null}
                {block.type === "p" ? (
                  <textarea id={`pja-block-${i}`} onChange={(e) => updateBlock(i, { text: e.target.value })} placeholder="輸入段落內容" rows={5} value={block.text} />
                ) : null}
                {block.type === "img" ? (
                  <div className="pja-imgblock">
                    {block.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img alt="" src={block.url} />
                    ) : (
                      <div className="pja-slot">圖片預留框：前台預覽會顯示框線與說明文字，正式頁面不會出現。</div>
                    )}
                    <input maxLength={120} onChange={(e) => updateBlock(i, { caption: e.target.value })} placeholder="圖片說明（預留框會顯示這段文字）" value={block.caption} />
                    <div className="pja-inline">
                      <label className="pja-file pja-file--sm">
                        {block.url ? "更換圖片" : "上傳圖片"}
                        <input
                          accept="image/jpeg,image/png,image/webp"
                          disabled={Boolean(busy)}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            void handleUpload(file, (url) => updateBlock(i, { url, licensed: false }));
                          }}
                          type="file"
                        />
                      </label>
                      {block.url ? <button className="pja-linkbtn" onClick={() => updateBlock(i, { url: "", licensed: false })} type="button">移除圖片（保留預留框）</button> : null}
                      <select aria-label="圖片寬度" onChange={(e) => updateBlock(i, { layout: e.target.value as "full" | "half" | "small" })} value={block.layout}>
                        <option value="full">全寬</option>
                        <option value="half">半寬（連續兩張並排）</option>
                        <option value="small">置中小圖（電腦版最大 600px，適合解析度較低的照片）</option>
                      </select>
                    </div>
                    <label className="pja-check pja-license">
                      <input checked={block.licensed} disabled={!block.url} onChange={(e) => updateBlock(i, { licensed: e.target.checked })} type="checkbox" />
                      已確認授權、已去識別化，可以公開
                    </label>
                    <label className="pja-check pja-license">
                      <input checked={block.hidden} onChange={(e) => updateBlock(i, { hidden: e.target.checked })} type="checkbox" />
                      正式頁面隱藏此區塊（只在後台預覽出現，不擋發布）
                    </label>
                  </div>
                ) : null}
                {block.type === "list" ? (
                  <div className="pja-sub">
                    <div className="pja-row2">
                      <select aria-label="清單樣式" onChange={(e) => updateBlock(i, { style: e.target.value as "grid" | "bullet" })} value={block.style}>
                        <option value="grid">研究範疇圖表（編號卡片）</option>
                        <option value="bullet">一般條列</option>
                      </select>
                      <input maxLength={60} onChange={(e) => updateBlock(i, { title: e.target.value })} placeholder="圖表標題（選填）" value={block.title} />
                    </div>
                    <textarea onChange={(e) => updateBlock(i, { items: e.target.value.split("\n") })} placeholder="一行一項" rows={6} value={block.items.join("\n")} />
                  </div>
                ) : null}
                {block.type === "timeline" ? (
                  <div className="pja-sub">
                    <div className="pja-row2">
                      <select aria-label="樣式" onChange={(e) => updateBlock(i, { style: e.target.value as "timeline" | "steps" })} value={block.style}>
                        <option value="timeline">黑底專案歷程時間軸（橫跨版面）</option>
                        <option value="steps">文章內步驟卡</option>
                      </select>
                      <input maxLength={60} onChange={(e) => updateBlock(i, { title: e.target.value })} placeholder="標題（選填）" value={block.title} />
                    </div>
                    {block.items.map((step, j) => {
                      const setItems = (items: ProjectStep[]) => updateBlock(i, { items });
                      const setStep = (patch: Partial<ProjectStep>) => setItems(block.items.map((s, k) => (k === j ? { ...s, ...patch } : s)));
                      return (
                        <div className="pja-step" key={j}>
                          <input aria-label="標籤" maxLength={20} onChange={(e) => setStep({ label: e.target.value })} placeholder="標籤，例如 第一次" value={step.label} />
                          <input aria-label="標題" maxLength={40} onChange={(e) => setStep({ title: e.target.value })} placeholder="標題" value={step.title} />
                          <span className="pja-step__tools">
                            <button aria-label="往上移" disabled={j === 0} onClick={() => setItems(swap(block.items, j, -1))} type="button">↑</button>
                            <button aria-label="往下移" disabled={j === block.items.length - 1} onClick={() => setItems(swap(block.items, j, 1))} type="button">↓</button>
                            <button aria-label="刪除" className="pja-icon" onClick={() => setItems(block.items.filter((_, k) => k !== j))} type="button">×</button>
                          </span>
                          <textarea aria-label="說明" onChange={(e) => setStep({ text: e.target.value })} placeholder="說明（選填）" rows={2} value={step.text} />
                        </div>
                      );
                    })}
                    <button className="pja-add" onClick={() => updateBlock(i, { items: [...block.items, emptyStep()] })} type="button">＋ 新增節點</button>
                  </div>
                ) : null}
                {block.type === "quote" ? (
                  <div className="pja-sub">
                    <textarea onChange={(e) => updateBlock(i, { text: e.target.value })} placeholder="引言內容" rows={2} value={block.text} />
                    <input maxLength={40} onChange={(e) => updateBlock(i, { author: e.target.value })} placeholder="署名（選填），例如 Maggie Lin 林俞君" value={block.author} />
                  </div>
                ) : null}
              </div>
            ))}
            <div className="pja-addrow">
              <button className="pja-add" onClick={() => addBlock({ type: "h2", text: "" })} type="button">＋ 章節標題</button>
              <button className="pja-add" onClick={() => addBlock({ type: "p", text: "" })} type="button">＋ 段落</button>
              <label className="pja-add pja-add--file">
                ＋ 圖片
                <input
                  accept="image/jpeg,image/png,image/webp"
                  disabled={Boolean(busy)}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    void handleUpload(file, (url) => addBlock({ type: "img", url, caption: "", licensed: false, hidden: false, layout: "full" }));
                  }}
                  type="file"
                />
              </label>
              <button className="pja-add" onClick={() => addBlock({ type: "img", url: "", caption: "", licensed: false, hidden: false, layout: "full" })} type="button">＋ 圖片預留框</button>
              <button className="pja-add" onClick={() => addBlock({ type: "list", style: "grid", title: "", items: [] })} type="button">＋ 研究範疇圖表</button>
              <button className="pja-add" onClick={() => addBlock({ type: "timeline", style: "steps", title: "", items: [emptyStep(), emptyStep(), emptyStep()] })} type="button">＋ 步驟卡</button>
              <button className="pja-add" onClick={() => addBlock({ type: "timeline", style: "timeline", title: "", items: [emptyStep(), emptyStep(), emptyStep()] })} type="button">＋ 專案時間軸</button>
              <button className="pja-add" onClick={() => addBlock({ type: "quote", text: "", author: "" })} type="button">＋ 引言</button>
            </div>
          </section>

          <section className="pja-panel">
            <h2>相關媒體報導 <small>顯示在文章底部</small></h2>
            {project.media.map((item, i) => (
              <div className="pja-media" key={i}>
                <input aria-label="媒體名稱" maxLength={40} onChange={(e) => setMedia(project.media.map((m, j) => (j === i ? { ...m, outlet: e.target.value } : m)))} placeholder="媒體名稱" value={item.outlet} />
                <input aria-label="報導標題" maxLength={120} onChange={(e) => setMedia(project.media.map((m, j) => (j === i ? { ...m, title: e.target.value } : m)))} placeholder="報導標題" value={item.title} />
                <input aria-label="報導網址" onChange={(e) => setMedia(project.media.map((m, j) => (j === i ? { ...m, url: e.target.value } : m)))} placeholder="https://" value={item.url} />
                <button aria-label="刪除這則報導" className="pja-icon" onClick={() => setMedia(project.media.filter((_, j) => j !== i))} type="button">×</button>
              </div>
            ))}
            <button className="pja-add" onClick={() => setMedia([...project.media, { outlet: "", title: "", url: "" }])} type="button">＋ 新增報導連結</button>
            <p className="pja-hint">只放外部連結，前台會做成新聞連結卡片，不轉載報導圖片與全文。</p>
          </section>

          <section className="pja-panel">
            <h2>文章底部說明 <small>顯示在媒體報導下方，另外固定附上「非成交實績」說明</small></h2>
            <textarea maxLength={400} onChange={(e) => update({ footnote: e.target.value })} placeholder="例如：本文為 2025 年實際參與之歷史服務經歷，非個人成交實績，亦非現行銷售廣告。" rows={3} value={project.footnote} />
          </section>
        </div>

        <aside className="pja-side">
          <section className="pja-panel">
            <h2>封面圖片 <i>*</i></h2>
            {project.coverUrl ? (
              <div className="pja-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="封面" src={project.coverUrl} />
                <button className="pja-danger" onClick={() => update({ coverUrl: "", coverLicensed: false })} type="button">移除封面</button>
              </div>
            ) : <div className="pja-cover pja-cover--empty">尚未上傳</div>}
            <label className="pja-file">
              {project.coverUrl ? "更換封面" : "上傳封面"}（4MB 以內，建議橫式 4:3）
              <input
                accept="image/jpeg,image/png,image/webp"
                disabled={Boolean(busy)}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void handleUpload(file, (url) => update({ coverUrl: url, coverLicensed: false }));
                }}
                type="file"
              />
            </label>
            <label className="pja-check pja-license">
              <input checked={project.coverLicensed} disabled={!project.coverUrl} onChange={(e) => update({ coverLicensed: e.target.checked })} type="checkbox" />
              已確認授權，可以公開
            </label>
            <label>
              封面圖片說明（顯示在主視覺與首頁卡片，例如：土地開發概念示意圖，非實際基地規劃）
              <input maxLength={60} onChange={(e) => update({ coverCaption: e.target.value })} value={project.coverCaption} />
            </label>
            <p className="pja-hint">沒勾選的封面與圖片只會出現在後台預覽，正式頁面不顯示，文章也無法發布。網路截圖（例如街景）請勿勾選。</p>
          </section>

          <section className="pja-panel">
            <h2>首頁精選</h2>
            <label className="pja-check">
              <input checked={project.featured} onChange={(e) => update({ featured: e.target.checked, spotlight: e.target.checked && project.spotlight })} type="checkbox" />
              放在首頁「不動產專業札記」
            </label>
            <label>
              排序（數字小的在前）
              <input disabled={!project.featured} max={99} min={1} onChange={(e) => update({ featuredOrder: Number(e.target.value) || 1 })} type="number" value={project.featuredOrder} />
            </label>
            <label className="pja-check">
              <input checked={project.spotlight} disabled={!project.featured} onChange={(e) => update({ spotlight: e.target.checked })} type="checkbox" />
              設為精選文章（首頁大卡）
            </label>
            <p className="pja-hint">
              首頁最多顯示 3 篇，文章要「發布」才會出現。有精選文章時，首頁改成「一大兩小」：精選放大卡，其餘兩篇依排序放右側小卡。
              主打同一時間只會有一篇，勾選這篇會自動取消其他篇。
            </p>
            <a className="button-secondary pja-homeprev" href="/admin/projects/home-preview" rel="noreferrer" target="_blank">首頁預覽（含草稿）</a>
          </section>

          <section className="pja-panel">
            <h2>SEO 與網址</h2>
            <label>
              自訂網址（發布前必填）
              <span className="pja-slug">
                <span>/projects/</span>
                <input maxLength={80} onChange={(e) => update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-") })} placeholder="meishuguan-2025" value={project.slug} />
              </span>
              <small>只能用小寫英文、數字、連字號。發布後盡量不要再改，舊連結會失效。</small>
            </label>
            <label>
              SEO 標題（{project.seoTitle.length}/70，空白則用文章標題）
              <input maxLength={70} onChange={(e) => update({ seoTitle: e.target.value })} value={project.seoTitle} />
            </label>
            <label>
              SEO 描述（{project.seoDescription.length}/160，空白則用摘要）
              <textarea maxLength={160} onChange={(e) => update({ seoDescription: e.target.value })} rows={3} value={project.seoDescription} />
            </label>
            <div className="pja-serp" aria-label="Google 搜尋結果預覽">
              <small>{SITE}/projects/{project.slug || "…"}</small>
              <strong>{seoTitle}｜林俞君 Maggie</strong>
              <p>{seoDesc}</p>
            </div>
          </section>

          <button className="pja-delete" disabled={Boolean(busy)} onClick={remove} type="button">{isNew ? "放棄這篇" : "刪除這篇文章"}</button>
        </aside>
      </div>
    </main>
  );
}
