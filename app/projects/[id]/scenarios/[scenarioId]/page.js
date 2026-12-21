import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/delete-form";
import { ScenarioForm } from "@/components/scenario-form";
import { StatusBadge } from "@/components/status-badge";
import { StepForm } from "@/components/step-form";
import { DbAlert, PageHeader, formatWhen } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { getScenario } from "@/lib/scenarios";
import { addStepAction, copyScenarioAction, deleteScenarioAction, deleteStepAction, moveStepAction, startRunAction, updateScenarioAction, updateStepAction } from "@/lib/tracking-actions";

export const metadata = { title: "Test scenario" };

export default async function ScenarioPage({ params }) {
  const { id, scenarioId } = await params;
  try {
    const project = await getProject(id);
    const scenario = await getScenario(project.id, scenarioId);
    const archived = Boolean(project.archivedAt || scenario.epicArchivedAt);
    return (
      <>
        <PageHeader
          eyebrow={`${scenario.epicTitle} · ${scenario.requirementTitle}`}
          title={scenario.title}
          lede={`This scenario checks “${scenario.requirementTitle}”. Scenario version ${scenario.definitionVersion}. Requirement version ${scenario.requirementVersion}.`}
          actions={archived ? null : (
            <form action={copyScenarioAction}>
              <input type="hidden" name="projectId" value={project.id} />
              <input type="hidden" name="scenarioId" value={scenario.id} />
              <button className="button secondary" type="submit">Copy with steps</button>
            </form>
          )}
        />
        <section className="panel">
          <h2>Run history</h2>
          {scenario.runs.length === 0 ? <p className="empty">No runs yet.</p> : (
            <ul className="list">
              {scenario.runs.map((run) => (
                <li key={run.id}>
                  <div>
                    <StatusBadge status={run.status} />
                    <p>{run.titleSnapshot}</p>
                    <p className="meta">{formatWhen(run.startedAt)} · requirement v{run.requirementVersion} · scenario v{run.scenarioVersion}</p>
                  </div>
                  <Link href={`/projects/${project.id}/runs/${run.id}`}>Open</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p><Link href={`/projects/${project.id}/requirements/${scenario.requirementId}`}>{scenario.requirementTitle}</Link></p>
        {scenario.precondition ? <p className="note">Precondition: {scenario.precondition}</p> : null}
        <section className="panel">
          <h2>Delete test</h2>
          <DeleteForm
            action={deleteScenarioAction}
            fields={{ projectId: project.id, scenarioId: scenario.id }}
            label="Delete test"
            warning="Delete this test and its run history"
          />
        </section>
        {archived ? null : <ScenarioForm action={updateScenarioAction} projectId={project.id} scenario={scenario} submitLabel="Save scenario" />}
        <section className="panel">
          <div className="panel-head">
            <h2>Steps</h2>
            {archived || scenario.steps.length === 0 ? null : (
              <form action={startRunAction}>
                <input type="hidden" name="projectId" value={project.id} />
                <input type="hidden" name="scenarioId" value={scenario.id} />
                <button type="submit">Start run</button>
              </form>
            )}
          </div>
          {scenario.steps.length === 0 ? <p className="empty">No steps. A test without steps cannot be run.</p> : (
            <ol className="list">
              {scenario.steps.map((step, index) => (
                <li key={step.id}>
                  <div>
                    <p className="eyebrow">Step {step.position}</p>
                    {archived ? (
                      <>
                        <p>{step.instruction}</p>
                        <p className="meta">Expected: {step.expectedResult}</p>
                      </>
                    ) : (
                      <StepForm action={updateStepAction} projectId={project.id} scenarioId={scenario.id} step={step} submitLabel="Save step" />
                    )}
                  </div>
                  {archived ? null : (
                    <div className="row-actions">
                      <form action={moveStepAction}><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="scenarioId" value={scenario.id} /><input type="hidden" name="stepId" value={step.id} /><input type="hidden" name="direction" value="up" /><button className="small secondary" type="submit" disabled={index === 0}>Up</button></form>
                      <form action={moveStepAction}><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="scenarioId" value={scenario.id} /><input type="hidden" name="stepId" value={step.id} /><input type="hidden" name="direction" value="down" /><button className="small secondary" type="submit" disabled={index === scenario.steps.length - 1}>Down</button></form>
                      <form action={deleteStepAction}><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="scenarioId" value={scenario.id} /><input type="hidden" name="stepId" value={step.id} /><button className="small danger" type="submit">Remove</button></form>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
        {archived ? null : <StepForm action={addStepAction} projectId={project.id} scenarioId={scenario.id} submitLabel="Add step" />}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
