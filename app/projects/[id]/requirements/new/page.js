import { notFound } from "next/navigation";
import { RequirementForm } from "@/components/requirement-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { listEpics } from "@/lib/epics";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { createRequirementAction } from "@/lib/tracking-actions";
import { getProject } from "@/lib/projects";

export const metadata = { title: "New requirement" };

export default async function NewRequirementPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  try {
    const project = await getProject(id);
    if (project.archivedAt) return <p className="note">Requirements cannot be added to an archived project.</p>;
    const epics = await listEpics(project.id);
    const epicId = epics.some((epic) => epic.id === query?.epic) ? query.epic : "";
    return (
      <>
        <PageHeader title="New requirement" lede={project.name} />
        <RequirementForm action={createRequirementAction} projectId={project.id} epics={epics} epicId={epicId} submitLabel="Create requirement" />
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
