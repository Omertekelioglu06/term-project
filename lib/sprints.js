import { readThrough, sprintBoardKey } from "./cache.js";
import { getPool, withTransaction } from "./db.js";
import { AppError } from "./errors.js";
import { lockWritableProject } from "./guards.js";
import { touchProject } from "./invalidate.js";
import { getRequirement, listRequirements } from "./requirements.js";
import { summarizeTests } from "./status.js";
import { parseSprintInput } from "./tracking-validation.js";
import { parseUuid } from "./validation.js";

function mapSprint(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    goal: row.goal,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

const sprintColumns = `id, project_id, name, goal, to_char(starts_on, 'YYYY-MM-DD') AS starts_on,
  to_char(ends_on, 'YYYY-MM-DD') AS ends_on, status, created_at, updated_at`;

export async function listSprints(projectId) {
  const id = parseUuid(projectId, "Project id");
  const project = await getPool().query("SELECT id FROM projects WHERE id = $1", [id]);
  if (project.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
  const result = await getPool().query(
    `SELECT ${sprintColumns} FROM sprints WHERE project_id = $1 ORDER BY starts_on, created_at`,
    [id],
  );
  return result.rows.map(mapSprint);
}

export async function getSprint(projectId, sprintId) {
  const project = parseUuid(projectId, "Project id");
  const sprint = parseUuid(sprintId, "Sprint id");
  const result = await getPool().query(`SELECT ${sprintColumns} FROM sprints WHERE id = $1 AND project_id = $2`, [sprint, project]);
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Sprint was not found.", 404);
  return mapSprint(result.rows[0]);
}

async function loadSprintBoard(projectId, sprint) {
  const linked = await getPool().query(
    `SELECT requirement_id FROM sprint_requirements WHERE sprint_id = $1`,
    [sprint.id],
  );
  const ids = new Set(linked.rows.map((row) => row.requirement_id));
  const requirements = (await listRequirements(projectId)).filter((requirement) => ids.has(requirement.id));
  const items = requirements.map((requirement) => ({
    ...requirement,
    summary: summarizeTests(requirement.tests),
  }));
  const counts = {
    verified: items.filter((item) => item.status === "verified").length,
    failed: items.filter((item) => item.status === "failed").length,
    waiting_for_tests: items.filter((item) => item.status === "waiting_for_tests").length,
  };
  return { sprint, items, counts };
}

export async function getSprintBoard(projectId, sprintId) {
  const sprint = await getSprint(projectId, sprintId);
  return readThrough(sprintBoardKey(sprint.id), () => loadSprintBoard(projectId, sprint));
}

export async function createSprint(projectId, input) {
  const project = parseUuid(projectId, "Project id");
  const value = parseSprintInput(input);
  const createdId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const inserted = await client.query(
      `INSERT INTO sprints (project_id, name, goal, starts_on, ends_on, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [project, value.name, value.goal, value.startsOn, value.endsOn, value.status],
    );
    return inserted.rows[0].id;
  });
  await touchProject(project);
  return createdId;
}

export async function updateSprint(projectId, sprintId, input) {
  const project = parseUuid(projectId, "Project id");
  const sprint = parseUuid(sprintId, "Sprint id");
  const value = parseSprintInput(input);
  const savedId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const updated = await client.query(
      `UPDATE sprints
       SET name = $3, goal = $4, starts_on = $5, ends_on = $6, status = $7, updated_at = now()
       WHERE id = $1 AND project_id = $2`,
      [sprint, project, value.name, value.goal, value.startsOn, value.endsOn, value.status],
    );
    if (updated.rowCount === 0) throw new AppError("NOT_FOUND", "Sprint was not found.", 404);
    return sprint;
  });
  await touchProject(project);
  return savedId;
}

export async function addSprintRequirement(projectId, sprintId, requirementId) {
  const project = parseUuid(projectId, "Project id");
  const sprint = parseUuid(sprintId, "Sprint id");
  const requirement = parseUuid(requirementId, "Requirement id");
  const savedId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const sprintRow = await client.query("SELECT id FROM sprints WHERE id = $1 AND project_id = $2 FOR UPDATE", [sprint, project]);
    if (sprintRow.rowCount === 0) throw new AppError("NOT_FOUND", "Sprint was not found.", 404);
    const sameProject = await client.query(
      `SELECT r.id
       FROM requirements r
       JOIN epics e ON e.id = r.epic_id
       WHERE r.id = $1 AND e.project_id = $2`,
      [requirement, project],
    );
    if (sameProject.rowCount === 0) {
      throw new AppError("CROSS_PROJECT", "A requirement from another project cannot be added to this sprint.", 409);
    }
    try {
      await client.query("INSERT INTO sprint_requirements (sprint_id, requirement_id) VALUES ($1, $2)", [sprint, requirement]);
    } catch (error) {
      if (error.code === "23505") throw new AppError("DUPLICATE", "This requirement is already in the sprint.", 409);
      throw error;
    }
    return sprint;
  });
  await touchProject(project);
  return savedId;
}

export async function deleteSprint(projectId, sprintId) {
  const project = parseUuid(projectId, "Project id");
  const sprint = parseUuid(sprintId, "Sprint id");
  const result = await getPool().query("DELETE FROM sprints WHERE id = $1 AND project_id = $2", [sprint, project]);
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Sprint was not found.", 404);
  await touchProject(project);
}

export async function removeSprintRequirement(projectId, sprintId, requirementId) {
  const project = parseUuid(projectId, "Project id");
  const sprint = parseUuid(sprintId, "Sprint id");
  const requirement = parseUuid(requirementId, "Requirement id");
  const savedId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const removed = await client.query(
      `DELETE FROM sprint_requirements sr
       USING sprints s
       WHERE sr.sprint_id = s.id AND sr.sprint_id = $1 AND sr.requirement_id = $2 AND s.project_id = $3`,
      [sprint, requirement, project],
    );
    if (removed.rowCount === 0) throw new AppError("NOT_FOUND", "This requirement is not in the sprint.", 404);
    return sprint;
  });
  await touchProject(project);
  return savedId;
}

export async function listSprintIdsForRequirement(requirementId) {
  const result = await getPool().query("SELECT sprint_id FROM sprint_requirements WHERE requirement_id = $1", [requirementId]);
  return result.rows.map((row) => row.sprint_id);
}

export async function listProjectRequirements(projectId) {
  return listRequirements(projectId);
}

export async function readRequirement(projectId, requirementId) {
  return getRequirement(projectId, requirementId);
}
