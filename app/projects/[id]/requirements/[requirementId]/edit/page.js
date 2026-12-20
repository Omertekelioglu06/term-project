import { notFound } from "next/navigation";
import { RequirementForm } from "@/components/requirement-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { getRequirement } from "@/lib/requirements";
import { updateRequirementAction } from "@/lib/tracking-actions";

export const metadata = { title: "Edit requirement" };

export default async function EditRequirementPage({ params }) {
  const { id, requirementId } = await params;
  try {
    const project = await getProject(id);
    if (project.archivedAt) return <p className="note">Requirements cannot be changed in an archived project.</p>;
    const requirement = await getRequirement(project.id, requirementId);
    return (
      <>
        <PageHeader title="Edit requirement" lede="If the title, description, or acceptance criteria change, the content version increases and an old pass is no longer current." />
        <RequirementForm action={updateRequirementAction} projectId={project.id} requirement={requirement} epicId={requirement.epicId} submitLabel="Save" />
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
