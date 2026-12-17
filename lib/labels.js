export const STATUS_LABELS = Object.freeze({
  not_run: "Not Run",
  in_progress: "In Progress",
  passed: "Passed",
  failed: "Failed",
  verified: "Verified",
  waiting_for_tests: "Waiting for tests",
  waiting: "Waiting for tests",
  planned: "Planned",
  active: "Active",
  completed: "Completed",
});

export const SPRINT_STATUSES = Object.freeze(["planned", "active", "completed"]);
export const STEP_RESULTS = Object.freeze(["not_run", "passed", "failed"]);
export const REQUIREMENT_STATUS_FILTERS = Object.freeze(["verified", "failed", "waiting_for_tests"]);
