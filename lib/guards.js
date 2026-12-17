import { AppError } from "./errors.js";

export async function lockWritableProject(client, projectId) {
  const project = await client.query("SELECT id, archived_at FROM projects WHERE id = $1 FOR UPDATE", [projectId]);
  if (project.rowCount === 0) throw new AppError("NOT_FOUND", "Proje bulunamadı.", 404);
  if (project.rows[0].archived_at) {
    throw new AppError(
      "PROJECT_ARCHIVED",
      "Arşivlenmiş projede bu kayıt değiştirilemez. Önce projeyi arşivden çıkarın.",
      409,
    );
  }
  return project.rows[0];
}

export async function lockWritableEpic(client, epicId) {
  const epic = await client.query("SELECT id, project_id, archived_at FROM epics WHERE id = $1 FOR UPDATE", [epicId]);
  if (epic.rowCount === 0) throw new AppError("NOT_FOUND", "Epic bulunamadı.", 404);
  if (epic.rows[0].archived_at) {
    throw new AppError(
      "EPIC_ARCHIVED",
      "Arşivlenmiş epic altında gereksinim ve test değiştirilemez. Epic başlığı düzenlenebilir.",
      409,
    );
  }
  return epic.rows[0];
}
