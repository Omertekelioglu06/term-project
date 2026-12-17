import { AppError } from "./errors.js";

export const PRIORITIES = Object.freeze(["critical", "high", "medium", "low"]);

export const PRIORITY_LABELS = Object.freeze({
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
  critical: "Kritik",
});

const NAME_MAX = 120;
const TEXT_MAX = 4000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function priorityLabel(priority) {
  return PRIORITY_LABELS[priority] ?? priority;
}

export function priorityRank(priority) {
  const index = PRIORITIES.indexOf(priority);
  return index === -1 ? PRIORITIES.length : index;
}

export function parseUuid(value, label = "Kimlik") {
  const text = String(value ?? "").trim().toLowerCase();
  if (!UUID_RE.test(text)) {
    throw new AppError("INVALID_ID", `${label} geçerli bir UUID olmalıdır.`, 400);
  }
  return text;
}

function cleanText(value) {
  return String(value ?? "").trim();
}

function reject(details) {
  throw new AppError("VALIDATION", Object.values(details).join(" "), 400, details);
}

export function parseProjectInput(input) {
  const name = cleanText(input?.name);
  const description = cleanText(input?.description);
  const details = {};
  if (!name) details.name = "Proje adı zorunludur.";
  else if (name.length > NAME_MAX) details.name = `Proje adı en fazla ${NAME_MAX} karakter olabilir.`;
  if (description.length > TEXT_MAX) {
    details.description = `Açıklama en fazla ${TEXT_MAX} karakter olabilir.`;
  }
  if (Object.keys(details).length > 0) reject(details);
  return { name, description };
}

export function parseArchivedFlag(value) {
  if (value === true || value === "true" || value === "1") return true;
  if (value === false || value === "false" || value === "0") return false;
  throw new AppError("VALIDATION", "Arşiv bilgisi true veya false olmalıdır.", 400, {
    archived: "Arşiv bilgisi true veya false olmalıdır.",
  });
}

export function parseEpicInput(input, { defaultPriority = false } = {}) {
  const title = cleanText(input?.title);
  const description = cleanText(input?.description);
  const details = {};
  if (!title) details.title = "Epic başlığı zorunludur.";
  else if (title.length > NAME_MAX) details.title = `Epic başlığı en fazla ${NAME_MAX} karakter olabilir.`;
  if (description.length > TEXT_MAX) {
    details.description = `Açıklama en fazla ${TEXT_MAX} karakter olabilir.`;
  }

  const rawPriority = cleanText(input?.priority);
  const priorityMissing = input?.priority === undefined || input?.priority === null || rawPriority === "";
  let priority = "medium";
  if (priorityMissing && defaultPriority) {
    priority = "medium";
  } else if (priorityMissing) {
    details.priority = "Öncelik seçilmelidir.";
  } else if (!PRIORITIES.includes(rawPriority)) {
    details.priority = "Öncelik düşük, orta, yüksek veya kritik olmalıdır.";
  } else {
    priority = rawPriority;
  }

  if (Object.keys(details).length > 0) reject(details);
  return { title, description, priority };
}

export function normalizeProjectView(view) {
  if (view === undefined || view === null || view === "" || view === "active") return "active";
  if (view === "archived" || view === "all") return view;
  throw new AppError("INVALID_VIEW", "Görünüm active, archived veya all olmalıdır.", 400);
}

export function compareEpics(a, b) {
  const byPriority = priorityRank(a.priority) - priorityRank(b.priority);
  if (byPriority !== 0) return byPriority;
  if (a.createdAt === b.createdAt) return 0;
  return a.createdAt < b.createdAt ? -1 : 1;
}
