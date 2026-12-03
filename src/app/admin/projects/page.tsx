import Sidebar from "@/app/admin/_components/Sidebar";
import { listAllProjects } from "@/lib/project-store";
import ProjectList from "./ProjectList";
import "../login/login.css";
import "./projects-admin.css";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  let projects = [] as Awaited<ReturnType<typeof listAllProjects>>;
  let loadError = "";
  try {
    projects = await listAllProjects();
  } catch (caught) {
    loadError = caught instanceof Error ? caught.message : "讀取失敗";
  }

  return (
    <div className="admin-page">
      <Sidebar />
      <ProjectList initial={projects} loadError={loadError} />
    </div>
  );
}
