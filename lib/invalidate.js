import { invalidateCache, projectSummaryKey, sprintBoardKey } from "./cache.js";
import { getPool } from "./db.js";

export async function touchProject(projectId) {
  try {
    const sprints = await getPool().query("SELECT id FROM sprints WHERE project_id = $1", [projectId]);
    await invalidateCache([
      projectSummaryKey(projectId),
      ...sprints.rows.map((row) => sprintBoardKey(row.id)),
    ]);
  } catch {
    // A committed PostgreSQL write stands even when Redis cannot be cleared.
  }
}
