import { listEpics } from "@/lib/epics";
import { jsonError } from "@/lib/http";
import { getProject } from "@/lib/projects";
import { listRequirements } from "@/lib/requirements";
import { listSprints } from "@/lib/sprints";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const project = await getProject(id);
    const [epics, requirements, sprints] = await Promise.all([
      listEpics(project.id, "all"),
      listRequirements(project.id),
      listSprints(project.id),
    ]);
    return Response.json({
      project: { id: project.id, name: project.name },
      epics: epics.map((epic) => ({ id: epic.id, title: epic.title })),
      requirements: requirements.map((requirement) => ({
        id: requirement.id,
        title: requirement.title,
        epicId: requirement.epicId,
        tests: requirement.tests.map((test) => ({ id: test.id, title: test.title })),
      })),
      sprints: sprints.map((sprint) => ({ id: sprint.id, name: sprint.name })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
