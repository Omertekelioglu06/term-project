import { createProjectAction } from "@/lib/actions";
import { ProjectForm } from "@/components/project-form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <>
      <PageHeader title="New project" lede="Name is required. The record is stored in PostgreSQL." />
      <ProjectForm action={createProjectAction} submitLabel="Create project" />
    </>
  );
}
