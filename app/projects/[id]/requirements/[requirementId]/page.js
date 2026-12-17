import Link from "next/link";
import { notFound } from "next/navigation";
import { ScenarioForm } from "@/components/scenario-form";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { getRequirement } from "@/lib/requirements";
import { createScenarioAction } from "@/lib/tracking-actions";

export const metadata = { title: "Gereksinim" };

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
          lede={requirement.description || "Açıklama yok."}
          actions={project.archivedAt || requirement.epicArchivedAt ? <StatusBadge status={requirement.status} /> : (
            <>
              <StatusBadge status={requirement.status} />
              <Link className="button secondary" href={`/projects/${project.id}/requirements/${requirement.id}/edit`}>Düzenle</Link>
            </>
          )}
        />
        <section className="panel">
          <h2>Kabul kriterleri</h2>
          <p>{requirement.acceptanceCriteria || "Kabul kriteri yok."}</p>
          <p className="meta">İçerik sürümü {requirement.contentVersion}. Epic: {requirement.epicTitle}.</p>
          {requirement.epicArchivedAt ? <p className="note">Epic arşivde. Gereksinim ve test içeriği değişmez; kayıtlar durur.</p> : null}
        </section>
        <section className="panel">
          <h2>Sprintler</h2>
          {requirement.sprints.length === 0 ? <p className="empty">Bu gereksinim bir sprintte değil.</p> : (
            <ul className="list">
              {requirement.sprints.map((sprint) => (
                <li key={sprint.id}>
                  <div>
                    <StatusBadge status={sprint.status} />
                    <h3>{sprint.name}</h3>
                    <p className="meta">{sprint.startsOn} – {sprint.endsOn}. Test durumu sprintte kopyalanmaz; panoda aynı güncel hesap görünür.</p>
                  </div>
                  <Link href={`/projects/${project.id}/sprints/${sprint.id}`}>Pano</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>Bağlı testler</h2>
          {requirement.tests.length === 0 ? <p className="empty">Bu gereksinime test bağlı değil. Verified sayılmaz.</p> : (
            <ul className="list">
              {requirement.tests.map((test) => (
                <li key={test.id}>
                  <div>
                    <StatusBadge status={test.status === "waiting" ? "waiting_for_tests" : test.status} />
                    <h3>{test.title}</h3>
                  </div>
                  <Link href={`/projects/${project.id}/scenarios/${test.id}`}>Aç</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {project.archivedAt || requirement.epicArchivedAt ? null : (
          <section>
            <h2>Yeni test senaryosu</h2>
            <ScenarioForm action={createScenarioAction} projectId={project.id} requirementId={requirement.id} submitLabel="Senaryo oluştur" />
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
