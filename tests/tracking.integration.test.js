import assert from "node:assert/strict";
import { test } from "node:test";

test(
  "requirements, runs, history, and sprint links",
  { skip: !process.env.TEST_DATABASE_URL && "TEST_DATABASE_URL tanımlı değil" },
  async () => {
    const url = process.env.TEST_DATABASE_URL;
    const database = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
    if (!database.endsWith("_test")) throw new Error(`Test veritabanı adı _test ile bitmelidir: ${database}`);
    process.env.DATABASE_URL = url;
    process.env.MIGRATE_ALLOWED_HOSTS = new URL(url).hostname;

    const { applyMigrations } = await import("../scripts/migrate.js");
    const db = await import("../lib/db.js");
    await db.closePool();
    await applyMigrations(url);

    const projects = await import("../lib/projects.js");
    const epics = await import("../lib/epics.js");
    const requirements = await import("../lib/requirements.js");
    const scenarios = await import("../lib/scenarios.js");
    const runs = await import("../lib/runs.js");
    const sprints = await import("../lib/sprints.js");

    try {
      await db.getPool().query("TRUNCATE TABLE epics, projects CASCADE");
      const library = await projects.createProject({ name: "Kütüphane test", description: "" });
      const other = await projects.createProject({ name: "Başka proje", description: "" });
      const epic = await epics.createEpic(library.id, { title: "Ödünç", priority: "high" });
      const otherEpic = await epics.createEpic(other.id, { title: "Yabancı", priority: "low" });

      const requirementId = await requirements.createRequirement(library.id, epic.id, {
        title: "Üye kitap ödünç alır",
        description: "Stok azalır",
        acceptanceCriteria: "Kayıt oluşur",
      });
      const fresh = await requirements.getRequirement(library.id, requirementId);
      assert.equal(fresh.status, "waiting_for_tests");
      assert.equal(fresh.tests.length, 0);

      const scenarioId = await scenarios.createScenario(library.id, requirementId, { title: "Stok kontrolü" });
      await assert.rejects(() => runs.startRun(library.id, scenarioId), (error) => error.code === "NO_STEPS");
      await scenarios.addStep(library.id, scenarioId, { instruction: "Kitabı seç", expectedResult: "Seçildi" });
      await scenarios.addStep(library.id, scenarioId, { instruction: "Ödünç ver", expectedResult: "Stok azaldı" });
      await scenarios.moveStep(library.id, scenarioId, (await scenarios.getScenario(library.id, scenarioId)).steps[0].id, "down");
      const ordered = await scenarios.getScenario(library.id, scenarioId);
      assert.deepEqual(ordered.steps.map((step) => step.instruction), ["Ödünç ver", "Kitabı seç"]);

      const firstRunId = await runs.startRun(library.id, scenarioId);
      const firstRun = await runs.getRun(library.id, firstRunId);
      await runs.saveRunResults(library.id, firstRunId, [
        { stepId: firstRun.steps[0].id, result: "failed", actualResult: "Stok değişmedi", explanation: "Beklenen stok azalması olmadı." },
        { stepId: firstRun.steps[1].id, result: "not_run", actualResult: "" },
      ]);
      assert.equal((await requirements.getRequirement(library.id, requirementId)).status, "failed");

      const secondRunId = await runs.startRun(library.id, scenarioId);
      const secondRun = await runs.getRun(library.id, secondRunId);
      await assert.rejects(
        () => runs.saveRunResults(library.id, secondRunId, secondRun.steps.map((step) => ({
          stepId: step.id,
          result: "passed",
          actualResult: "Oldu",
        }))),
        (error) => error.code === "VALIDATION",
      );
      await runs.saveRunResults(library.id, secondRunId, secondRun.steps.map((step) => ({
        stepId: step.id,
        result: "passed",
        actualResult: "Oldu",
        explanation: "Beklenen sonuç gerçekleşti.",
      })));
      assert.equal((await requirements.getRequirement(library.id, requirementId)).status, "verified");
      const preserved = await runs.getRun(library.id, firstRunId);
      assert.equal(preserved.status, "failed");
      assert.equal(preserved.steps[0].explanation, "Beklenen stok azalması olmadı.");
      assert.equal((await runs.getRun(library.id, secondRunId)).steps[0].explanation, "Beklenen sonuç gerçekleşti.");
      assert.ok(preserved.completedAt);
      assert.equal(preserved.steps[0].instruction, "Ödünç ver");

      await scenarios.updateStep(library.id, scenarioId, ordered.steps[0].id, {
        instruction: "Ödünç kaydını oluştur",
        expectedResult: "Stok azaldı",
      });
      const historical = await runs.getRun(library.id, firstRunId);
      assert.equal(historical.steps[0].instruction, "Ödünç ver");
      assert.equal(historical.status, "failed");
      assert.equal((await requirements.getRequirement(library.id, requirementId)).status, "waiting_for_tests");

      const copyId = await scenarios.copyScenario(library.id, scenarioId);
      const copy = await scenarios.getScenario(library.id, copyId);
      assert.equal(copy.runs.length, 0);
      assert.equal(copy.steps.length, 2);
      assert.equal(copy.precondition, ordered.precondition);
      assert.equal((await scenarios.getScenario(library.id, scenarioId)).runs.length, 2);

      const sprintId = await sprints.createSprint(library.id, {
        name: "Sprint 1",
        goal: "Ödünç",
        startsOn: "2026-12-17",
        endsOn: "2026-12-31",
        status: "active",
      });
      const foreignId = await requirements.createRequirement(other.id, otherEpic.id, {
        title: "Yabancı gereksinim",
        description: "",
        acceptanceCriteria: "",
      });
      await assert.rejects(
        () => sprints.addSprintRequirement(library.id, sprintId, foreignId),
        (error) => error.code === "CROSS_PROJECT",
      );
      await sprints.addSprintRequirement(library.id, sprintId, requirementId);
      const board = await sprints.getSprintBoard(library.id, sprintId);
      assert.equal(board.sprint.status, "active");
      assert.equal(board.counts.waiting_for_tests, 1);
      assert.equal(board.items[0].epicTitle, "Ödünç");
      assert.equal(board.items[0].summary.total, 2);
      const detail = await requirements.getRequirement(library.id, requirementId);
      assert.equal(detail.sprints[0].id, sprintId);
      await epics.setEpicArchived(library.id, epic.id, true);
      await assert.rejects(
        () => requirements.createRequirement(library.id, epic.id, { title: "Yeni", description: "", acceptanceCriteria: "" }),
        (error) => error.code === "EPIC_ARCHIVED",
      );
      await sprints.deleteSprint(library.id, sprintId);
      assert.equal((await requirements.getRequirement(library.id, requirementId)).sprints.length, 0);
      const deletedRequirementId = await scenarios.deleteScenario(library.id, copyId);
      assert.equal(deletedRequirementId, requirementId);
      await assert.rejects(() => scenarios.getScenario(library.id, copyId), (error) => error.code === "NOT_FOUND");
      await requirements.deleteRequirement(library.id, requirementId);
      await assert.rejects(() => requirements.getRequirement(library.id, requirementId), (error) => error.code === "NOT_FOUND");
    } finally {
      const { closeCache } = await import("../lib/cache.js");
      await closeCache();
      await db.closePool();
    }
  },
);
