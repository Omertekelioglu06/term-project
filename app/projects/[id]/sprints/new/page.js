import { notFound } from "next/navigation";
import { SprintForm } from "@/components/sprint-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { createSprintAction } from "@/lib/tracking-actions";

export const metadata = { title: "Yeni sprint" };

export default async function NewSprintPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    if (project.archivedAt) return <p className="note">Arşivdeki projeye sprint eklenemez.</p>;
    return (
      <>
        <PageHeader title="Yeni sprint" lede={project.name} />
        <SprintForm action={createSprintAction} projectId={project.id} submitLabel="Sprint oluştur" />
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
