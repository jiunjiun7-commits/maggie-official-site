"use client";

import { useState } from "react";
import { reelCode, type HomeVideoSettings, type VideoSlot } from "@/lib/home-videos";

export default function VideoBoard({ initial }: { initial: HomeVideoSettings }) {
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  function update(patch: Partial<HomeVideoSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
    setMessage("尚未儲存");
  }

  function updateSlot(index: number, patch: Partial<VideoSlot>) {
    setSettings((current) => ({
      ...current,
      slots: current.slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot))
    }));
    setMessage("尚未儲存");
  }

  // 整張卡片（含欄位名稱）一起交換位置
  function move(index: number, step: -1 | 1) {
    const slots = [...settings.slots];
    [slots[index], slots[index + step]] = [slots[index + step], slots[index]];
    update({ slots });
  }

  async function upload(index: number, file: File) {
    setBusy("upload");
    setMessage("封面上傳中...");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/home-videos/cover", { method: "POST", body });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "上傳失敗");
      updateSlot(index, { coverUrl: payload.url });
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "上傳失敗");
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setBusy("save");
    setMessage("儲存中...");
    try {
      const response = await fetch("/api/home-videos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "儲存失敗");
      setSettings(payload.settings);
      setMessage("已儲存");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "儲存失敗");
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="admin-shell">
      <div className="admin-heading">
        <div>
          <h1>IG 影音管理</h1>
          <p>首頁「關於我」下方的三個影片欄位。目前只在電腦版顯示。</p>
        </div>
        <button className="button-secondary" disabled={Boolean(busy)} onClick={save} type="button">
          {busy === "save" ? "儲存中..." : "儲存變更"}
        </button>
      </div>

      {message ? <p className="vid-message" role="status">{message}</p> : null}

      <section className="vid-panel vid-preview" aria-label="首頁呈現預覽">
        <div className="vid-preview__head">
          <strong>首頁呈現預覽</strong>
          <span>{settings.enabled ? "區塊已開啟" : "區塊目前關閉，首頁不會顯示"}・儲存後才會生效</span>
        </div>
        <div className="vid-preview__row" data-off={!settings.enabled}>
          {settings.slots.map((slot, i) =>
            slot.visible ? (
              <figure key={i}>
                <figcaption>{slot.name}</figcaption>
                <div className="vid-preview__card">
                  {slot.coverUrl ? <img alt="" src={slot.coverUrl} /> : <span>無封面</span>}
                </div>
                <small>{reelCode(slot.reelUrl) ? slot.title || "（未填標題）" : "影片準備中"}</small>
              </figure>
            ) : null
          )}
          {settings.slots.every((slot) => !slot.visible) ? <p>三個欄位都設為不顯示，首頁不會出現這個區塊。</p> : null}
        </div>
      </section>

      <section className="vid-panel">
        <label className="vid-check">
          <input checked={settings.enabled} onChange={(e) => update({ enabled: e.target.checked })} type="checkbox" />
          開啟首頁影音區塊
        </label>
        <label>
          區塊標題
          <input maxLength={40} onChange={(e) => update({ heading: e.target.value })} value={settings.heading} />
        </label>
        <label>
          副標題
          <input maxLength={80} onChange={(e) => update({ subtitle: e.target.value })} value={settings.subtitle} />
        </label>
      </section>

      <div className="vid-grid">
        {settings.slots.map((slot, i) => (
          <section className="vid-panel" key={i}>
            <div className="vid-order">
              <strong>第 {i + 1} 欄</strong>
              <span>
                <button disabled={i === 0} onClick={() => move(i, -1)} type="button">← 往前</button>
                <button disabled={i === settings.slots.length - 1} onClick={() => move(i, 1)} type="button">往後 →</button>
              </span>
            </div>

            <label className="vid-check">
              <input checked={slot.visible} onChange={(e) => updateSlot(i, { visible: e.target.checked })} type="checkbox" />
              顯示於首頁
            </label>
            <label>
              欄位名稱
              <input maxLength={20} onChange={(e) => updateSlot(i, { name: e.target.value })} value={slot.name} />
            </label>
            <label>
              Instagram Reels 網址
              <input
                onChange={(e) => updateSlot(i, { reelUrl: e.target.value })}
                placeholder="https://www.instagram.com/reel/..."
                value={slot.reelUrl}
              />
            </label>
            <label>
              影片標題（選填）
              <input maxLength={60} onChange={(e) => updateSlot(i, { title: e.target.value })} value={slot.title} />
            </label>
            <label>
              封面圖片（9:16 直式最佳，4MB 以內）
              <input
                accept="image/jpeg,image/png,image/webp"
                disabled={Boolean(busy)}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void upload(i, file);
                }}
                type="file"
              />
            </label>
            {slot.coverUrl ? (
              <div className="vid-cover">
                <img alt={`${slot.name} 封面`} src={slot.coverUrl} />
                <button onClick={() => updateSlot(i, { coverUrl: "" })} type="button">移除封面</button>
              </div>
            ) : null}
          </section>
        ))}
      </div>
    </main>
  );
}
