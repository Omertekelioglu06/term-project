import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchiveForm } from "@/components/archive-form";
import { DbAlert, PageHeader, PriorityBadge, ViewTabs, formatWhen } from "@/components/ui";
import { setEpicArchivedAction, setProjectArchivedAction } from "@/lib/actions";
import { listEpics } from "@/lib/epics";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject, getProjectSummary } from "@/lib/projects";
import { normalizeProjectView } from "@/lib/validation";

export const metadata = { title: "Proje" };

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
          eyebrow={archived ? "Arşiv" : "Aktif proje"}
          title={project.name}
          lede={project.description || "Açıklama yok."}
          actions={
            <>
              <Link className="button secondary" href={`/projects/${project.id}/requirements`}>
                Gereksinimler
              </Link>
              <Link className="button secondary" href={`/projects/${project.id}/sprints`}>
                Sprintler
              </Link>
              <Link className="button secondary" href={`/projects/${project.id}/edit`}>
                Düzenle
              </Link>
              <ArchiveForm action={setProjectArchivedAction} projectId={project.id} archived={archived} />
            </>
          }
        />
        <p className="meta">Oluşturulma: {formatWhen(project.createdAt)}</p>
        <div className="metric-grid">
          <article className="metric metric-green">
            <span>Gereksinim</span>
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
          <p className="note">Bu proje arşivde. Epic eklenemez ve mevcut epicler değiştirilemez. Proje adı düzenlenebilir. Kayıtlar silinmez.</p>
        ) : null}
        <ViewTabs view={epicView} path={`/projects/${project.id}`} queryKey="epics" label="Epic görünümü" />
        <section className="panel" id="epics">
          <div className="panel-head">
            <h2>Epicler</h2>
            {archived ? null : (
              <Link className="button" href={`/projects/${project.id}/epics/new`}>
                Yeni epic
              </Link>
            )}
          </div>
          {epics.length === 0 ? (
            <p className="empty">Bu projede epic yok.</p>
          ) : (
            <ul className="list">
              {epics.map((epic) => (
                <li key={epic.id}>
                  <div>
                    <PriorityBadge priority={epic.priority} />
                    {epic.archivedAt ? <span className="badge archived-pill">Arşiv</span> : null}
                    <h3>{epic.title}</h3>
                    <p>{epic.description || "Açıklama yok."}</p>
                  </div>
                  <div className="row-actions">
                    <Link href={`/projects/${project.id}/requirements?epic=${epic.id}`}>Gereksinimler</Link>
                    {archived ? null : <Link href={`/projects/${project.id}/epics/${epic.id}/edit`}>Düzenle</Link>}
                    {archived ? null : (
                      <ArchiveForm action={setEpicArchivedAction} projectId={project.id} epicId={epic.id} archived={Boolean(epic.archivedAt)} />
                    )}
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
