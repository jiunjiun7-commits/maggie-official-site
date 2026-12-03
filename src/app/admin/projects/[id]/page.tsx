import { notFound } from "next/navigation";
import Sidebar from "@/app/admin/_components/Sidebar";
import { getProjectById } from "@/lib/project-store";
import { blankProject } from "@/lib/projects";
import ProjectEditor from "./ProjectEditor";
import "../../login/login.css";
import "../projects-admin.css";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = id === "new" ? blankProject() : await getProjectById(id);
  if (!project) notFound();

  return (
    <div className="admin-page">
      <Sidebar />
      <ProjectEditor initial={project} />
    </div>
  );
}
