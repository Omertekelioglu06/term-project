import Link from "next/link";
import { notFound } from "next/navigation";
import { ScenarioForm } from "@/components/scenario-form";
import { StatusBadge } from "@/components/status-badge";
import { StepForm } from "@/components/step-form";
import { DbAlert, PageHeader, formatWhen } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { getScenario } from "@/lib/scenarios";
import { addStepAction, copyScenarioAction, deleteStepAction, moveStepAction, startRunAction, updateScenarioAction, updateStepAction } from "@/lib/tracking-actions";

export const metadata = { title: "Test senaryosu" };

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
          lede={`Bu senaryo “${scenario.requirementTitle}” gereksinimini doğrular. Senaryo sürümü ${scenario.definitionVersion}. Gereksinim sürümü ${scenario.requirementVersion}.`}
          actions={archived ? null : (
            <form action={copyScenarioAction}>
              <input type="hidden" name="projectId" value={project.id} />
              <input type="hidden" name="scenarioId" value={scenario.id} />
              <button className="button secondary" type="submit">Adımlarıyla kopyala</button>
            </form>
          )}
        />
        <section className="panel">
          <h2>Geçmiş çalıştırmalar</h2>
          {scenario.runs.length === 0 ? <p className="empty">Henüz çalıştırma yok.</p> : (
            <ul className="list">
              {scenario.runs.map((run) => (
                <li key={run.id}>
                  <div>
                    <StatusBadge status={run.status} />
                    <p>{run.titleSnapshot}</p>
                    <p className="meta">{formatWhen(run.startedAt)} · gereksinim v{run.requirementVersion} · senaryo v{run.scenarioVersion}</p>
                  </div>
                  <Link href={`/projects/${project.id}/runs/${run.id}`}>Aç</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p><Link href={`/projects/${project.id}/requirements/${scenario.requirementId}`}>{scenario.requirementTitle}</Link></p>
        {scenario.precondition ? <p className="note">Ön koşul: {scenario.precondition}</p> : null}
        {archived ? null : <ScenarioForm action={updateScenarioAction} projectId={project.id} scenario={scenario} submitLabel="Senaryoyu kaydet" />}
        <section className="panel">
          <div className="panel-head">
            <h2>Adımlar</h2>
            {archived || scenario.steps.length === 0 ? null : (
              <form action={startRunAction}>
                <input type="hidden" name="projectId" value={project.id} />
                <input type="hidden" name="scenarioId" value={scenario.id} />
                <button type="submit">Çalıştırma başlat</button>
              </form>
            )}
          </div>
          {scenario.steps.length === 0 ? <p className="empty">Adım yok. Adımsız test çalıştırılamaz.</p> : (
            <ol className="list">
              {scenario.steps.map((step, index) => (
                <li key={step.id}>
                  <div>
                    <p className="eyebrow">Adım {step.position}</p>
                    {archived ? (
                      <>
                        <p>{step.instruction}</p>
                        <p className="meta">Beklenen: {step.expectedResult}</p>
                      </>
                    ) : (
                      <StepForm action={updateStepAction} projectId={project.id} scenarioId={scenario.id} step={step} submitLabel="Adımı kaydet" />
                    )}
                  </div>
                  {archived ? null : (
                    <div className="row-actions">
                      <form action={moveStepAction}><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="scenarioId" value={scenario.id} /><input type="hidden" name="stepId" value={step.id} /><input type="hidden" name="direction" value="up" /><button className="small secondary" type="submit" disabled={index === 0}>Yukarı</button></form>
                      <form action={moveStepAction}><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="scenarioId" value={scenario.id} /><input type="hidden" name="stepId" value={step.id} /><input type="hidden" name="direction" value="down" /><button className="small secondary" type="submit" disabled={index === scenario.steps.length - 1}>Aşağı</button></form>
                      <form action={deleteStepAction}><input type="hidden" name="projectId" value={project.id} /><input type="hidden" name="scenarioId" value={scenario.id} /><input type="hidden" name="stepId" value={step.id} /><button className="small danger" type="submit">Çıkar</button></form>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
        {archived ? null : <StepForm action={addStepAction} projectId={project.id} scenarioId={scenario.id} submitLabel="Adım ekle" />}
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    return <DbAlert message={errorBody(error).body.error} />;
  }
}
