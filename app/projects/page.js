import Link from "next/link";
import { errorBody } from "@/lib/http";
import { listProjects } from "@/lib/projects";
import { normalizeProjectView } from "@/lib/validation";
import { DbAlert, PageHeader, ViewTabs } from "@/components/ui";

export const metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }) {
  const params = await searchParams;
  let view;
  try {
    view = normalizeProjectView(params?.view);
  } catch (error) {
    return (
      <>
        <PageHeader title="Projects" lede="Active work and the archive." />
        <div className="alert" role="alert">
          {errorBody(error).body.error}
        </div>
      </>
    );
  }

  let projects;
  try {
    projects = await listProjects(view);
  } catch (error) {
    return (
      <>
        <PageHeader title="Projects" lede="Active work and the archive." />
        <DbAlert message={errorBody(error).body.error} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Projects"
        lede="Active work and the archive."
        actions={
          <Link className="button" href="/projects/new">
            New project
          </Link>
        }
      />
      <ViewTabs view={view} />
      {projects.length === 0 ? (
        <p className="empty">No projects in this view.</p>
      ) : (
        <div className="card-grid">
          {projects.map((project) => (
            <Link className="card" key={project.id} href={`/projects/${project.id}`}>
              <h2>
                {project.name}
                {project.archivedAt ? <span className="badge archived-pill">Archive</span> : null}
              </h2>
              <p>{project.description || "No description."}</p>
              <p className="meta">{project.epicCount} epic</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
