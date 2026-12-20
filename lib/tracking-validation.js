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
  if (required && !text) details[key] = `${label} is required.`;
  else if (text.length > max) details[key] = `${label} can be at most ${max} characters.`;
  return text;
}

export function parseRequirementInput(input) {
  const details = {};
  const title = bounded(input?.title, TITLE_MAX, "Requirement title", details, "title", { required: true });
  const description = bounded(input?.description, TEXT_MAX, "Description", details, "description");
  const acceptanceCriteria = bounded(input?.acceptanceCriteria ?? input?.acceptance_criteria, TEXT_MAX, "Acceptance criteria", details, "acceptanceCriteria");
  if (Object.keys(details).length > 0) reject(details);
  return { title, description, acceptanceCriteria };
}

export function parseScenarioTitle(input) {
  const details = {};
  const title = bounded(input?.title, TITLE_MAX, "Scenario title", details, "title", { required: true });
  const precondition = bounded(input?.precondition, TEXT_MAX, "Precondition", details, "precondition");
  if (Object.keys(details).length > 0) reject(details);
  return { title, precondition };
}

export function parseStepInput(input) {
  const details = {};
  const instruction = bounded(input?.instruction, STEP_MAX, "Step", details, "instruction", { required: true });
  const expectedResult = bounded(input?.expectedResult ?? input?.expected_result, STEP_MAX, "Expected result", details, "expectedResult", { required: true });
  if (Object.keys(details).length > 0) reject(details);
  return { instruction, expectedResult };
}

function parseDate(value, key, label, details) {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    details[key] = `${label} must use YYYY-MM-DD.`;
    return "";
  }
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    details[key] = `${label} must be a valid date.`;
  }
  return text;
}

export function parseSprintInput(input) {
  const details = {};
  const name = bounded(input?.name, TITLE_MAX, "Sprint name", details, "name", { required: true });
  const goal = bounded(input?.goal, TEXT_MAX, "Goal", details, "goal");
  const startsOn = parseDate(input?.startsOn ?? input?.starts_on, "startsOn", "Start date", details);
  const endsOn = parseDate(input?.endsOn ?? input?.ends_on, "endsOn", "End date", details);
  const status = clean(input?.status || "planned");
  if (!SPRINT_STATUSES.includes(status)) details.status = "Sprint status must be Planned, Active, or Completed.";
  if (startsOn && endsOn && endsOn < startsOn) details.endsOn = "End date cannot be before the start date.";
  if (Object.keys(details).length > 0) reject(details);
  return { name, goal, startsOn, endsOn, status };
}

export function parseStepResult(value) {
  const result = clean(value);
  if (!STEP_RESULTS.includes(result)) {
    throw new AppError("VALIDATION", "Step result must be Not Run, Passed, or Failed.", 400, {
      result: "Step result must be Not Run, Passed, or Failed.",
    });
  }
  return result;
}

export function parseActualResult(value) {
  const text = clean(value);
  if (text.length > TEXT_MAX) {
    throw new AppError("VALIDATION", "Actual result can be at most 4000 characters.", 400);
  }
  return text;
}

export function parseResultExplanation(value, result) {
  const text = clean(value);
  if (text.length > TEXT_MAX) {
    throw new AppError("VALIDATION", "Description can be at most 4000 characters.", 400, {
      explanation: "Description can be at most 4000 characters.",
    });
  }
  if ((result === "passed" || result === "failed") && !text) {
    throw new AppError("VALIDATION", "Write why the result is Passed or Failed.", 400, {
      explanation: "Write why the result is Passed or Failed.",
    });
  }
  return text;
}

export function parseRequirementFilters(input) {
  const status = clean(input?.status);
  if (status && !REQUIREMENT_STATUS_FILTERS.includes(status)) {
    throw new AppError("INVALID_FILTER", "Status filter must be verified, failed, or waiting_for_tests.", 400);
  }
  const epic = clean(input?.epic);
  return { status, epicId: epic ? parseUuid(epic, "Epic id") : "" };
}

export function parseDirection(value) {
  const direction = clean(value);
  if (direction !== "up" && direction !== "down") {
    throw new AppError("VALIDATION", "Sort direction must be up or down.", 400);
  }
  return direction;
}
