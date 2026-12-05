"use client";

import Link from "next/link";
import { useState } from "react";
import { pickFeatured, type Project } from "@/lib/projects";

// 固定用台灣時間、固定格式，伺服器與瀏覽器算出來一樣，避免 hydration 錯誤
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 8 * 3600_000);
  return `${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

export default function ProjectList({ initial, loadError }: { initial: Project[]; loadError: string }) {
  const [projects, setProjects] = useState(initial);
  const [message, setMessage] = useState(loadError);
  const featuredIds = new Set(pickFeatured(projects).map((p) => p.id));

  async function remove(project: Project) {
    if (!window.confirm(`確定要刪除「${project.title || "未命名文章"}」嗎？刪除後無法復原。`)) return;
    const response = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return setMessage(payload.error || "刪除失敗");
    setProjects((all) => all.filter((p) => p.id !== project.id));
    setMessage("已刪除");
  }

  return (
    <main className="admin-shell">
      <div className="admin-heading">
        <div>
          <h1>專案文章管理</h1>
          <p>前台「不動產專業札記」的文章：市場觀察、不動產知識、服務心得等。跟成交戰績分開，不會算進成交件數與金額。數據、時間軸等專案欄位都是選填。</p>
        </div>
        <Link className="button" href="/admin/projects/new">＋ 新增文章</Link>
      </div>

      {message ? <p className="pja-message" role="status">{message}</p> : null}

      <p className="pja-note">
        首頁會顯示「已發布」且勾選「首頁精選」的文章，依排序數字由小到大取前 3 篇。
        目前首頁顯示 <strong>{featuredIds.size}</strong> 篇。
      </p>

      {projects.length ? (
        <div className="pja-table" role="table" aria-label="文章列表">
          <div className="pja-row pja-row--head" role="row">
            <span role="columnheader">封面</span>
            <span role="columnheader">標題</span>
            <span role="columnheader">狀態</span>
            <span role="columnheader">首頁精選</span>
            <span role="columnheader">最後修改</span>
            <span role="columnheader">操作</span>
          </div>
          {projects.map((project) => (
            <div className="pja-row" key={project.id} role="row">
              <span role="cell">
                {project.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt="" className="pja-thumb" src={project.coverUrl} />
                ) : <span className="pja-thumb pja-thumb--empty">無封面</span>}
              </span>
              <span role="cell">
                <strong>{project.title || "（未命名）"}</strong>
                <small>{[project.category, project.caseStatus].filter(Boolean).join("｜") || "—"}</small>
              </span>
              <span role="cell">
                <span className="pja-badge" data-status={project.status}>{project.status === "published" ? "已發布" : "草稿"}</span>
              </span>
              <span role="cell">
                {project.featured ? (
                  <>
                    排序 {project.featuredOrder}
                    {project.spotlight ? <span className="pja-badge pja-badge--lead">主打</span> : null}
                    {featuredIds.has(project.id) ? <small className="pja-on">首頁顯示中</small> : <small>{project.status === "published" ? "超過 3 篇，未顯示" : "發布後才會顯示"}</small>}
                  </>
                ) : "—"}
              </span>
              <span role="cell"><small>{fmt(project.updatedAt)}</small></span>
              <span className="pja-actions" role="cell">
                <Link className="button-secondary" href={`/admin/projects/${project.id}`}>編輯</Link>
                {project.status === "published" && project.slug ? (
                  <a className="button-secondary" href={`/projects/${project.slug}`} rel="noreferrer" target="_blank">前台</a>
                ) : null}
                <button className="pja-del" onClick={() => remove(project)} type="button">刪除</button>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="pja-empty">
          <p>還沒有任何文章。</p>
          <Link className="button" href="/admin/projects/new">寫第一篇</Link>
        </div>
      )}
    </main>
  );
}
