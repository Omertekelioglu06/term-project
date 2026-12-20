import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { DbAlert, PageHeader } from "@/components/ui";
import { AppError } from "@/lib/errors";
import { errorBody } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { listRequirements } from "@/lib/requirements";

export const metadata = { title: "Testler" };

export default async function TestsPage({ params }) {
  const { id } = await params;
  try {
    const project = await getProject(id);
    const requirements = await listRequirements(project.id);
    const tests = requirements.flatMap((requirement) => requirement.tests.map((test) => ({
      ...test,
      requirementId: requirement.id,
      requirementTitle: requirement.title,
      epicTitle: requirement.epicTitle,
    })));
    return (
      <>
        <PageHeader eyebrow={project.name} title="Testler" lede="Bu projedeki senaryolar ve güncel sonuçları." />
        {tests.length === 0 ? <p className="empty">Bu projede test yok.</p> : (
          <div className="card-grid">
            {tests.map((test) => (
              <Link className="card" key={test.id} href={`/projects/${project.id}/scenarios/${test.id}`}>
                <StatusBadge status={test.status === "waiting" ? "waiting_for_tests" : test.status} />
                <h2>{test.title}</h2>
                <p className="meta">{test.epicTitle} · {test.requirementTitle}</p>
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
