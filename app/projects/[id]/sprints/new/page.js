import { notFound } from "next/navigation";
import { SprintForm } from "@/components/sprint-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { createSprintAction } from "@/lib/tracking-actions";

export const metadata = { title: "New sprint" };

export default async function NewSprintPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    if (project.archivedAt) return <p className="note">Sprints cannot be added to an archived project.</p>;
    return (
      <>
        <PageHeader title="New sprint" lede={project.name} />
        <SprintForm action={createSprintAction} projectId={project.id} submitLabel="Create sprint" />
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
