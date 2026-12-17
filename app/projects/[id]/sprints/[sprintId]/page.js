import Link from "next/link";
import { notFound } from "next/navigation";
import { SprintForm } from "@/components/sprint-form";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { listRequirements } from "@/lib/requirements";
import { getSprintBoard } from "@/lib/sprints";
import { addSprintRequirementAction, removeSprintRequirementAction, updateSprintAction } from "@/lib/tracking-actions";

export const metadata = { title: "Sprint panosu" };

export default async function SprintBoardPage({ params }) {
  const { id, sprintId } = await params;
  try {
    const project = await getProject(id);
    const board = await getSprintBoard(project.id, sprintId);
    const allRequirements = project.archivedAt ? [] : await listRequirements(project.id);
    const linked = new Set(board.items.map((item) => item.id));
    const available = allRequirements.filter((requirement) => !linked.has(requirement.id));
    return (
      <>
        <PageHeader eyebrow={project.name} title={board.sprint.name} lede={board.sprint.goal || "Hedef yok."} actions={<StatusBadge status={board.sprint.status} />} />
        <p className="meta">{board.sprint.startsOn} – {board.sprint.endsOn}. Sprint durumu test sonucundan bağımsızdır. Başarısız test sprinti Completed veya Failed yapmaz.</p>
        <div className="counts">
          <StatusBadge status="verified" /> <span>{board.counts.verified}</span>
          <StatusBadge status="failed" /> <span>{board.counts.failed}</span>
          <StatusBadge status="waiting_for_tests" /> <span>{board.counts.waiting_for_tests}</span>
        </div>
        {board.items.length === 0 ? <p className="empty">Sprintte gereksinim yok.</p> : (
          <div className="card-grid">
            {board.items.map((item) => (
              <article className="panel" key={item.id}>
                <StatusBadge status={item.status} />
                <h2><Link href={`/projects/${project.id}/requirements/${item.id}`}>{item.title}</Link></h2>
                <p className="meta">{item.epicTitle} · {item.summary.passed} Passed · {item.summary.failed} Failed · {item.summary.waiting} bekleyen</p>
                {project.archivedAt ? null : (
                  <form action={removeSprintRequirementAction}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <input type="hidden" name="sprintId" value={board.sprint.id} />
                    <input type="hidden" name="requirementId" value={item.id} />
                    <button className="small danger" type="submit">Sprintten çıkar</button>
                  </form>
                )}
              </article>
            ))}
          </div>
        )}
        {project.archivedAt ? null : (
          <>
            <section>
              <h2>Gereksinim ekle</h2>
              {available.length === 0 ? <p className="empty">Eklenecek başka gereksinim yok.</p> : (
                <form action={addSprintRequirementAction} className="form">
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="sprintId" value={board.sprint.id} />
                  <label>
                    Bu projenin gereksinimi
                    <select name="requirementId" required defaultValue="">
                      <option value="">Seçin</option>
                      {available.map((requirement) => (
                        <option key={requirement.id} value={requirement.id}>{requirement.epicTitle}: {requirement.title}</option>
                      ))}
                    </select>
                  </label>
                  <button type="submit">Ekle</button>
                </form>
              )}
            </section>
            <section>
              <h2>Sprint bilgisi</h2>
              <SprintForm action={updateSprintAction} projectId={project.id} sprint={board.sprint} submitLabel="Sprinti kaydet" />
            </section>
          </>
        )}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    if (error instanceof AppError && error.status < 500) return <div className="alert" role="alert">{error.message}</div>;
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
