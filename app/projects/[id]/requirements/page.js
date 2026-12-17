import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { listEpics } from "@/lib/epics";
import { getProject } from "@/lib/projects";
import { listRequirements } from "@/lib/requirements";

export const metadata = { title: "Gereksinimler" };

export default async function RequirementsPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  try {
    const project = await getProject(id);
    const epics = await listEpics(project.id);
    const requirements = await listRequirements(project.id, { epic: query?.epic, status: query?.status });
    return (
      <>
        <PageHeader
          eyebrow={project.name}
          title="Gereksinimler"
          lede="Epic ve hesaplanan duruma göre süzülür."
          actions={project.archivedAt ? null : <Link className="button" href={`/projects/${project.id}/requirements/new${query?.epic ? `?epic=${query.epic}` : ""}`}>Yeni gereksinim</Link>}
        />
        <form className="cluster" method="get">
          <label>
            Epic
            <select name="epic" defaultValue={query?.epic || ""}>
              <option value="">Tüm epicler</option>
              {epics.map((epic) => <option key={epic.id} value={epic.id}>{epic.title}</option>)}
            </select>
          </label>
          <label>
            Durum
            <select name="status" defaultValue={query?.status || ""}>
              <option value="">Tümü</option>
              <option value="verified">Verified</option>
              <option value="failed">Failed</option>
              <option value="waiting_for_tests">Waiting for tests</option>
            </select>
          </label>
          <button type="submit">Filtrele</button>
        </form>
        {requirements.length === 0 ? <p className="empty">Bu filtrede gereksinim yok.</p> : (
          <div className="card-grid">
            {requirements.map((requirement) => (
              <Link className="card" key={requirement.id} href={`/projects/${project.id}/requirements/${requirement.id}`}>
                <StatusBadge status={requirement.status} />
                <h2>{requirement.title}</h2>
                <p className="meta">{requirement.epicTitle} · {requirement.tests.length} test</p>
              </Link>
            ))}
          </div>
        )}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    if (error instanceof AppError && error.status < 500) return <div className="alert" role="alert">{error.message}</div>;
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
