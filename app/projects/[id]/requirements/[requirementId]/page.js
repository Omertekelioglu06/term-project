import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/delete-form";
import { ScenarioForm } from "@/components/scenario-form";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { getRequirement } from "@/lib/requirements";
import { createScenarioAction, deleteRequirementAction } from "@/lib/tracking-actions";

export const metadata = { title: "Requirement" };

export default async function RequirementDetailPage({ params }) {
  const { id, requirementId } = await params;
  try {
    const project = await getProject(id);
    const requirement = await getRequirement(project.id, requirementId);
    return (
      <>
        <PageHeader
          eyebrow={requirement.epicTitle}
          title={requirement.title}
          lede={requirement.description || "No description."}
          actions={project.archivedAt || requirement.epicArchivedAt ? <StatusBadge status={requirement.status} /> : (
            <>
              <StatusBadge status={requirement.status} />
              <Link className="button secondary" href={`/projects/${project.id}/requirements/${requirement.id}/edit`}>Edit</Link>
            </>
          )}
        />
        <section className="panel">
          <h2>Delete requirement</h2>
          <DeleteForm
            action={deleteRequirementAction}
            fields={{ projectId: project.id, requirementId: requirement.id }}
            label="Delete requirement"
            warning="Delete this requirement and its tests"
          />
        </section>
        <section className="panel">
          <h2>Acceptance criteria</h2>
          <p>{requirement.acceptanceCriteria || "No acceptance criteria."}</p>
          <p className="meta">Content version {requirement.contentVersion}. Epic: {requirement.epicTitle}.</p>
          {requirement.epicArchivedAt ? <p className="note">This epic is archived. Requirement and test content stay unchanged. Archive does not delete records. Delete is a separate action.</p> : null}
        </section>
        <section className="panel">
          <h2>Sprints</h2>
          {requirement.sprints.length === 0 ? <p className="empty">This requirement is not in a sprint.</p> : (
            <ul className="list">
              {requirement.sprints.map((sprint) => (
                <li key={sprint.id}>
                  <div>
                    <StatusBadge status={sprint.status} />
                    <h3>{sprint.name}</h3>
                    <p className="meta">{sprint.startsOn} – {sprint.endsOn}. Test status is not copied onto the sprint. The board shows the same current calculation.</p>
                  </div>
                  <Link href={`/projects/${project.id}/sprints/${sprint.id}`}>Board</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>Linked tests</h2>
          {requirement.tests.length === 0 ? <p className="empty">No test is linked to this requirement. It cannot be Verified.</p> : (
            <ul className="list">
              {requirement.tests.map((test) => (
                <li key={test.id}>
                  <div>
                    <StatusBadge status={test.status === "waiting" ? "waiting_for_tests" : test.status} />
                    <h3>{test.title}</h3>
                  </div>
                  <Link href={`/projects/${project.id}/scenarios/${test.id}`}>Open</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {project.archivedAt || requirement.epicArchivedAt ? null : (
          <section>
            <h2>New test scenario</h2>
            <ScenarioForm action={createScenarioAction} projectId={project.id} requirementId={requirement.id} submitLabel="Create scenario" />
          </section>
        )}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    if (error instanceof AppError && error.status < 500) return <div className="alert" role="alert">{error.message}</div>;
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
