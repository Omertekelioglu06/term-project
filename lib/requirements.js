import { getPool, withTransaction } from "./db.js";
import { AppError } from "./errors.js";
import { lockWritableEpic, lockWritableProject } from "./guards.js";
import { touchProject } from "./invalidate.js";
import { outcomeForScenario, requirementStatus } from "./status.js";
import { parseRequirementFilters, parseRequirementInput } from "./tracking-validation.js";
import { parseUuid } from "./validation.js";

function mapRequirement(row) {
  return {
    id: row.id,
    epicId: row.epic_id,
    epicTitle: row.epic_title,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    acceptanceCriteria: row.acceptance_criteria,
    contentVersion: Number(row.content_version),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

async function attachStatus(requirements) {
  if (requirements.length === 0) return [];
  const ids = requirements.map((requirement) => requirement.id);
  const scenarios = await getPool().query(
    `SELECT id, requirement_id, title, definition_version
     FROM test_scenarios
     WHERE requirement_id = ANY($1::uuid[])
     ORDER BY created_at`,
    [ids],
  );
  const scenarioIds = scenarios.rows.map((scenario) => scenario.id);
  const runs = scenarioIds.length
    ? await getPool().query(
        `SELECT DISTINCT ON (scenario_id)
           scenario_id, requirement_version, scenario_version, status
         FROM test_runs
         WHERE scenario_id = ANY($1::uuid[])
         ORDER BY scenario_id, started_at DESC`,
        [scenarioIds],
      )
    : { rows: [] };
  const runByScenario = new Map(
    runs.rows.map((run) => [
      run.scenario_id,
      {
        requirementVersion: Number(run.requirement_version),
        scenarioVersion: Number(run.scenario_version),
        status: run.status,
      },
    ]),
  );
  const byRequirement = new Map();
  for (const scenario of scenarios.rows) {
    const list = byRequirement.get(scenario.requirement_id) || [];
    list.push(scenario);
    byRequirement.set(scenario.requirement_id, list);
  }
  return requirements.map((requirement) => {
    const tests = (byRequirement.get(requirement.id) || []).map((scenario) => ({
      id: scenario.id,
      title: scenario.title,
      definitionVersion: Number(scenario.definition_version),
      status: outcomeForScenario(
        { definitionVersion: Number(scenario.definition_version) },
        requirement.contentVersion,
        runByScenario.get(scenario.id) || null,
      ),
    }));
    return { ...requirement, tests, status: requirementStatus(tests) };
  });
}

export async function listRequirements(projectId, filters = {}) {
  const id = parseUuid(projectId, "Project id");
  const parsed = parseRequirementFilters(filters);
  const project = await getPool().query("SELECT id FROM projects WHERE id = $1", [id]);
  if (project.rowCount === 0) throw new AppError("NOT_FOUND", "Project was not found.", 404);
  if (parsed.epicId) {
    const epic = await getPool().query("SELECT id FROM epics WHERE id = $1 AND project_id = $2", [parsed.epicId, id]);
    if (epic.rowCount === 0) throw new AppError("NOT_FOUND", "Epic was not found.", 404);
  }
  const result = await getPool().query(
    `SELECT r.id, r.epic_id, r.title, r.description, r.acceptance_criteria, r.content_version,
            r.created_at, r.updated_at, e.title AS epic_title, e.project_id
     FROM requirements r
     JOIN epics e ON e.id = r.epic_id
     WHERE e.project_id = $1
       AND ($2::uuid IS NULL OR e.id = $2)
     ORDER BY e.title, r.created_at`,
    [id, parsed.epicId || null],
  );
  const withStatus = await attachStatus(result.rows.map(mapRequirement));
  if (!parsed.status) return withStatus;
  return withStatus.filter((requirement) => requirement.status === parsed.status);
}

export async function getRequirement(projectId, requirementId) {
  const project = parseUuid(projectId, "Project id");
  const requirement = parseUuid(requirementId, "Requirement id");
  const result = await getPool().query(
    `SELECT r.id, r.epic_id, r.title, r.description, r.acceptance_criteria, r.content_version,
            r.created_at, r.updated_at, e.title AS epic_title, e.project_id, e.archived_at AS epic_archived_at
     FROM requirements r
     JOIN epics e ON e.id = r.epic_id
     WHERE r.id = $1 AND e.project_id = $2`,
    [requirement, project],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Requirement was not found.", 404);
  const [withStatus] = await attachStatus([mapRequirement(result.rows[0])]);
  const sprints = await getPool().query(
    `SELECT s.id, s.name, s.status,
            to_char(s.starts_on, 'YYYY-MM-DD') AS starts_on,
            to_char(s.ends_on, 'YYYY-MM-DD') AS ends_on
     FROM sprints s
     JOIN sprint_requirements sr ON sr.sprint_id = s.id
     WHERE sr.requirement_id = $1
     ORDER BY s.starts_on, s.created_at`,
    [requirement],
  );
  return {
    ...withStatus,
    epicArchivedAt: result.rows[0].epic_archived_at ? new Date(result.rows[0].epic_archived_at).toISOString() : null,
    sprints: sprints.rows.map((sprint) => ({
      id: sprint.id,
      name: sprint.name,
      status: sprint.status,
      startsOn: sprint.starts_on,
      endsOn: sprint.ends_on,
    })),
  };
}

export async function createRequirement(projectId, epicId, input) {
  const project = parseUuid(projectId, "Project id");
  const epic = parseUuid(epicId, "Epic id");
  const value = parseRequirementInput(input);
  const createdId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const found = await client.query("SELECT id FROM epics WHERE id = $1 AND project_id = $2", [epic, project]);
    if (found.rowCount === 0) throw new AppError("NOT_FOUND", "Epic was not found.", 404);
    await lockWritableEpic(client, epic);
    const inserted = await client.query(
      `INSERT INTO requirements (epic_id, title, description, acceptance_criteria)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [epic, value.title, value.description, value.acceptanceCriteria],
    );
    return inserted.rows[0].id;
  });
  await touchProject(project);
  return createdId;
}

export async function deleteRequirement(projectId, requirementId) {
  const project = parseUuid(projectId, "Project id");
  const requirement = parseUuid(requirementId, "Requirement id");
  const result = await getPool().query(
    `DELETE FROM requirements r
     USING epics e
     WHERE r.id = $1 AND r.epic_id = e.id AND e.project_id = $2`,
    [requirement, project],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Requirement was not found.", 404);
  await touchProject(project);
}

export async function updateRequirement(projectId, requirementId, input) {
  const project = parseUuid(projectId, "Project id");
  const requirement = parseUuid(requirementId, "Requirement id");
  const value = parseRequirementInput(input);
  const updatedId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const current = await client.query(
      `SELECT r.title, r.description, r.acceptance_criteria, e.id AS epic_id
       FROM requirements r
       JOIN epics e ON e.id = r.epic_id
       WHERE r.id = $1 AND e.project_id = $2
       FOR UPDATE OF r`,
      [requirement, project],
    );
    if (current.rowCount === 0) throw new AppError("NOT_FOUND", "Requirement was not found.", 404);
    await lockWritableEpic(client, current.rows[0].epic_id);
    const row = current.rows[0];
    const changed = row.title !== value.title || row.description !== value.description || row.acceptance_criteria !== value.acceptanceCriteria;
    await client.query(
      `UPDATE requirements
       SET title = $2,
           description = $3,
           acceptance_criteria = $4,
           content_version = content_version + $5,
           updated_at = now()
       WHERE id = $1`,
      [requirement, value.title, value.description, value.acceptanceCriteria, changed ? 1 : 0],
    );
    return requirement;
  });
  await touchProject(project);
  return updatedId;
}
