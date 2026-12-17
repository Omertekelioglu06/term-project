import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/project-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { updateProjectAction } from "@/lib/actions";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";

export const metadata = { title: "Projeyi düzenle" };

export default async function EditProjectPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    return (
      <>
        <PageHeader title="Projeyi düzenle" lede={project.archivedAt ? "Arşivdeki projenin adı değiştirilebilir." : "Ad ve açıklama güncellenir."} />
        <ProjectForm action={updateProjectAction} project={project} submitLabel="Değişiklikleri kaydet" />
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
