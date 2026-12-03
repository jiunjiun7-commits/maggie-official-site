import Link from "next/link";
import SiteInteractions from "@/app/_components/SiteInteractions";
import { PROFILE } from "@/lib/profile";

/** 首頁以外的官網頁面（例如 /projects）共用的導覽列與頁尾，外觀與首頁一致。 */
export function SiteHeader({ current }: { current?: "projects" }) {
  return (
    <>
      <SiteInteractions />
      <a className="skip" href="#main">跳到主要內容</a>
      <header className="nav" id="nav">
        <div className="wrap nav__inner">
          <Link className="nav__brand" href="/">
            <span className="nav__mark" aria-hidden="true">M</span>
            <span className="nav__name">林俞君 <em>Maggie</em></span>
          </Link>
          <nav className="nav__links" aria-label="主選單">
            <Link href="/#about">關於我</Link>
            <Link href="/#area">服務區域</Link>
            <Link href="/#record">戰績</Link>
            <Link className={current === "projects" ? "is-active" : undefined} href="/projects">專業服務</Link>
            <Link href="/#service">服務項目</Link>
            <Link href="/#booking">預約諮詢</Link>
          </nav>
          <Link className="btn btn--line nav__cta" data-track="book_nav" href="/card/booking">線上預約</Link>
          <button className="nav__burger" id="burger" aria-label="開啟選單" aria-expanded="false" aria-controls="nav">
            <span /><span /><span />
          </button>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  const tel = `tel:${PROFILE.phoneRaw}`;
  return (
    <>
      <footer className="foot">
        <div className="wrap foot__inner">
          <div className="foot__brand">
            <span className="nav__mark" aria-hidden="true">M</span>
            <div>
              <strong>林俞君 Maggie</strong>
              <span>永義房屋｜經理</span>
            </div>
          </div>
          <nav className="foot__links" aria-label="頁尾選單">
            <Link href="/#about">關於我</Link>
            <Link href="/#area">服務區域</Link>
            <Link href="/#record">戰績</Link>
            <Link href="/projects">專業服務實錄</Link>
            <Link href="/#service">服務項目</Link>
            <Link data-track="book_footer" href="/card/booking">線上預約</Link>
          </nav>
          <div className="foot__contact">
            <a data-track="tel_click" href={tel}>{PROFILE.phone}</a>
            <a data-track="line_click" href={PROFILE.social.line} target="_blank" rel="noreferrer">加入LINE官方好友</a>
          </div>
        </div>
        <div className="wrap foot__legal">
          <p>
            本網站資訊僅供參考，實際條件、價格與稅務結果以現場查證及主管機關核定為準。
            委託前請確認經紀業與經紀人證照資訊。
          </p>
          <p>&copy; {new Date().getFullYear()} 林俞君 Maggie．高雄房地產顧問</p>
        </div>
      </footer>
      <div className="fab" aria-label="快速聯絡">
        <Link className="fab__btn fab__btn--line" data-track="book_fab" href="/card/booking">線上預約</Link>
        <a className="fab__btn fab__btn--tel" data-track="tel_click" href={tel}>撥電話</a>
      </div>
    </>
  );
}
