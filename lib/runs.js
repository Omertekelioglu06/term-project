import { getPool, withTransaction } from "./db.js";
import { AppError } from "./errors.js";
import { lockWritableEpic, lockWritableProject } from "./guards.js";
import { touchProject } from "./invalidate.js";
import { testRunStatus } from "./status.js";
import { parseActualResult, parseResultExplanation, parseStepResult } from "./tracking-validation.js";
import { parseUuid } from "./validation.js";

function mapRun(row, steps) {
  return {
    id: row.id,
    scenarioId: row.scenario_id,
    projectId: row.project_id,
    requirementId: row.requirement_id,
    titleSnapshot: row.title_snapshot,
    status: row.status,
    requirementVersion: Number(row.requirement_version),
    scenarioVersion: Number(row.scenario_version),
    currentRequirementVersion: Number(row.current_requirement_version),
    currentScenarioVersion: Number(row.current_scenario_version),
    startedAt: new Date(row.started_at).toISOString(),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
    updatedAt: new Date(row.updated_at).toISOString(),
    steps,
  };
}

export async function startRun(projectId, scenarioId) {
  const project = parseUuid(projectId, "Proje kimliği");
  const scenario = parseUuid(scenarioId, "Senaryo kimliği");
  const runId = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const source = await client.query(
      `SELECT s.id, s.title, s.definition_version, r.content_version, e.id AS epic_id
       FROM test_scenarios s
       JOIN requirements r ON r.id = s.requirement_id
       JOIN epics e ON e.id = r.epic_id
       WHERE s.id = $1 AND e.project_id = $2
       FOR UPDATE OF s`,
      [scenario, project],
    );
    if (source.rowCount === 0) throw new AppError("NOT_FOUND", "Test senaryosu bulunamadı.", 404);
    await lockWritableEpic(client, source.rows[0].epic_id);
    const steps = await client.query(
      "SELECT position, instruction, expected_result FROM test_steps WHERE scenario_id = $1 ORDER BY position",
      [scenario],
    );
    if (steps.rowCount === 0) {
      throw new AppError("NO_STEPS", "Adımı olmayan test çalıştırılamaz.", 409);
    }
    const row = source.rows[0];
    const run = await client.query(
      `INSERT INTO test_runs (scenario_id, requirement_version, scenario_version, title_snapshot, status)
       VALUES ($1, $2, $3, $4, 'not_run')
       RETURNING id`,
      [scenario, row.content_version, row.definition_version, row.title],
    );
    const runId = run.rows[0].id;
    for (const step of steps.rows) {
      await client.query(
        `INSERT INTO test_run_steps (test_run_id, position, instruction_snapshot, expected_result_snapshot)
         VALUES ($1, $2, $3, $4)`,
        [runId, step.position, step.instruction, step.expected_result],
      );
    }
    return runId;
  });
  await touchProject(project);
  return runId;
}

export async function getRun(projectId, runId) {
  const project = parseUuid(projectId, "Proje kimliği");
  const run = parseUuid(runId, "Çalıştırma kimliği");
  const result = await getPool().query(
    `SELECT tr.id, tr.scenario_id, tr.title_snapshot, tr.status, tr.requirement_version, tr.scenario_version,
            tr.started_at, tr.completed_at, tr.updated_at, s.requirement_id, s.definition_version AS current_scenario_version,
            r.content_version AS current_requirement_version, e.project_id
     FROM test_runs tr
     JOIN test_scenarios s ON s.id = tr.scenario_id
     JOIN requirements r ON r.id = s.requirement_id
     JOIN epics e ON e.id = r.epic_id
     WHERE tr.id = $1 AND e.project_id = $2`,
    [run, project],
  );
  if (result.rowCount === 0) throw new AppError("NOT_FOUND", "Test çalıştırması bulunamadı.", 404);
  const steps = await getPool().query(
    `SELECT id, position, instruction_snapshot, expected_result_snapshot, result, actual_result, result_explanation
     FROM test_run_steps WHERE test_run_id = $1 ORDER BY position`,
    [run],
  );
  return mapRun(
    result.rows[0],
    steps.rows.map((step) => ({
      id: step.id,
      position: Number(step.position),
      instruction: step.instruction_snapshot,
      expectedResult: step.expected_result_snapshot,
      result: step.result,
      actualResult: step.actual_result,
      explanation: step.result_explanation,
    })),
  );
}

export async function saveRunResults(projectId, runId, results) {
  const project = parseUuid(projectId, "Proje kimliği");
  const run = parseUuid(runId, "Çalıştırma kimliği");
  const parsed = results.map((item) => {
    const result = parseStepResult(item.result);
    return {
      stepId: parseUuid(item.stepId, "Adım kimliği"),
      result,
      actualResult: parseActualResult(item.actualResult),
      explanation: parseResultExplanation(item.explanation, result),
    };
  });
  const saved = await withTransaction(async (client) => {
    await lockWritableProject(client, project);
    const found = await client.query(
      `SELECT tr.id, s.id AS scenario_id, s.requirement_id, e.id AS epic_id
       FROM test_runs tr
       JOIN test_scenarios s ON s.id = tr.scenario_id
       JOIN requirements r ON r.id = s.requirement_id
       JOIN epics e ON e.id = r.epic_id
       WHERE tr.id = $1 AND e.project_id = $2
       FOR UPDATE OF tr`,
      [run, project],
    );
    if (found.rowCount === 0) throw new AppError("NOT_FOUND", "Test çalıştırması bulunamadı.", 404);
    await lockWritableEpic(client, found.rows[0].epic_id);
    const steps = await client.query("SELECT id FROM test_run_steps WHERE test_run_id = $1 ORDER BY position FOR UPDATE", [run]);
    const incoming = new Map(parsed.map((item) => [item.stepId, item]));
    if (incoming.size !== steps.rowCount || steps.rows.some((step) => !incoming.has(step.id))) {
      throw new AppError("VALIDATION", "Çalıştırmadaki her adım için bir sonuç gönderilmelidir.", 400);
    }
    for (const step of steps.rows) {
      const item = incoming.get(step.id);
      await client.query(
        "UPDATE test_run_steps SET result = $2, actual_result = $3, result_explanation = $4 WHERE id = $1",
        [step.id, item.result, item.actualResult, item.explanation],
      );
    }
    const status = testRunStatus(steps.rows.map((step) => ({ result: incoming.get(step.id).result })));
    await client.query(
      `UPDATE test_runs
       SET status = $2,
           updated_at = now(),
           completed_at = CASE
             WHEN $2 IN ('passed', 'failed') THEN COALESCE(completed_at, now())
             ELSE NULL
           END
       WHERE id = $1`,
      [run, status],
    );
    return { runId: run, scenarioId: found.rows[0].scenario_id, requirementId: found.rows[0].requirement_id, status };
  });
  await touchProject(project);
  return saved;
}
