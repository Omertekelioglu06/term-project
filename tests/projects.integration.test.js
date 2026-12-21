import assert from "node:assert/strict";
import { test } from "node:test";

test(
  "projects and epics persist in PostgreSQL",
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
    const hostileName = "'); DROP TABLE projects; --";

    try {
      await db.getPool().query("TRUNCATE TABLE epics, projects CASCADE");

      const created = await projects.createProject({ name: hostileName, description: "ilk" });
      const listed = await projects.listProjects("active");
      assert.equal(listed.length, 1);
      assert.equal(listed[0].name, hostileName);
      assert.equal(listed[0].epicCount, 0);

      const table = await db.getPool().query("SELECT to_regclass($1) AS name", ["public.projects"]);
      assert.equal(table.rows[0].name, "projects");

      await projects.updateProject(created.id, { name: "Alfa", description: "güncel" });
      await epics.createEpic(created.id, { title: "Düşük iş", priority: "low" });
      await epics.createEpic(created.id, { title: "Kritik iş", priority: "critical" });
      const ordered = await epics.listEpics(created.id);
      assert.deepEqual(
        ordered.map((epic) => epic.priority),
        ["critical", "low"],
      );

      const edited = await epics.updateEpic(created.id, ordered[1].id, {
        title: "Orta iş",
        description: "yükseltildi",
        priority: "medium",
      });
      assert.equal(edited.priority, "medium");

      const archived = await projects.setProjectArchived(created.id, true);
      assert.ok(archived.archivedAt);
      assert.equal((await projects.listProjects("active")).length, 0);
      assert.equal((await projects.listProjects("archived")).length, 1);
      await assert.rejects(() => epics.createEpic(created.id, { title: "Geç", priority: "high" }), (error) => {
        assert.equal(error.code, "PROJECT_ARCHIVED");
        return true;
      });

      const restored = await projects.setProjectArchived(created.id, "false");
      assert.equal(restored.archivedAt, null);
      const added = await epics.createEpic(created.id, { title: "Yüksek iş", priority: "high" });
      assert.equal(added.priority, "high");
      const archivedEpic = await epics.setEpicArchived(created.id, added.id, true);
      assert.ok(archivedEpic.archivedAt);
      assert.equal((await epics.listEpics(created.id, "active")).some((epic) => epic.id === added.id), false);
      assert.equal((await epics.listEpics(created.id, "archived")).length, 1);
      const renamed = await epics.updateEpic(created.id, added.id, {
        title: "Arşivli iş",
        description: "duruyor",
        priority: "high",
      });
      assert.equal(renamed.title, "Arşivli iş");
      await epics.deleteEpic(created.id, added.id);
      assert.equal((await epics.listEpics(created.id, "all")).some((epic) => epic.id === added.id), false);
      await projects.deleteProject(created.id);
      await assert.rejects(() => projects.getProject(created.id), (error) => error.code === "NOT_FOUND");
    } finally {
      const { closeCache } = await import("../lib/cache.js");
      await closeCache();
      await db.closePool();
    }
  },
);
