import Link from "next/link";
import { notFound } from "next/navigation";
import { RunForm } from "@/components/run-form";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader, formatWhen } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { getRun } from "@/lib/runs";
import { saveRunAction } from "@/lib/tracking-actions";

export const metadata = { title: "Test run" };

export default async function RunPage({ params }) {
  const { id, runId } = await params;
  try {
    const project = await getProject(id);
    const run = await getRun(project.id, runId);
    const stale = run.requirementVersion !== run.currentRequirementVersion || run.scenarioVersion !== run.currentScenarioVersion;
    return (
      <>
        <PageHeader
          eyebrow={formatWhen(run.startedAt)}
          title={run.titleSnapshot}
          lede="Step text was copied when this run started. Later scenario changes do not rewrite this record."
          actions={<StatusBadge status={run.status} />}
        />
        <p className="meta">Start: {formatWhen(run.startedAt)}. Completed: {run.completedAt ? formatWhen(run.completedAt) : "not yet"}.</p>
        <p className="meta">Stored version: requirement v{run.requirementVersion}, scenario v{run.scenarioVersion}. Current version: v{run.currentRequirementVersion} / v{run.currentScenarioVersion}.</p>
        {stale ? <p className="note">The definition changed after this run. The result stays in history. The current requirement status needs a new run.</p> : null}
        <p><Link href={`/projects/${project.id}/scenarios/${run.scenarioId}`}>Back to scenario</Link></p>
        {project.archivedAt ? (
          <ol className="list">
            {run.steps.map((step) => (
              <li key={step.id}>
                <div>
                  <StatusBadge status={step.result} />
                  <p>{step.instruction}</p>
                  <p className="meta">Expected: {step.expectedResult}</p>
                  <p>Actual: {step.actualResult || "—"}</p>
                  <p>Description: {step.explanation || "—"}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <RunForm
            key={`${run.updatedAt}:${run.status}:${run.steps.map((step) => `${step.result}:${step.actualResult}:${step.explanation}`).join("|")}`}
            action={saveRunAction}
            projectId={project.id}
            run={run}
          />
        )}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
