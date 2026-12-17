import { notFound } from "next/navigation";
import { EpicForm } from "@/components/epic-form";
import { DbAlert, PageHeader } from "@/components/ui";
import { createEpicAction } from "@/lib/actions";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";

export const metadata = { title: "Yeni epic" };

export default async function NewEpicPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    if (project.archivedAt) {
      return (
        <>
          <PageHeader title="Yeni epic" lede={project.name} />
          <p className="note">Bu proje arşivde. Epic eklemek için önce projeyi arşivden çıkarın.</p>
        </>
      );
    }
    return (
      <>
        <PageHeader title="Yeni epic" lede={project.name} />
        <EpicForm action={createEpicAction} projectId={project.id} submitLabel="Epic oluştur" />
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
