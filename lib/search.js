import { getPool } from "./db.js";

export async function searchRecords(query) {
  const text = String(query ?? "").trim();
  if (!text) return [];
  const like = `%${text}%`;
  const result = await getPool().query(
    `SELECT 'project' AS kind, p.id, p.id AS project_id, p.name AS title, p.description AS detail
     FROM projects p
     WHERE p.name ILIKE $1 OR p.description ILIKE $1
     UNION ALL
     SELECT 'epic', e.id, e.project_id, e.title, e.description
     FROM epics e
     WHERE e.title ILIKE $1 OR e.description ILIKE $1
     UNION ALL
     SELECT 'requirement', r.id, e.project_id, r.title, r.description
     FROM requirements r
     JOIN epics e ON e.id = r.epic_id
     WHERE r.title ILIKE $1 OR r.description ILIKE $1 OR r.acceptance_criteria ILIKE $1
     UNION ALL
     SELECT 'test', s.id, e.project_id, s.title, s.precondition
     FROM test_scenarios s
     JOIN requirements r ON r.id = s.requirement_id
     JOIN epics e ON e.id = r.epic_id
     WHERE s.title ILIKE $1 OR s.precondition ILIKE $1
     UNION ALL
     SELECT 'sprint', sp.id, sp.project_id, sp.name, sp.goal
     FROM sprints sp
     WHERE sp.name ILIKE $1 OR sp.goal ILIKE $1
     ORDER BY title
     LIMIT 40`,
    [like],
  );
  return result.rows.map((row) => ({
    kind: row.kind,
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    detail: row.detail || "",
    href: hrefFor(row),
  }));
}

function hrefFor(row) {
  if (row.kind === "project") return `/projects/${row.id}`;
  if (row.kind === "epic") return `/projects/${row.project_id}#epics`;
  if (row.kind === "requirement") return `/projects/${row.project_id}/requirements/${row.id}`;
  if (row.kind === "test") return `/projects/${row.project_id}/scenarios/${row.id}`;
  return `/projects/${row.project_id}/sprints/${row.id}`;
}
