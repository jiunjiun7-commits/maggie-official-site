"use client";

import { useEffect, useState } from "react";
import { reelCode, type HomeVideoSettings, type VideoSlot } from "@/lib/home-videos";

/**
 * 首頁精選影音。卡片只載入封面圖，點了才載入 Instagram 播放器，
 * 不拖慢首頁，也不會自動出聲。手機版用 CSS 整塊隱藏。
 */
export default function HomeVideos({ settings }: { settings: HomeVideoSettings }) {
  const [playing, setPlaying] = useState<VideoSlot | null>(null);
  const slots = settings.slots.filter((slot) => slot.visible);

  useEffect(() => {
    if (!playing) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setPlaying(null);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [playing]);

  if (!settings.enabled || !slots.length) return null;
  const code = playing ? reelCode(playing.reelUrl) : null;

  return (
    <section className="section section--dark hv" id="videos">
      <div className="wrap">
        <div className="hv__head">
          <p className="eyebrow">Reels</p>
          <h2 className="section__title">{settings.heading}</h2>
          {settings.subtitle ? <p className="hv__sub">{settings.subtitle}</p> : null}
        </div>

        <div className="hv__grid">
          {slots.map((slot, i) => {
            const ready = Boolean(reelCode(slot.reelUrl));
            return (
              <div className="hv__item" key={i}>
                <h3 className="hv__name">{slot.name}</h3>
                <button
                  aria-label={ready ? `播放：${slot.title || slot.name}` : `${slot.name}：影片準備中`}
                  className="hv__card"
                  disabled={!ready}
                  onClick={() => setPlaying(slot)}
                  type="button"
                >
                  {slot.coverUrl ? <img alt="" loading="lazy" src={slot.coverUrl} /> : null}
                  {ready ? <span aria-hidden="true" className="hv__play">▶</span> : null}
                  {!ready ? <span className={slot.coverUrl ? "hv__soon hv__soon--tag" : "hv__soon"}>影片準備中</span> : null}
                </button>
                {slot.title ? <p className="hv__title">{slot.title}</p> : null}
              </div>
            );
          })}
        </div>
      </div>

      {playing && code ? (
        <div className="hv__modal" onClick={() => setPlaying(null)} role="presentation">
          <div aria-label={playing.title || playing.name} aria-modal="true" className="hv__dialog" onClick={(e) => e.stopPropagation()} role="dialog">
            <button aria-label="關閉" autoFocus className="hv__close" onClick={() => setPlaying(null)} type="button">×</button>
            <iframe
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              src={`https://www.instagram.com/reel/${code}/embed/`}
              title={playing.title || playing.name}
            />
            <a className="btn btn--line hv__open" href={playing.reelUrl} rel="noopener noreferrer" target="_blank">
              前往 Instagram 觀看
            </a>
          </div>
        </div>
      ) : null}
    </section>
  );
}
