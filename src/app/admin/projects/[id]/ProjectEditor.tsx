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
  type ProjectStat
} from "@/lib/projects";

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
            <label>
              專案標題 <i>*</i>
              <input maxLength={80} onChange={(e) => update({ title: e.target.value })} placeholder="例如：美術館特區 ○○社區 換屋規劃" value={project.title} />
            </label>
            <div className="pja-row2">
              <label>
                分類
                <input list="pja-cat" maxLength={20} onChange={(e) => update({ category: e.target.value })} value={project.category} />
                <datalist id="pja-cat">{CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}</datalist>
              </label>
              <label>
                案件狀態
                <input list="pja-status" maxLength={20} onChange={(e) => update({ caseStatus: e.target.value })} value={project.caseStatus} />
                <datalist id="pja-status">{CASE_STATUS_SUGGESTIONS.map((c) => <option key={c} value={c} />)}</datalist>
              </label>
            </div>
            <div className="pja-row2">
              <label>
                地點／區域（選填）
                <input maxLength={40} onChange={(e) => update({ location: e.target.value })} placeholder="例如：高雄市鼓山區" value={project.location} />
              </label>
              <label>
                服務期間（選填）
                <input maxLength={40} onChange={(e) => update({ period: e.target.value })} placeholder="例如：2025.03 – 2025.10" value={project.period} />
              </label>
            </div>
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
          </section>

          <section className="pja-panel">
            <h2>完整文章內容</h2>
            <p className="pja-hint">段落內可以選取文字後按「連結」或「粗體」。也可以直接輸入：連結 <code>[文字](https://網址)</code>、粗體 <code>**文字**</code>。</p>
            {project.body.map((block, i) => (
              <div className="pja-block" data-type={block.type} key={i}>
                <div className="pja-block__bar">
                  <span>{block.type === "h2" ? "小標題" : block.type === "img" ? "圖片" : "段落"}</span>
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
                  <input className="pja-h2" maxLength={80} onChange={(e) => updateBlock(i, { text: e.target.value })} placeholder="小標題" value={block.text} />
                ) : null}
                {block.type === "p" ? (
                  <textarea id={`pja-block-${i}`} onChange={(e) => updateBlock(i, { text: e.target.value })} placeholder="輸入段落內容" rows={5} value={block.text} />
                ) : null}
                {block.type === "img" ? (
                  <div className="pja-imgblock">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" src={block.url} />
                    <input maxLength={120} onChange={(e) => updateBlock(i, { caption: e.target.value })} placeholder="圖片說明（選填）" value={block.caption} />
                  </div>
                ) : null}
              </div>
            ))}
            <div className="pja-addrow">
              <button className="pja-add" onClick={() => addBlock({ type: "p", text: "" })} type="button">＋ 段落</button>
              <button className="pja-add" onClick={() => addBlock({ type: "h2", text: "" })} type="button">＋ 小標題</button>
              <label className="pja-add pja-add--file">
                ＋ 圖片
                <input
                  accept="image/jpeg,image/png,image/webp"
                  disabled={Boolean(busy)}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    void handleUpload(file, (url) => addBlock({ type: "img", url, caption: "" }));
                  }}
                  type="file"
                />
              </label>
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
          </section>
        </div>

        <aside className="pja-side">
          <section className="pja-panel">
            <h2>封面圖片 <i>*</i></h2>
            {project.coverUrl ? (
              <div className="pja-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="封面" src={project.coverUrl} />
                <button className="pja-danger" onClick={() => update({ coverUrl: "" })} type="button">移除封面</button>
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
                  void handleUpload(file, (url) => update({ coverUrl: url }));
                }}
                type="file"
              />
            </label>
          </section>

          <section className="pja-panel">
            <h2>首頁精選</h2>
            <label className="pja-check">
              <input checked={project.featured} onChange={(e) => update({ featured: e.target.checked, spotlight: e.target.checked && project.spotlight })} type="checkbox" />
              放在首頁「專業服務實錄」
            </label>
            <label>
              排序（數字小的在前）
              <input disabled={!project.featured} max={99} min={1} onChange={(e) => update({ featuredOrder: Number(e.target.value) || 1 })} type="number" value={project.featuredOrder} />
            </label>
            <label className="pja-check">
              <input checked={project.spotlight} disabled={!project.featured} onChange={(e) => update({ spotlight: e.target.checked })} type="checkbox" />
              設為主打專案（首頁大卡）
            </label>
            <p className="pja-hint">
              首頁最多顯示 3 篇，文章要「發布」才會出現。有主打專案時，首頁改成「一大兩小」：主打放大卡，其餘兩篇依排序放右側小卡。
              主打同一時間只會有一篇，勾選這篇會自動取消其他篇。
            </p>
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
