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

export const metadata = { title: "Test çalıştırması" };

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
          lede="Adım metinleri bu çalıştırma başlarken kopyalandı. Sonraki senaryo değişiklikleri bu kaydı değiştirmez."
          actions={<StatusBadge status={run.status} />}
        />
        <p className="meta">Başlangıç: {formatWhen(run.startedAt)}. Tamamlanma: {run.completedAt ? formatWhen(run.completedAt) : "henüz yok"}.</p>
        <p className="meta">Saklanan sürüm: gereksinim v{run.requirementVersion}, senaryo v{run.scenarioVersion}. Güncel sürüm: v{run.currentRequirementVersion} / v{run.currentScenarioVersion}.</p>
        {stale ? <p className="note">Tanım bu çalıştırmadan sonra değişti. Sonuç geçmişte durur; güncel gereksinim durumu yeni bir çalıştırma ister.</p> : null}
        <p><Link href={`/projects/${project.id}/scenarios/${run.scenarioId}`}>Senaryoya dön</Link></p>
        {project.archivedAt ? (
          <ol className="list">
            {run.steps.map((step) => (
              <li key={step.id}>
                <div>
                  <StatusBadge status={step.result} />
                  <p>{step.instruction}</p>
                  <p className="meta">Beklenen: {step.expectedResult}</p>
                  <p>Gerçekleşen: {step.actualResult || "—"}</p>
                  <p>Açıklama: {step.explanation || "—"}</p>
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
