// Latest started run is the only current result. Older runs stay in history.
// A run counts only when its stored requirement and scenario versions still
// match the current records. After either version changes, the old result
// (pass or fail) is not current; the test waits for a new run.
// A run with no steps is Not Run. Vacuous "all passed" must not become Passed.

export function testRunStatus(steps) {
  const list = Array.isArray(steps) ? steps : [];
  if (list.length === 0) return "not_run";
  if (list.some((step) => step?.result === "failed")) return "failed";
  if (list.every((step) => step?.result === "passed")) return "passed";
  if (list.every((step) => step?.result === "not_run" || step?.result == null)) return "not_run";
  return "in_progress";
}

export function outcomeForScenario(scenario, requirementVersion, latestRun) {
  if (!latestRun) return "waiting";
  if (latestRun.scenarioVersion !== scenario.definitionVersion) return "waiting";
  if (latestRun.requirementVersion !== requirementVersion) return "waiting";
  if (latestRun.status === "failed") return "failed";
  if (latestRun.status === "passed") return "passed";
  return "waiting";
}

export function requirementStatus(tests) {
  const list = Array.isArray(tests) ? tests : [];
  if (list.length === 0) return "waiting_for_tests";
  if (list.some((test) => test?.status === "failed")) return "failed";
  if (list.every((test) => test?.status === "passed")) return "verified";
  return "waiting_for_tests";
}

export function summarizeTests(tests) {
  const list = Array.isArray(tests) ? tests : [];
  return {
    total: list.length,
    passed: list.filter((test) => test.status === "passed").length,
    failed: list.filter((test) => test.status === "failed").length,
    waiting: list.filter((test) => test.status !== "passed" && test.status !== "failed").length,
  };
}
