import { AppError } from "./errors.js";

export const PRIORITIES = Object.freeze(["critical", "high", "medium", "low"]);

export const PRIORITY_LABELS = Object.freeze({
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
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

export function parseUuid(value, label = "Id") {
  const text = String(value ?? "").trim().toLowerCase();
  if (!UUID_RE.test(text)) {
    throw new AppError("INVALID_ID", `${label} must be a valid UUID.`, 400);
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
  if (!name) details.name = "Project name is required.";
  else if (name.length > NAME_MAX) details.name = `Project name can be at most ${NAME_MAX} characters.`;
  if (description.length > TEXT_MAX) {
    details.description = `Description can be at most ${TEXT_MAX} characters.`;
  }
  if (Object.keys(details).length > 0) reject(details);
  return { name, description };
}

export function parseArchivedFlag(value) {
  if (value === true || value === "true" || value === "1") return true;
  if (value === false || value === "false" || value === "0") return false;
  throw new AppError("VALIDATION", "Archive must be true or false.", 400, {
    archived: "Archive must be true or false.",
  });
}

export function parseEpicInput(input, { defaultPriority = false } = {}) {
  const title = cleanText(input?.title);
  const description = cleanText(input?.description);
  const details = {};
  if (!title) details.title = "Epic title is required.";
  else if (title.length > NAME_MAX) details.title = `Epic title can be at most ${NAME_MAX} characters.`;
  if (description.length > TEXT_MAX) {
    details.description = `Description can be at most ${TEXT_MAX} characters.`;
  }

  const rawPriority = cleanText(input?.priority);
  const priorityMissing = input?.priority === undefined || input?.priority === null || rawPriority === "";
  let priority = "medium";
  if (priorityMissing && defaultPriority) {
    priority = "medium";
  } else if (priorityMissing) {
    details.priority = "Priority is required.";
  } else if (!PRIORITIES.includes(rawPriority)) {
    details.priority = "Priority must be low, medium, high, or critical.";
  } else {
    priority = rawPriority;
  }

  if (Object.keys(details).length > 0) reject(details);
  return { title, description, priority };
}

export function normalizeProjectView(view) {
  if (view === undefined || view === null || view === "" || view === "active") return "active";
  if (view === "archived" || view === "all") return view;
  throw new AppError("INVALID_VIEW", "View must be active, archived, or all.", 400);
}

export function compareEpics(a, b) {
  const byPriority = priorityRank(a.priority) - priorityRank(b.priority);
  if (byPriority !== 0) return byPriority;
  if (a.createdAt === b.createdAt) return 0;
  return a.createdAt < b.createdAt ? -1 : 1;
}
