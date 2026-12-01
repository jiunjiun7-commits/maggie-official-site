import Sidebar from "@/app/admin/_components/Sidebar";
import { getHomeVideos } from "@/lib/home-video-store";
import VideoBoard from "./VideoBoard";
import "../login/login.css";
import "./videos.css";

export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const settings = await getHomeVideos();

  return (
    <div className="admin-page">
      <Sidebar />
      <VideoBoard initial={settings} />
    </div>
  );
}
