import { listEpics } from "./epics.js";
import { getProject, getProjectSummary, listProjects } from "./projects.js";
import { listRequirements } from "./requirements.js";
import { listSprints } from "./sprints.js";

export async function assistantSnapshot(projectId) {
  if (!projectId) {
    const projects = await listProjects("all");
    return {
      projects: projects.map((project) => ({
        name: project.name,
        archived: Boolean(project.archivedAt),
        epicCount: project.epicCount,
      })),
    };
  }

  const project = await getProject(projectId);
  const [summary, epics, requirements, sprints] = await Promise.all([
    getProjectSummary(project.id),
    listEpics(project.id, "all"),
    listRequirements(project.id),
    listSprints(project.id),
  ]);
  return {
    project: {
      name: project.name,
      description: project.description,
      archived: Boolean(project.archivedAt),
    },
    summary,
    epics: epics.map((epic) => ({ title: epic.title, priority: epic.priority, archived: Boolean(epic.archivedAt) })),
    requirements: requirements.map((requirement) => ({
      title: requirement.title,
      epic: requirement.epicTitle,
      status: requirement.status,
      tests: requirement.tests.map((test) => ({ title: test.title, status: test.status })),
    })),
    sprints: sprints.map((sprint) => ({
      name: sprint.name,
      status: sprint.status,
      startsOn: sprint.startsOn,
      endsOn: sprint.endsOn,
    })),
  };
}
