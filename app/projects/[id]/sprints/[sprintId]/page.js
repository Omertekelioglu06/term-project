import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/delete-form";
import { SprintForm } from "@/components/sprint-form";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { listRequirements } from "@/lib/requirements";
import { getSprintBoard } from "@/lib/sprints";
import { addSprintRequirementAction, deleteSprintAction, removeSprintRequirementAction, updateSprintAction } from "@/lib/tracking-actions";

export const metadata = { title: "Sprint board" };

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
        <PageHeader eyebrow={project.name} title={board.sprint.name} lede={board.sprint.goal || "No goal."} actions={<StatusBadge status={board.sprint.status} />} />
        <section className="panel">
          <h2>Delete sprint</h2>
          <DeleteForm
            action={deleteSprintAction}
            fields={{ projectId: project.id, sprintId: board.sprint.id }}
            label="Delete sprint"
            warning="Delete this sprint. Linked requirements stay in the project"
          />
        </section>
        <p className="meta">{board.sprint.startsOn} – {board.sprint.endsOn}. Sprint status is independent of test results. A failed test does not mark the sprint Completed or Failed.</p>
        <div className="metric-grid">
          <article className="metric metric-plain">
            <span>Requirement</span>
            <strong>{board.items.length}</strong>
          </article>
          <article className="metric metric-green">
            <span>Verified</span>
            <strong>{board.counts.verified}</strong>
          </article>
          <article className="metric metric-rose">
            <span>Failed</span>
            <strong>{board.counts.failed}</strong>
          </article>
          <article className="metric metric-purple">
            <span>Waiting for tests</span>
            <strong>{board.counts.waiting_for_tests}</strong>
          </article>
        </div>
        {board.items.length === 0 ? <p className="empty">This sprint has no requirements.</p> : (
          <div className="card-grid">
            {board.items.map((item) => (
              <article className="panel" key={item.id}>
                <StatusBadge status={item.status} />
                <h2><Link href={`/projects/${project.id}/requirements/${item.id}`}>{item.title}</Link></h2>
                <p className="meta">{item.epicTitle} · {item.summary.passed} Passed · {item.summary.failed} Failed · {item.summary.waiting} waiting</p>
                {project.archivedAt ? null : (
                  <form action={removeSprintRequirementAction}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <input type="hidden" name="sprintId" value={board.sprint.id} />
                    <input type="hidden" name="requirementId" value={item.id} />
                    <button className="small danger" type="submit">Remove from sprint</button>
                  </form>
                )}
              </article>
            ))}
          </div>
        )}
        {project.archivedAt ? null : (
          <>
            <section>
              <h2>Add requirement</h2>
              {available.length === 0 ? <p className="empty">No other requirement to add.</p> : (
                <form action={addSprintRequirementAction} className="form">
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="sprintId" value={board.sprint.id} />
                  <label>
                    Requirement in this project
                    <select name="requirementId" required defaultValue="">
                      <option value="">Select</option>
                      {available.map((requirement) => (
                        <option key={requirement.id} value={requirement.id}>{requirement.epicTitle}: {requirement.title}</option>
                      ))}
                    </select>
                  </label>
                  <button type="submit">Add</button>
                </form>
              )}
            </section>
            <section>
              <h2>Sprint details</h2>
              <SprintForm action={updateSprintAction} projectId={project.id} sprint={board.sprint} submitLabel="Save sprint" />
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
