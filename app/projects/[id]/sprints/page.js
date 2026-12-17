import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { listSprints } from "@/lib/sprints";

export const metadata = { title: "Sprintler" };

export default async function SprintsPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    const sprints = await listSprints(project.id);
    return (
      <>
        <PageHeader
          eyebrow={project.name}
          title="Sprintler"
          actions={project.archivedAt ? null : <Link className="button" href={`/projects/${project.id}/sprints/new`}>Yeni sprint</Link>}
        />
        {sprints.length === 0 ? <p className="empty">Sprint yok.</p> : (
          <div className="card-grid">
            {sprints.map((sprint) => (
              <Link className="card" key={sprint.id} href={`/projects/${project.id}/sprints/${sprint.id}`}>
                <StatusBadge status={sprint.status} />
                <h2>{sprint.name}</h2>
                <p className="meta">{sprint.startsOn} – {sprint.endsOn}</p>
                <p>{sprint.goal || "Hedef yok."}</p>
              </Link>
            ))}
          </div>
        )}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
