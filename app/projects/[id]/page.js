import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchiveForm } from "@/components/archive-form";
import { DeleteForm } from "@/components/delete-form";
import { DbAlert, PageHeader, PriorityBadge, ViewTabs, formatWhen } from "@/components/ui";
import { deleteEpicAction, deleteProjectAction, setEpicArchivedAction, setProjectArchivedAction } from "@/lib/actions";
import { listEpics } from "@/lib/epics";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject, getProjectSummary } from "@/lib/projects";
import { normalizeProjectView } from "@/lib/validation";

export const metadata = { title: "Project" };

export default async function ProjectDetailPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  let epicView;
  try {
    epicView = normalizeProjectView(query?.epics ?? "active");
  } catch (error) {
    return <div className="alert" role="alert">{errorBody(error).body.error}</div>;
  }
  try {
    const project = await getProject(id);
    const epics = await listEpics(project.id, epicView);
    const summary = await getProjectSummary(project.id);
    const archived = Boolean(project.archivedAt);

    return (
      <>
        <PageHeader
          eyebrow={archived ? "Archive" : "Active project"}
          title={project.name}
          lede={project.description || "No description."}
          actions={
            <>
              <Link className="button secondary" href={`/projects/${project.id}/requirements`}>
                Requirements
              </Link>
              <Link className="button secondary" href={`/projects/${project.id}/sprints`}>
                Sprints
              </Link>
              <Link className="button secondary" href={`/projects/${project.id}/edit`}>
                Edit
              </Link>
              <ArchiveForm action={setProjectArchivedAction} projectId={project.id} archived={archived} />
            </>
          }
        />
        <section className="panel">
          <h2>Delete project</h2>
          <DeleteForm
            action={deleteProjectAction}
            fields={{ id: project.id }}
            label="Delete project"
            warning="Delete this project and everything under it"
          />
        </section>
        <p className="meta">Created: {formatWhen(project.createdAt)}</p>
        <div className="metric-grid">
          <article className="metric metric-green">
            <span>Requirement</span>
            <strong>{summary.requirementCount}</strong>
          </article>
          <article className="metric metric-purple">
            <span>Verified</span>
            <strong>{summary.counts.verified}</strong>
          </article>
          <article className="metric metric-rose">
            <span>Failed</span>
            <strong>{summary.counts.failed}</strong>
          </article>
          <article className="metric metric-blue">
            <span>Waiting for tests</span>
            <strong>{summary.counts.waiting_for_tests}</strong>
          </article>
        </div>
        {archived ? (
          <p className="note">This project is archived. Epics cannot be added and existing epics cannot be changed. The project name can still be edited. Archive does not delete records. Delete is a separate action.</p>
        ) : null}
        <ViewTabs view={epicView} path={`/projects/${project.id}`} queryKey="epics" label="Epic view" />
        <section className="panel" id="epics">
          <div className="panel-head">
            <h2>Epics</h2>
            {archived ? null : (
              <Link className="button" href={`/projects/${project.id}/epics/new`}>
                New epic
              </Link>
            )}
          </div>
          {epics.length === 0 ? (
            <p className="empty">This project has no epics.</p>
          ) : (
            <ul className="list">
              {epics.map((epic) => (
                <li key={epic.id}>
                  <div>
                    <PriorityBadge priority={epic.priority} />
                    {epic.archivedAt ? <span className="badge archived-pill">Archive</span> : null}
                    <h3>{epic.title}</h3>
                    <p>{epic.description || "No description."}</p>
                  </div>
                  <div className="row-actions">
                    <Link href={`/projects/${project.id}/requirements?epic=${epic.id}`}>Requirements</Link>
                    {archived ? null : <Link href={`/projects/${project.id}/epics/${epic.id}/edit`}>Edit</Link>}
                    {archived ? null : (
                      <ArchiveForm action={setEpicArchivedAction} projectId={project.id} epicId={epic.id} archived={Boolean(epic.archivedAt)} />
                    )}
                    <DeleteForm
                      action={deleteEpicAction}
                      fields={{ projectId: project.id, epicId: epic.id }}
                      label="Delete epic"
                      warning="Delete this epic and its requirements and tests"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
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
