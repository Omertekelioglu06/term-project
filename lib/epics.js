import { getPool, withTransaction } from "./db.js";
import { AppError } from "./errors.js";
import { lockWritableProject } from "./guards.js";
import { touchProject } from "./invalidate.js";
import { compareEpics, normalizeProjectView, parseArchivedFlag, parseEpicInput, parseUuid } from "./validation.js";

function mapEpic(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    archivedAt: row.archived_at ? new Date(row.archived_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

const epicColumns = `id, project_id, title, description, priority, archived_at, created_at, updated_at`;

export async function listEpics(projectId, view = "active") {
  const id = parseUuid(projectId, "Project id");
  const normalized = normalizeProjectView(view);
  const project = await getPool().query("SELECT id FROM projects WHERE id = $1", [id]);
  if (project.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
  const result = await getPool().query(
    `SELECT ${epicColumns}
     FROM epics
     WHERE project_id = $1
       AND (
         $2::text = 'all'
         OR ($2::text = 'archived' AND archived_at IS NOT NULL)
         OR ($2::text = 'active' AND archived_at IS NULL)
       )`,
    [id, normalized],
  );
  return result.rows.map(mapEpic).sort(compareEpics);
}

export async function getEpic(projectId, epicId) {
  const project = parseUuid(projectId, "Project id");
  const epic = parseUuid(epicId, "Epic id");
  const result = await getPool().query(
    `SELECT ${epicColumns}
     FROM epics
     WHERE id = $1 AND project_id = $2`,
    [epic, project],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Epic was not found.", 404);
  return mapEpic(result.rows[0]);
}

export async function createEpic(projectId, input) {
  const id = parseUuid(projectId, "Project id");
  const value = parseEpicInput(input, { defaultPriority: true });
  const epic = await withTransaction(async (client) => {
    await lockWritableProject(client, id);
    const inserted = await client.query(
      `INSERT INTO epics (project_id, title, description, priority)
       VALUES ($1, $2, $3, $4)
       RETURNING ${epicColumns}`,
      [id, value.title, value.description, value.priority],
    );
    return mapEpic(inserted.rows[0]);
  });
  await touchProject(id);
  return epic;
}

export async function updateEpic(projectId, epicId, input) {
  const project = parseUuid(projectId, "Project id");
  const epic = parseUuid(epicId, "Epic id");
  const value = parseEpicInput(input);
  const updatedEpic = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const updated = await client.query(
      `UPDATE epics
       SET title = $3, description = $4, priority = $5, updated_at = now()
       WHERE id = $1 AND project_id = $2
       RETURNING ${epicColumns}`,
      [epic, project, value.title, value.description, value.priority],
    );
    if (updated.rowCount === 0) throw new AppError("NOT_FOUND", "Epic was not found.", 404);
    return mapEpic(updated.rows[0]);
  });
  await touchProject(project);
  return updatedEpic;
}

export async function deleteEpic(projectId, epicId) {
  const project = parseUuid(projectId, "Project id");
  const epic = parseUuid(epicId, "Epic id");
  const result = await getPool().query("DELETE FROM epics WHERE id = $1 AND project_id = $2", [epic, project]);
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Epic was not found.", 404);
  await touchProject(project);
}

export async function setEpicArchived(projectId, epicId, archivedInput) {
  const project = parseUuid(projectId, "Project id");
  const epic = parseUuid(epicId, "Epic id");
  const archived = parseArchivedFlag(archivedInput);
  const updatedEpic = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const updated = await client.query(
      `UPDATE epics
       SET archived_at = CASE
             WHEN $3::boolean IS TRUE AND archived_at IS NULL THEN now()
             WHEN $3::boolean IS FALSE THEN NULL
             ELSE archived_at
           END,
           updated_at = now()
       WHERE id = $1 AND project_id = $2
       RETURNING ${epicColumns}`,
      [epic, project, archived],
    );
    if (updated.rowCount === 0) throw new AppError("NOT_FOUND", "Epic was not found.", 404);
    return mapEpic(updated.rows[0]);
  });
  await touchProject(project);
  return updatedEpic;
}
