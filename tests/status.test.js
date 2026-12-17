import assert from "node:assert/strict";
import { test } from "node:test";
import { requirementStatus, testRunStatus } from "../lib/status.js";

test("a failed step fails the test and any failed test fails the requirement", () => {
  assert.equal(testRunStatus([{ result: "passed" }, { result: "failed" }]), "failed");
  assert.equal(
    requirementStatus([
      { status: "passed" },
      { status: "failed" },
    ]),
    "failed",
  );
});

test("all passed steps verify the requirement", () => {
  assert.equal(testRunStatus([{ result: "passed" }, { result: "passed" }]), "passed");
  assert.equal(requirementStatus([{ status: "passed" }, { status: "passed" }]), "verified");
});

test("unfinished results do not verify a requirement", () => {
  assert.equal(testRunStatus([]), "not_run");
  assert.equal(testRunStatus([{ result: "not_run" }, { result: "not_run" }]), "not_run");
  assert.equal(testRunStatus([{ result: "passed" }, { result: "not_run" }]), "in_progress");
  assert.equal(requirementStatus([]), "waiting_for_tests");
  assert.equal(
    requirementStatus([
      { status: "passed" },
      { status: "in_progress" },
    ]),
    "waiting_for_tests",
  );
});

test("a new or stale run does not keep an old pass current", async () => {
  const { outcomeForScenario } = await import("../lib/status.js");
  const scenario = { definitionVersion: 2 };
  assert.equal(outcomeForScenario(scenario, 1, null), "waiting");
  assert.equal(
    outcomeForScenario(scenario, 1, { status: "passed", scenarioVersion: 1, requirementVersion: 1 }),
    "waiting",
  );
  assert.equal(
    outcomeForScenario(scenario, 2, { status: "passed", scenarioVersion: 2, requirementVersion: 1 }),
    "waiting",
  );
  assert.equal(
    outcomeForScenario(scenario, 1, { status: "not_run", scenarioVersion: 2, requirementVersion: 1 }),
    "waiting",
  );
  assert.equal(
    outcomeForScenario(scenario, 1, { status: "passed", scenarioVersion: 2, requirementVersion: 1 }),
    "passed",
  );
});
