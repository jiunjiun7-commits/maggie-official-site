import Image from "next/image";
import Link from "next/link";
import AreaCarousel from "@/app/_components/AreaCarousel";
import CountUp from "@/app/_components/CountUp";
import MilestoneCard from "@/app/_components/MilestoneCard";
import ReviewMarquee from "@/app/_components/ReviewMarquee";
import ReviewCards from "@/app/_components/ReviewCards";
import SiteInteractions from "@/app/_components/SiteInteractions";
import SocialQrDock from "@/app/_components/SocialQrDock";
import { MILESTONES } from "@/lib/milestones";
import AreaMap from "./_components/AreaMap";
import HomeVideos from "./_components/HomeVideos";
import HomeProjects from "./_components/HomeProjects";
import { listPublishedProjects } from "@/lib/project-store";
import { pickFeatured, type Project } from "@/lib/projects";
import { getHomeVideos } from "@/lib/home-video-store";
import { BRAND, PROFILE } from "@/lib/profile";
import { REVIEWS } from "@/lib/reviews";
import { buildSocialQrList } from "@/lib/social-qr";
import { recordVisitAndGetStats } from "@/lib/visit-counter";
import "./site.css";
import "./projects.css";
import "./desktop.css";


/**
 * 累積成交實績。⚠️ 這是對外公開的業績數字，更新前請先自己核對。
 * 資料截至 2026/11/30。
 * 實際金額 2.82257 億（9/30 的 2.68732 億 + 新增 2 件 1352.5 萬），顯示取到小數第二位。
 */
const TOTAL_SALES_100M = 2.82;
const TOTAL_DEALS = 27;

const LINE_URL = PROFILE.social.line;
const TEL_URL = `tel:${PROFILE.phoneRaw}`;

const AREAS = [
  { name: "農十六", tag: "高雄指標重劃區", lat: 22.6578, lng: 120.2980, side: "bottom", core: true },
  { name: "美術館特區", tag: "藝文綠意宅區", lat: 22.6565, lng: 120.2862, side: "left", core: true },
  { name: "瑞豐巨蛋", tag: "巨蛋捷運生活圈", lat: 22.6662, lng: 120.2995, side: "right" },
  { name: "中都重劃區", tag: "愛河畔新興宅區", lat: 22.6464, lng: 120.2858, side: "left" },
  { name: "左營高鐵", tag: "雙鐵共構樞紐", lat: 22.6871, lng: 120.3077, side: "right" },
  { name: "文山特區", tag: "捷運學區純住宅", lat: 22.6403, lng: 120.3539, side: "bottom" },
  { name: "亞洲新灣", tag: "高雄門戶新地標", lat: 22.6101, lng: 120.2980, side: "right" }
];

const SERVICES = [
  {
    no: "01",
    title: "高級住宅",
    body: "美術館特區、農十六等高總價住宅的買賣。含社區條件比對、公設與車位分析、屋況與管理品質查核、開價策略與議價節奏規劃。",
    ticks: ["社區條件、公設與車位逐項比對", "買方需求分析與看屋動線安排", "議價節奏與成交條件談判"]
  },
  {
    no: "02",
    title: "資產配置",
    body: "先確認目的，再談標的。自住、換屋、置產、收租，四種目的該買的物件完全不同，我會協助你把資金、貸款成數與持有成本一起算進來。",
    ticks: ["自住 / 置產 / 收租的目標釐清", "貸款成數、月付與現金流試算", "進場與出場時機的風險提醒"]
  },
  {
    no: "03",
    title: "稅務諮詢",
    body: "房地合一稅、土地增值稅、自用住宅優惠、重購退稅、贈與與繼承。這些在開價之前就該算清楚，不是等到簽約才發現數字不對。",
    ticks: ["持有年限與稅率的事前試算", "重購退稅與自用優惠適用判斷", "複雜案件協同地政士、會計師處理"]
  },
  {
    no: "04",
    title: "市場行情分析諮詢",
    body: "「這個價格到底合不合理？」這是買方賣方都會問的第一句話。我會把實價登錄、同社區近期成交、目前在售物件與待售量一起攤開，讓你看到的不是一個數字，是這個數字怎麼來的。",
    ticks: ["實價登錄與同社區成交比對", "指定社區、路段的行情走勢追蹤", "買方出價與賣方開價的合理區間評估"]
  }
];

/**
 * 電腦版客戶見證的呈現方式（設計預覽中）：
 * "cards" = 精品風格見證卡片；"marquee" = 原本的截圖輪播。手機與平板一律維持輪播。
 */
const DESKTOP_REVIEW_STYLE: "cards" | "marquee" = "cards";

/** 合作流程區塊暫時下架，要恢復改成 true。 */
const SHOW_FLOW: boolean = false;

const FLOW = [
  "線上預約或 LINE 說明需求",
  "需求釐清與稅務／預算試算",
  "物件篩選與現場帶看",
  "價格商討、簽約、用印完稅",
  "驗屋交屋與後續服務"
];

const TICKER = [
  "美術館特區", "農十六重劃區", "鼓山區", "左營區", "三民區",
  "高級住宅", "資產配置", "稅務諮詢", "行情分析"
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: BRAND.siteName,
  alternateName: "房地產護理師 Maggie",
  description:
    "高雄房地產經紀人，專營美術館特區與農十六，服務鼓山區、左營區、三民區。提供高級住宅、資產配置、稅務諮詢與市場行情分析。",
  image: "/site/img/profile.jpg",
  telephone: "+886-958-563-377",
  priceRange: "$$$",
  address: {
    "@type": "PostalAddress",
    addressLocality: "高雄市",
    addressRegion: "左營區",
    addressCountry: "TW"
  },
  areaServed: ["高雄市鼓山區", "高雄市左營區", "高雄市三民區", "美術館特區", "農十六重劃區"].map(
    (name) => ({ "@type": "Place", name })
  ),
  employee: {
    "@type": "Person",
    name: "林俞君",
    alternateName: "Maggie",
    jobTitle: "經理｜不動產經紀人",
    worksFor: { "@type": "Organization", name: "永義房屋" },
    telephone: "+886-958-563-377",
    award: ["112 年度全高雄 TOP1", "年度最佳服務楷模"]
  },
  makesOffer: SERVICES.map((s) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name: s.title, description: s.body }
  }))
};

/* 「關於我」服務理念用的簡潔線性圖示，統一走金色細線風格，不用色塊圖案 */
function CompassIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M15.3 8.7 13 13l-4.3 2.3L11 11l4.3-2.3Z"
        fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"
      />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17" cy="14.3" r="1.1" fill="currentColor" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 3.4 19 6.2v5.3c0 4.4-3 8-7 9.3-4-1.3-7-4.9-7-9.3V6.2L12 3.4Z"
        fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"
      />
      <path d="M9 12.1l2 2 4-4.1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * 首頁畫面。正式首頁（page.tsx）直接用；後台「首頁預覽」會傳入含草稿的精選專案，
 * 並且不記造訪次數。
 */
export default async function HomeView({ previewProjects }: { previewProjects?: Project[] } = {}) {
  const preview = Boolean(previewProjects);
  const socialQrItems = await buildSocialQrList(PROFILE.social);
  const visitStats = preview ? null : await recordVisitAndGetStats();
  const homeVideos = await getHomeVideos();
  const featuredProjects = previewProjects ?? pickFeatured(await listPublishedProjects());

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <SiteInteractions />
      <SocialQrDock items={socialQrItems} />

      <a className="skip" href="#main">跳到主要內容</a>

      {/* ===== 導覽列 ===== */}
      <header className="nav" id="nav">
        <div className="wrap nav__inner">
          <a className="nav__brand" href="#top">
            <span className="nav__mark" aria-hidden="true">M</span>
            <span className="nav__name">林俞君 <em>Maggie</em></span>
          </a>
          <nav className="nav__links" aria-label="主選單">
            <a href="#about">關於我</a>
            <a href="#area">服務區域</a>
            <a href="#record">戰績</a>
            {/* 專業服務實錄目前只在電腦版顯示，手機選單維持原樣 */}
            {featuredProjects.length ? <a className="nav__desk-only" href="#projects">專業服務</a> : null}
            <a href="#service">服務項目</a>
            <a href="#booking">預約諮詢</a>
          </nav>
          <Link className="btn btn--line nav__cta" data-track="book_nav" href="/card/booking">線上預約</Link>
          <button className="nav__burger" id="burger" aria-label="開啟選單" aria-expanded="false" aria-controls="nav">
            <span /><span /><span />
          </button>
        </div>
      </header>

      <main id="main">

        {/* ===== 1. 形象照 / Hero ===== */}
        <section className="hero" id="top">
          <div className="wrap hero__inner">
            <div className="hero__text">
              <p className="eyebrow">高雄市 鼓山‧左營‧三民｜專營美術館 ‧ 農十六</p>
              <h1>
                <span className="nowrap">房仲媽媽沒有崩潰，</span><wbr />
                <span className="nowrap"><span className="hl">林俞君</span>還在帶看</span>
              </h1>
              <p className="lede">
                我是 <strong>林俞君 Maggie</strong>，永義房屋經理。
                <br />
                買房、賣房，或只是想先聊聊，都歡迎找我。
              </p>

              <ul className="hero__badges">
                <li><span>年度</span>最佳服務楷模</li>
                <li><span>專營</span>美術館‧農十六</li>
              </ul>

              <div className="hero__cta">
                <Link className="btn btn--line" data-track="book_hero" href="/card/booking">線上預約諮詢</Link>
                <a className="btn btn--ghost" data-track="tel_click" href={TEL_URL}>撥打 {PROFILE.phone}</a>
              </div>
            </div>

            <figure className="hero__photo">
              <Image
                src="/site/img/profile.jpg"
                alt="高雄房地產經紀人林俞君 Maggie 形象照，永義房屋經理，服務高雄鼓山、左營、三民區"
                width={1291}
                height={1900}
                priority
              />
              <figcaption>林俞君 Maggie｜永義房屋 經理</figcaption>
            </figure>
          </div>

          <div className="hero__ticker" aria-hidden="true">
            <div className="ticker__track">
              {[...TICKER, ...TICKER].map((word, i) => (
                <span key={`${word}-${i}`}>{word}</span>
              ))}
            </div>
          </div>
        </section>

        {/* ===== 關於我 ===== */}
        <section className="section section--soft" id="about">
          <div className="wrap grid-2 grid-2--about">
            <div>
              <p className="eyebrow">About</p>
              <h2>從急重症護理師，<br />到值得信賴的不動產規劃師</h2>
              <figure className="side-photo">
                <Image
                  src="/site/img/about.jpg"
                  alt="林俞君 Maggie 與客戶餐敘，高雄房地產顧問"
                  width={1440}
                  height={1441}
                />
              </figure>
            </div>
            <div className="prose">
              <p className="prose__lead">
                我始終相信，<strong>房子只是空間，真正值得守護的是住在裡面的人。</strong>
              </p>
              <p>
                曾任近 8 年護理師，服務於急重症、新生兒加護、血液腫瘤與安寧醫療。
                這段經歷讓我相信，每一個重要決定，都需要充分的資訊、良好的溝通，以及彼此的信任。
              </p>
              <p>
                轉職後，於<strong>信義房屋</strong>累積三年完整的交易與服務經驗，
                目前擔任<strong>永義房屋經理</strong>，持續深耕高雄房地產市場。
              </p>
              <p>
                對我而言，房仲不只是帶看與成交，而是陪伴每一位屋主與買方，
                在充分了解市場與風險後，做出安心的選擇。
              </p>

              <p className="prose__kicker">服務理念</p>
              <ul className="value-list">
                <li className="value-list__item">
                  <span className="value-list__icon" aria-hidden="true"><CompassIcon /></span>
                  <div>
                    <div className="value-list__title">需求優先</div>
                    <p>先了解真正需求，再推薦合適的房子。</p>
                  </div>
                </li>
                <li className="value-list__item">
                  <span className="value-list__icon" aria-hidden="true"><WalletIcon /></span>
                  <div>
                    <div className="value-list__title">完整規劃</div>
                    <p>協助預算、貸款與稅務，降低決策壓力。</p>
                  </div>
                </li>
                <li className="value-list__item">
                  <span className="value-list__icon" aria-hidden="true"><ShieldCheckIcon /></span>
                  <div>
                    <div className="value-list__title">安心交易</div>
                    <p>清楚說明交易流程與可能風險，陪伴完成每一步。</p>
                  </div>
                </li>
              </ul>

              <p>
                你不需要懂所有房地產知識，<strong>但你有權利知道每一個重要決策。</strong>
              </p>
              <p>
                深耕<strong>農十六</strong>、<strong>美術館特區</strong>，熟悉<strong>左營高鐵</strong>、
                <strong>文山特區</strong>、<strong>亞洲新灣</strong>等高雄核心生活圈；
                無論您在大高雄哪個區域有買房或賣房需求，我都願意提供專業協助。
              </p>
            </div>
          </div>
        </section>

        {/* ===== 精選影音（後台開啟才顯示，目前僅電腦版） ===== */}
        <HomeVideos settings={homeVideos} />

        {/* ===== 2. 服務區域 ===== */}
        <section className="section" id="area">
          <div className="wrap">
            <div className="area-top">
              <div>
                <p className="eyebrow">Service Area</p>
                <h2 className="section__title">我服務的區塊</h2>
                <div className="section__sub area-intro">
                  <p>漂亮的房子、成熟的生活圈，每個人都喜歡。</p>
                  <p>但我相信，真正重要的不是哪一個區域，而是哪一個地方最適合您的生活。</p>
                  <p>因此除了深耕核心商圈，只要您有需求，我都願意陪您走遍大高雄，一起找到最適合的家！</p>
                </div>
              </div>
              <AreaMap areas={AREAS} />
            </div>

            <AreaCarousel areas={AREAS} />

            <div className="focus">
              <div className="focus__label">專營重點</div>
              <div className="focus__body">
                <h3>美術館特區 ‧ 農十六重劃區</h3>
                <p>
                  這兩個區域是我投入最深的地方。從各社區的規劃、公設比、管理品質、車位配置，
                  到近期成交行情與屋主釋出狀況，都持續在追蹤。
                  不論你是要<strong>買進</strong>、<strong>換屋</strong>還是<strong>評估手上物件價值</strong>，都可以直接問我。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===== 3. 戰績 ===== */}
        <section className="section section--dark" id="record">
          <div className="wrap">
            <p className="eyebrow eyebrow--light">Track Record</p>
            <h2 className="section__title">信任的累積</h2>
            <p className="section__sub section__sub--light">
              每一筆成交，都代表一位客戶的信任。
            </p>

            {/* 成交實績：捲到畫面內才開始跑動 */}
            <div className="bigstat">
              <div className="bigstat__grid">
                <div className="bigstat__item">
                  <div className="bigstat__label">累積成交總額</div>
                  <div className="bigstat__num">
                    <span className="bigstat__unit">NT$</span>
                    <CountUp to={TOTAL_SALES_100M} decimals={2} />
                    <em>億</em>
                  </div>
                </div>
                <div className="bigstat__item">
                  <div className="bigstat__label">累積成交件數</div>
                  <div className="bigstat__num">
                    <CountUp to={TOTAL_DEALS} />
                    <em>件</em>
                  </div>
                </div>
              </div>
            </div>

            <div className="stats stats--2">
              <MilestoneCard milestones={MILESTONES} />
              <div className="stat">
                <div className="stat__num">最佳服務<em>楷模</em></div>
                <div className="stat__label">年度最佳服務楷模</div>
                <p>由服務品質與客戶回饋評選，代表的不只是成交，是成交之後客戶還願意介紹朋友來。</p>
              </div>
            </div>

            <div className="award">
              <figure className="award__photo">
                <Image
                  src="/site/img/award.jpg"
                  alt="林俞君 Maggie 獲頒永義房屋正陽團隊結訓證書，高雄房仲"
                  width={1080}
                  height={1440}
                />
              </figure>
              <div className="award__body">
                <h3>成交之後，客戶還願意找我</h3>
                <p>
                  獎項是公司給的，真正說明服務品質的是客戶成交之後的反應。
                  以下是幾位客戶在 LINE 上留下的話，內容都已徵得同意並隱去個人資訊。
                </p>
              </div>
            </div>

            {REVIEWS.length && DESKTOP_REVIEW_STYLE === "cards" ? <ReviewCards reviews={REVIEWS} /> : null}
            {REVIEWS.length ? <ReviewMarquee reviews={REVIEWS} /> : null}
          </div>
        </section>

        {/* ===== 專業服務實錄（與成交戰績分開；目前僅電腦版） ===== */}
        <HomeProjects preview={preview} projects={featuredProjects} />

        {/* ===== 4. 服務項目 ===== */}
        <section className="section" id="service">
          <div className="wrap">
            <p className="eyebrow">Services</p>
            <h2 className="section__title">我提供的服務項目</h2>
            <p className="section__sub">
              不是「幫你找房子」四個字就結束。從你還在猶豫要不要買，到鑰匙交到你手上，中間每一段我都在。
            </p>

            <div className="cards cards--2">
              {SERVICES.map((service) => (
                <article className="card card--svc" key={service.no}>
                  <span className="card__no">{service.no}</span>
                  <h3>{service.title}</h3>
                  <p>{service.body}</p>
                  <ul className="ticks">
                    {service.ticks.map((tick) => <li key={tick}>{tick}</li>)}
                  </ul>
                </article>
              ))}
            </div>

            {SHOW_FLOW ? (
              <div className="flow">
                <h3 className="flow__title">合作流程</h3>
                <ol className="flow__list">
                  {FLOW.map((step, i) => (
                    <li key={step}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        </section>

        {/* ===== 5. 預約系統入口 ===== */}
        <section className="section section--book" id="booking">
          <div className="wrap grid-2 grid-2--book">
            <div className="book__intro">
              <p className="eyebrow">Booking</p>
              <h2>預約諮詢</h2>
              <p className="lede">
                直接在線上挑一個你方便的時段，留下想處理的問題。
                送出後我會先看過你的需求再回覆，見面時就不用從頭問起。
              </p>

              <ul className="contact">
                <li>
                  <span className="contact__k">LINE</span>
                  <a className="contact__v" data-track="line_click" href={LINE_URL} target="_blank" rel="noreferrer">
                    加入LINE官方好友
                  </a>
                </li>
                <li>
                  <span className="contact__k">手機</span>
                  <a className="contact__v" data-track="tel_click" href={TEL_URL}>{PROFILE.phone}</a>
                </li>
                <li>
                  <span className="contact__k">服務區域</span>
                  <span className="contact__v">{BRAND.areas}</span>
                </li>
              </ul>

              <div className="book__quick">
                <a className="btn btn--ghost btn--lg" data-track="line_click" href={LINE_URL} target="_blank" rel="noreferrer">
                  先用 LINE 問問看
                </a>
                <a className="btn btn--ghost btn--lg" data-track="tel_click" href={TEL_URL}>直接撥電話</a>
              </div>
            </div>

            <div className="book__panel">
              <h3>線上預約一對一諮詢</h3>
              <ol className="book__steps">
                <li><b>選時段</b>平日 10:00–18:00，可預約一個月內</li>
                <li><b>選方式</b>門市面談、電話聯繫或線上視訊</li>
                <li><b>填需求</b>買房、賣房、資產配置、稅務或行情</li>
              </ol>
              <p className="book__note">
                同一個時段只會有一位客戶，送出後系統會立刻確認時段並鎖定。
              </p>
              <Link className="btn btn--line btn--lg btn--block" data-track="book_panel" href="/card/booking">
                開始預約
              </Link>
              <Link className="book__cardlink" href="/card">或先看我的電子名片 →</Link>
            </div>
          </div>
        </section>

      </main>

      {/* ===== Footer ===== */}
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
            <a href="#about">關於我</a>
            <a href="#area">服務區域</a>
            <a href="#record">戰績</a>
            <Link className="nav__desk-only" href="/projects">專業服務實錄</Link>
            <a href="#service">服務項目</a>
            <Link data-track="book_footer" href="/card/booking">線上預約</Link>
            <Link href="/card">電子名片</Link>
          </nav>
          <div className="foot__contact">
            <a data-track="tel_click" href={TEL_URL}>{PROFILE.phone}</a>
            <a data-track="line_click" href={LINE_URL} target="_blank" rel="noreferrer">加入LINE官方好友</a>
          </div>
        </div>
        <div className="wrap foot__legal">
          <p>
            本網站資訊僅供參考，實際條件、價格與稅務結果以現場查證及主管機關核定為準。
            委託前請確認經紀業與經紀人證照資訊。
          </p>
          <p>&copy; {new Date().getFullYear()} 林俞君 Maggie．高雄房地產顧問</p>
          {visitStats && (
            <p className="foot__visits" aria-label="網站訪客統計">
              瀏覽人數累積：<strong>{visitStats.total.toLocaleString("zh-Hant-TW")}</strong>
              <span aria-hidden="true"> ｜ </span>
              今日造訪人數：<strong>{visitStats.today.toLocaleString("zh-Hant-TW")}</strong>
            </p>
          )}
        </div>
      </footer>

      {/* 手機浮動 CTA */}
      <div className="fab" aria-label="快速聯絡">
        <Link className="fab__btn fab__btn--line" data-track="book_fab" href="/card/booking">線上預約</Link>
        <a className="fab__btn fab__btn--tel" data-track="tel_click" href={TEL_URL}>撥電話</a>
      </div>
    </>
  );
}
