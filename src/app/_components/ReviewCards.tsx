"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Review } from "@/app/_components/ReviewMarquee";

/**
 * 電腦版的客戶見證卡片（精品風格）。
 * 每張卡片放回饋重點與截圖預覽，點「查看原始對話」放大看完整截圖。
 * 手機與平板不顯示，仍使用原本的 ReviewMarquee 輪播。
 */
export default function ReviewCards({ reviews }: { reviews: Review[] }) {
  const [zoomed, setZoomed] = useState<Review | null>(null);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setZoomed(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  if (!reviews.length) return null;

  return (
    <div className="rvc">
      <ul className="rvc__grid">
        {reviews.map((review, i) => (
          <li className="rvc__card" key={review.src}>
            <div className="rvc__top">
              <span aria-hidden="true" className="rvc__mark">“</span>
              <span className="rvc__no">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3 className="rvc__title">{review.caption}</h3>
            <button
              aria-label={`查看原始對話：${review.caption}`}
              className="rvc__shot"
              onClick={() => setZoomed(review)}
              type="button"
            >
              <Image alt="" height={review.height} sizes="(min-width:1200px) 30vw, 1px" src={review.src} width={review.width} />
              <span className="rvc__view">查看原始對話 <span aria-hidden="true">↗</span></span>
            </button>
            <p className="rvc__note">LINE 對話截圖｜已徵得同意並隱去個人資訊</p>
          </li>
        ))}
      </ul>

      {zoomed ? (
        <div aria-label={zoomed.caption} aria-modal="true" className="lightbox" onClick={() => setZoomed(null)} role="dialog">
          <button aria-label="關閉" className="lightbox__close" type="button">×</button>
          <Image
            alt={zoomed.caption}
            height={zoomed.height}
            loading="eager"
            onClick={(event) => event.stopPropagation()}
            sizes="90vw"
            src={zoomed.src}
            width={zoomed.width}
          />
        </div>
      ) : null}
    </div>
  );
}
