import { AppError } from "./errors.js";
import { REQUIREMENT_STATUS_FILTERS, SPRINT_STATUSES, STEP_RESULTS } from "./labels.js";
import { parseUuid } from "./validation.js";

const TITLE_MAX = 120;
const TEXT_MAX = 4000;
const STEP_MAX = 2000;

function clean(value) {
  return String(value ?? "").trim();
}

function reject(details) {
  throw new AppError("VALIDATION", Object.values(details).join(" "), 400, details);
}

function bounded(value, max, label, details, key, { required = false } = {}) {
  const text = clean(value);
  if (required && !text) details[key] = `${label} zorunludur.`;
  else if (text.length > max) details[key] = `${label} en fazla ${max} karakter olabilir.`;
  return text;
}

export function parseRequirementInput(input) {
  const details = {};
  const title = bounded(input?.title, TITLE_MAX, "Gereksinim başlığı", details, "title", { required: true });
  const description = bounded(input?.description, TEXT_MAX, "Açıklama", details, "description");
  const acceptanceCriteria = bounded(input?.acceptanceCriteria ?? input?.acceptance_criteria, TEXT_MAX, "Kabul kriterleri", details, "acceptanceCriteria");
  if (Object.keys(details).length > 0) reject(details);
  return { title, description, acceptanceCriteria };
}

export function parseScenarioTitle(input) {
  const details = {};
  const title = bounded(input?.title, TITLE_MAX, "Senaryo başlığı", details, "title", { required: true });
  const precondition = bounded(input?.precondition, TEXT_MAX, "Ön koşul", details, "precondition");
  if (Object.keys(details).length > 0) reject(details);
  return { title, precondition };
}

export function parseStepInput(input) {
  const details = {};
  const instruction = bounded(input?.instruction, STEP_MAX, "Adım", details, "instruction", { required: true });
  const expectedResult = bounded(input?.expectedResult ?? input?.expected_result, STEP_MAX, "Beklenen sonuç", details, "expectedResult", { required: true });
  if (Object.keys(details).length > 0) reject(details);
  return { instruction, expectedResult };
}

function parseDate(value, key, label, details) {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    details[key] = `${label} YYYY-MM-DD biçiminde olmalıdır.`;
    return "";
  }
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    details[key] = `${label} geçerli bir tarih olmalıdır.`;
  }
  return text;
}

export function parseSprintInput(input) {
  const details = {};
  const name = bounded(input?.name, TITLE_MAX, "Sprint adı", details, "name", { required: true });
  const goal = bounded(input?.goal, TEXT_MAX, "Hedef", details, "goal");
  const startsOn = parseDate(input?.startsOn ?? input?.starts_on, "startsOn", "Başlangıç tarihi", details);
  const endsOn = parseDate(input?.endsOn ?? input?.ends_on, "endsOn", "Bitiş tarihi", details);
  const status = clean(input?.status || "planned");
  if (!SPRINT_STATUSES.includes(status)) details.status = "Sprint durumu Planned, Active veya Completed olmalıdır.";
  if (startsOn && endsOn && endsOn < startsOn) details.endsOn = "Bitiş tarihi başlangıçtan önce olamaz.";
  if (Object.keys(details).length > 0) reject(details);
  return { name, goal, startsOn, endsOn, status };
}

export function parseStepResult(value) {
  const result = clean(value);
  if (!STEP_RESULTS.includes(result)) {
    throw new AppError("VALIDATION", "Adım sonucu Not Run, Passed veya Failed olmalıdır.", 400, {
      result: "Adım sonucu Not Run, Passed veya Failed olmalıdır.",
    });
  }
  return result;
}

export function parseActualResult(value) {
  const text = clean(value);
  if (text.length > TEXT_MAX) {
    throw new AppError("VALIDATION", "Gerçekleşen sonuç en fazla 4000 karakter olabilir.", 400);
  }
  return text;
}

export function parseResultExplanation(value, result) {
  const text = clean(value);
  if (text.length > TEXT_MAX) {
    throw new AppError("VALIDATION", "Açıklama en fazla 4000 karakter olabilir.", 400, {
      explanation: "Açıklama en fazla 4000 karakter olabilir.",
    });
  }
  if ((result === "passed" || result === "failed") && !text) {
    throw new AppError("VALIDATION", "Passed veya Failed sonucu için nedenini yazın.", 400, {
      explanation: "Passed veya Failed sonucu için nedenini yazın.",
    });
  }
  return text;
}

export function parseRequirementFilters(input) {
  const status = clean(input?.status);
  if (status && !REQUIREMENT_STATUS_FILTERS.includes(status)) {
    throw new AppError("INVALID_FILTER", "Durum filtresi verified, failed veya waiting_for_tests olmalıdır.", 400);
  }
  const epic = clean(input?.epic);
  return { status, epicId: epic ? parseUuid(epic, "Epic kimliği") : "" };
}

export function parseDirection(value) {
  const direction = clean(value);
  if (direction !== "up" && direction !== "down") {
    throw new AppError("VALIDATION", "Sıralama yönü up veya down olmalıdır.", 400);
  }
  return direction;
}
