import HomeView from "./HomeView";

// 每次載入都要記一筆造訪、讀出最新次數，不能被當成靜態頁面快取。
export const dynamic = "force-dynamic";

export default function HomePage() {
  return <HomeView />;
}
