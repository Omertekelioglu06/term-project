import { getPool, withTransaction } from "./db.js";
import { AppError } from "./errors.js";
import { lockWritableEpic, lockWritableProject } from "./guards.js";
import { touchProject } from "./invalidate.js";
import { parseDirection, parseScenarioTitle, parseStepInput } from "./tracking-validation.js";
import { parseUuid } from "./validation.js";

function mapStep(row) {
  return {
    id: row.id,
    position: Number(row.position),
    instruction: row.instruction,
    expectedResult: row.expected_result,
  };
}

async function lockScenario(client, projectId, scenarioId) {
  const scenario = await client.query(
    `SELECT s.id, s.requirement_id, s.title, s.precondition, s.definition_version, e.id AS epic_id, e.project_id, r.content_version
     FROM test_scenarios s
     JOIN requirements r ON r.id = s.requirement_id
     JOIN epics e ON e.id = r.epic_id
     WHERE s.id = $1 AND e.project_id = $2
     FOR UPDATE OF s`,
    [scenarioId, projectId],
  );
  if (scenario.rowCount === 0) throw new AppError("NOT_FOUND", "Test scenario was not found.", 404);
  await lockWritableProject(client, projectId);
  await lockWritableEpic(client, scenario.rows[0].epic_id);
  return scenario.rows[0];
}

async function renumber(client, scenarioId, orderedIds) {
  await client.query("UPDATE test_steps SET position = position + 10000 WHERE scenario_id = $1", [scenarioId]);
  for (let index = 0; index < orderedIds.length; index += 1) {
    const updated = await client.query(
      "UPDATE test_steps SET position = $1 WHERE id = $2 AND scenario_id = $3",
      [index + 1, orderedIds[index], scenarioId],
    );
    if (updated.rowCount === 0) throw new AppError("NOT_FOUND", "Test step was not found.", 404);
  }
  await client.query(
    "UPDATE test_scenarios SET definition_version = definition_version + 1, updated_at = now() WHERE id = $1",
    [scenarioId],
  );
}

export async function getScenario(projectId, scenarioId) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const result = await getPool().query(
    `SELECT s.id, s.requirement_id, s.title, s.precondition, s.definition_version, s.created_at,
            r.title AS requirement_title, r.content_version, e.project_id, e.title AS epic_title, e.archived_at AS epic_archived_at
     FROM test_scenarios s
     JOIN requirements r ON r.id = s.requirement_id
     JOIN epics e ON e.id = r.epic_id
     WHERE s.id = $1 AND e.project_id = $2`,
    [scenario, project],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Test scenario was not found.", 404);
  const row = result.rows[0];
  const steps = await getPool().query(
    `SELECT id, position, instruction, expected_result
     FROM test_steps WHERE scenario_id = $1 ORDER BY position`,
    [scenario],
  );
  const runs = await getPool().query(
    `SELECT id, status, started_at, requirement_version, scenario_version, title_snapshot
     FROM test_runs WHERE scenario_id = $1 ORDER BY started_at DESC`,
    [scenario],
  );
  return {
    id: row.id,
    projectId: row.project_id,
    requirementId: row.requirement_id,
    requirementTitle: row.requirement_title,
    epicTitle: row.epic_title,
    epicArchivedAt: row.epic_archived_at ? new Date(row.epic_archived_at).toISOString() : null,
    title: row.title,
    precondition: row.precondition,
    definitionVersion: Number(row.definition_version),
    requirementVersion: Number(row.content_version),
    createdAt: new Date(row.created_at).toISOString(),
    steps: steps.rows.map(mapStep),
    runs: runs.rows.map((run) => ({
      id: run.id,
      status: run.status,
      startedAt: new Date(run.started_at).toISOString(),
      requirementVersion: Number(run.requirement_version),
      scenarioVersion: Number(run.scenario_version),
      titleSnapshot: run.title_snapshot,
    })),
  };
}

export async function createScenario(projectId, requirementId, input) {
  const project = parseUuid(projectId, "Project id");
  const requirement = parseUuid(requirementId, "Requirement id");
  const value = parseScenarioTitle(input);
  const createdId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const found = await client.query(
      `SELECT r.id, e.id AS epic_id FROM requirements r
       JOIN epics e ON e.id = r.epic_id
       WHERE r.id = $1 AND e.project_id = $2`,
      [requirement, project],
    );
    if (found.rowCount === 0) throw new AppError("NOT_FOUND", "Requirement was not found.", 404);
    await lockWritableEpic(client, found.rows[0].epic_id);
    const inserted = await client.query(
      "INSERT INTO test_scenarios (requirement_id, title, precondition) VALUES ($1, $2, $3) RETURNING id",
      [requirement, value.title, value.precondition],
    );
    return inserted.rows[0].id;
  });
  await touchProject(project);
  return createdId;
}

export async function deleteScenario(projectId, scenarioId) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const current = await getScenario(project, scenario);
  const result = await getPool().query(
    `DELETE FROM test_scenarios s
     USING requirements r, epics e
     WHERE s.id = $1 AND s.requirement_id = r.id AND r.epic_id = e.id AND e.project_id = $2`,
    [scenario, project],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Test scenario was not found.", 404);
  await touchProject(project);
  return current.requirementId;
}

export async function updateScenario(projectId, scenarioId, input) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const value = parseScenarioTitle(input);
  const updatedId = await withTransaction(async (client) => {
    const current = await lockScenario(client, project, scenario);
    const changed = current.title !== value.title || current.precondition !== value.precondition;
    await client.query(
      `UPDATE test_scenarios
       SET title = $2, precondition = $3, definition_version = definition_version + $4, updated_at = now()
       WHERE id = $1`,
      [scenario, value.title, value.precondition, changed ? 1 : 0],
    );
    return scenario;
  });
  await touchProject(project);
  return updatedId;
}

export async function addStep(projectId, scenarioId, input) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const value = parseStepInput(input);
  const savedId = await withTransaction(async (client) => {
    await lockScenario(client, project, scenario);
    const position = await client.query("SELECT COALESCE(MAX(position), 0) + 1 AS position FROM test_steps WHERE scenario_id = $1", [scenario]);
    await client.query(
      `INSERT INTO test_steps (scenario_id, position, instruction, expected_result)
       VALUES ($1, $2, $3, $4)`,
      [scenario, position.rows[0].position, value.instruction, value.expectedResult],
    );
    await client.query(
      "UPDATE test_scenarios SET definition_version = definition_version + 1, updated_at = now() WHERE id = $1",
      [scenario],
    );
    return scenario;
  });
  await touchProject(project);
  return savedId;
}

export async function updateStep(projectId, scenarioId, stepId, input) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const step = parseUuid(stepId, "Step id");
  const value = parseStepInput(input);
  const savedId = await withTransaction(async (client) => {
    await lockScenario(client, project, scenario);
    const current = await client.query(
      "SELECT instruction, expected_result FROM test_steps WHERE id = $1 AND scenario_id = $2 FOR UPDATE",
      [step, scenario],
    );
    if (current.rowCount === 0) throw new AppError("NOT_FOUND", "Test step was not found.", 404);
    const row = current.rows[0];
    const changed = row.instruction !== value.instruction || row.expected_result !== value.expectedResult;
    await client.query(
      "UPDATE test_steps SET instruction = $2, expected_result = $3 WHERE id = $1",
      [step, value.instruction, value.expectedResult],
    );
    if (changed) {
      await client.query(
        "UPDATE test_scenarios SET definition_version = definition_version + 1, updated_at = now() WHERE id = $1",
        [scenario],
      );
    }
    return scenario;
  });
  await touchProject(project);
  return savedId;
}

export async function deleteStep(projectId, scenarioId, stepId) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const step = parseUuid(stepId, "Step id");
  const savedId = await withTransaction(async (client) => {
    await lockScenario(client, project, scenario);
    const removed = await client.query("DELETE FROM test_steps WHERE id = $1 AND scenario_id = $2", [step, scenario]);
    if (removed.rowCount === 0) throw new AppError("NOT_FOUND", "Test step was not found.", 404);
    const remaining = await client.query("SELECT id FROM test_steps WHERE scenario_id = $1 ORDER BY position", [scenario]);
    await renumber(client, scenario, remaining.rows.map((row) => row.id));
    return scenario;
  });
  await touchProject(project);
  return savedId;
}

export async function moveStep(projectId, scenarioId, stepId, directionInput) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const step = parseUuid(stepId, "Step id");
  const direction = parseDirection(directionInput);
  const savedId = await withTransaction(async (client) => {
    await lockScenario(client, project, scenario);
    const steps = await client.query("SELECT id FROM test_steps WHERE scenario_id = $1 ORDER BY position FOR UPDATE", [scenario]);
    const ids = steps.rows.map((row) => row.id);
    const index = ids.indexOf(step);
    if (index === -1) throw new AppError("NOT_FOUND", "Test step was not found.", 404);
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= ids.length) return scenario;
    const next = ids.slice();
    [next[index], next[target]] = [next[target], next[index]];
    await renumber(client, scenario, next);
    return scenario;
  });
  await touchProject(project);
  return savedId;
}

export async function copyScenario(projectId, scenarioId) {
  const project = parseUuid(projectId, "Project id");
  const scenario = parseUuid(scenarioId, "Scenario id");
  const copyId = await withTransaction(async (client) => {
    const source = await lockScenario(client, project, scenario);
    const steps = await client.query(
      "SELECT instruction, expected_result FROM test_steps WHERE scenario_id = $1 ORDER BY position",
      [scenario],
    );
    let title = `${source.title} (kopya)`;
    if (title.length > 120) title = `${source.title.slice(0, 110).trimEnd()} (kopya)`;
    const inserted = await client.query(
      "INSERT INTO test_scenarios (requirement_id, title, precondition) VALUES ($1, $2, $3) RETURNING id",
      [source.requirement_id, title, source.precondition],
    );
    const copyId = inserted.rows[0].id;
    for (let index = 0; index < steps.rows.length; index += 1) {
      const step = steps.rows[index];
      await client.query(
        `INSERT INTO test_steps (scenario_id, position, instruction, expected_result)
         VALUES ($1, $2, $3, $4)`,
        [copyId, index + 1, step.instruction, step.expected_result],
      );
    }
    return copyId;
  });
  await touchProject(project);
  return copyId;
}
