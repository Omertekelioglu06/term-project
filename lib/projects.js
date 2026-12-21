import { readThrough, projectSummaryKey } from "./cache.js";
import { getPool } from "./db.js";
import { AppError } from "./errors.js";
import { touchProject } from "./invalidate.js";
import { listRequirements } from "./requirements.js";
import {
  normalizeProjectView,
  parseArchivedFlag,
  parseProjectInput,
  parseUuid,
} from "./validation.js";

function mapProject(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    archivedAt: row.archived_at ? new Date(row.archived_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    ...(row.epic_count === undefined ? {} : { epicCount: Number(row.epic_count) }),
  };
}

export async function listProjects(view) {
  const normalized = normalizeProjectView(view);
  const result = await getPool().query(
    `SELECT p.id, p.name, p.description, p.archived_at, p.created_at, p.updated_at,
            COUNT(e.id)::int AS epic_count
     FROM projects p
     LEFT JOIN epics e ON e.project_id = p.id
     WHERE (
       $1::text = 'all'
       OR ($1::text = 'archived' AND p.archived_at IS NOT NULL)
       OR ($1::text = 'active' AND p.archived_at IS NULL)
     )
     GROUP BY p.id
     ORDER BY p.created_at DESC`,
    [normalized],
  );
  return result.rows.map(mapProject);
}

export async function getProjectSummary(projectId) {
  const id = parseUuid(projectId, "Project id");
  return readThrough(projectSummaryKey(id), async () => {
    const requirements = await listRequirements(id);
    const counts = { verified: 0, failed: 0, waiting_for_tests: 0 };
    for (const requirement of requirements) counts[requirement.status] += 1;
    return { requirementCount: requirements.length, counts };
  });
}

export async function getProject(id) {
  const projectId = parseUuid(id, "Project id");
  const result = await getPool().query(
    `SELECT id, name, description, archived_at, created_at, updated_at
     FROM projects
     WHERE id = $1`,
    [projectId],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
  return mapProject(result.rows[0]);
}

export async function createProject(input) {
  const value = parseProjectInput(input);
  const result = await getPool().query(
    `INSERT INTO projects (name, description)
     VALUES ($1, $2)
     RETURNING id, name, description, archived_at, created_at, updated_at`,
    [value.name, value.description],
  );
  const project = mapProject(result.rows[0]);
  await touchProject(project.id);
  return project;
}

export async function updateProject(id, input) {
  const projectId = parseUuid(id, "Project id");
  const value = parseProjectInput(input);
  const result = await getPool().query(
    `UPDATE projects
     SET name = $2, description = $3, updated_at = now()
     WHERE id = $1
     RETURNING id, name, description, archived_at, created_at, updated_at`,
    [projectId, value.name, value.description],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
  const project = mapProject(result.rows[0]);
  await touchProject(project.id);
  return project;
}

export async function deleteProject(id) {
  const projectId = parseUuid(id, "Project id");
  await touchProject(projectId);
  const result = await getPool().query("DELETE FROM projects WHERE id = $1", [projectId]);
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
}

export async function setProjectArchived(id, archivedInput) {
  const projectId = parseUuid(id, "Project id");
  const archived = parseArchivedFlag(archivedInput);
  const result = await getPool().query(
    `UPDATE projects
     SET archived_at = CASE
           WHEN $2::boolean IS TRUE AND archived_at IS NULL THEN now()
           WHEN $2::boolean IS FALSE THEN NULL
           ELSE archived_at
         END,
         updated_at = now()
     WHERE id = $1
     RETURNING id, name, description, archived_at, created_at, updated_at`,
    [projectId, archived],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
  const project = mapProject(result.rows[0]);
  await touchProject(project.id);
  return project;
}
