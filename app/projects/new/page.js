import { createProjectAction } from "@/lib/actions";
import { ProjectForm } from "@/components/project-form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Yeni proje" };

export default function NewProjectPage() {
  return (
    <>
      <PageHeader title="Yeni proje" lede="Ad zorunludur. Kayıt PostgreSQL'e yazılır." />
      <ProjectForm action={createProjectAction} submitLabel="Projeyi oluştur" />
    </>
  );
}
