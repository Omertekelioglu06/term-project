import assert from "node:assert/strict";
import { test } from "node:test";
import { parseResultExplanation } from "../lib/tracking-validation.js";
import {
  compareEpics,
  normalizeProjectView,
  parseArchivedFlag,
  parseEpicInput,
  parseProjectInput,
  parseUuid,
} from "../lib/validation.js";

test("project name is required and trimmed", () => {
  assert.throws(() => parseProjectInput({ name: "   " }), (error) => error.code === "VALIDATION");
  assert.deepEqual(parseProjectInput({ name: "  Alfa  ", description: "  not  " }), {
    name: "Alfa",
    description: "not",
  });
});

test("project name and description length limits", () => {
  assert.throws(() => parseProjectInput({ name: "a".repeat(121) }), (error) => error.details.name.includes("120"));
  assert.throws(() => parseProjectInput({ name: "Alfa", description: "a".repeat(4001) }), (error) =>
    error.details.description.includes("4000"),
  );
});

test("epic priority is explicit unless create default is requested", () => {
  assert.throws(() => parseEpicInput({ title: "Giriş" }), (error) => {
    assert.equal(error.details.priority, "Priority is required.");
    return true;
  });
  assert.equal(parseEpicInput({ title: "Giriş" }, { defaultPriority: true }).priority, "medium");
  assert.equal(parseEpicInput({ title: "Giriş", priority: "critical" }).priority, "critical");
  assert.throws(() => parseEpicInput({ title: "Giriş", priority: "urgent" }), (error) => error.code === "VALIDATION");
});

test("archived flag accepts only booleans", () => {
  assert.equal(parseArchivedFlag("true"), true);
  assert.equal(parseArchivedFlag(false), false);
  assert.throws(() => parseArchivedFlag("yes"), (error) => error.code === "VALIDATION");
});

test("passed and failed results require a reason", () => {
  assert.equal(parseResultExplanation("  Red beklenen sonuçtu.  ", "passed"), "Red beklenen sonuçtu.");
  assert.equal(parseResultExplanation("  ", "not_run"), "");
  assert.throws(() => parseResultExplanation("", "failed"), (error) => error.details.explanation.includes("Passed or Failed"));
  assert.throws(() => parseResultExplanation("a".repeat(4001), "passed"), (error) => error.details.explanation.includes("4000"));
});

test("uuid and project view are validated", () => {
  assert.equal(parseUuid("AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE"), "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
  assert.throws(() => parseUuid("not-an-id"), (error) => error.code === "INVALID_ID");
  assert.equal(normalizeProjectView(undefined), "active");
  assert.equal(normalizeProjectView("archived"), "archived");
  assert.throws(() => normalizeProjectView("deleted"), (error) => error.code === "INVALID_VIEW");
});

test("epics sort by priority then creation time", () => {
  const epics = [
    { priority: "low", createdAt: "2026-01-01T00:00:00.000Z" },
    { priority: "critical", createdAt: "2026-02-01T00:00:00.000Z" },
    { priority: "critical", createdAt: "2026-01-01T00:00:00.000Z" },
    { priority: "medium", createdAt: "2026-01-02T00:00:00.000Z" },
  ];
  const titles = epics.slice().sort(compareEpics).map((epic) => epic.createdAt);
  assert.deepEqual(titles, [
    "2026-01-01T00:00:00.000Z",
    "2026-02-01T00:00:00.000Z",
    "2026-01-02T00:00:00.000Z",
    "2026-01-01T00:00:00.000Z",
  ]);
});
