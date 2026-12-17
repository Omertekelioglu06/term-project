import { notFound } from "next/navigation";
import { EpicForm } from "@/components/epic-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { updateEpicAction } from "@/lib/actions";
import { getEpic } from "@/lib/epics";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";

export const metadata = { title: "Epic düzenle" };

export default async function EditEpicPage({ params }) {
  const { id, epicId } = await params;
  try {
    const project = await getProject(id);
    if (project.archivedAt) {
      return (
        <>
          <PageHeader title="Epic düzenle" lede={project.name} />
          <p className="note">Arşivlenmiş projede epic değiştirilemez.</p>
        </>
      );
    }
    const epic = await getEpic(id, epicId);
    return (
      <>
        <PageHeader title="Epic düzenle" lede={project.name} />
        <EpicForm action={updateEpicAction} projectId={project.id} epic={epic} submitLabel="Epic kaydet" />
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    if (error instanceof AppError && (error.code === "INVALID_ID" || error.code === "PROJECT_ARCHIVED")) {
      return (
        <div className="alert" role="alert">
          {error.message}
        </div>
      );
    }
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
