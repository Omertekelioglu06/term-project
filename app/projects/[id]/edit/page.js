import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/project-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { updateProjectAction } from "@/lib/actions";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";

export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    return (
      <>
        <PageHeader title="Edit project" lede={project.archivedAt ? "The name of an archived project can still be changed." : "Name and description are updated."} />
        <ProjectForm action={updateProjectAction} project={project} submitLabel="Save changes" />
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    if (error instanceof AppError && error.code === "INVALID_ID") {
      return (
        <div className="alert" role="alert">
          {error.message}
        </div>
      );
    }
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
