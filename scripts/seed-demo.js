import { assertLocalDevDatabase } from "./migrate.js";
import { closePool, withTransaction } from "../lib/db.js";

const demo = {
  project: {
    name: "Kütüphane Yönetim Sistemi",
    description: "Örnek takip projesi. Gerçek ödünç alma işlemi yapmaz.",
  },
  epic: {
    title: "Kitap ödünç alma",
    description: "Üyenin kitap ödünç almasına ait gereksinimler.",
    priority: "high",
  },
  sprint: {
    name: "Sprint 1 — Kitap ödünç alma",
    goal: "Ödünç alma gereksinimlerinin test doğrulamasını takip etmek.",
    startsOn: "2026-12-15",
    endsOn: "2026-12-21",
    status: "active",
  },
  requirements: [
    {
      title: "FR-LIB-01 Aktif üye müsait kitabı ödünç alabilmeli",
      description: "Aktif üye, müsait kitabı ödünç alabilmeli.",
      acceptanceCriteria: "Üye ve kitapla ilişkili ödünç kaydı oluşur.\nKitap artık müsait görünmez.",
      scenarios: [
        {
          title: "TC-LIB-01 Başarılı ödünç alma",
          precondition: "Aktif üye, müsait kitap, limit altında üye.",
          steps: [
            ["Aktif üyeyi seç", "Doğru üye görüntülenir."],
            ["Müsait kitabı seç", "Ödünç alınabilir görünür."],
            ["İşlemi onayla", "Başarı mesajı ve ödünç kaydı oluşur."],
            ["Kitap durumunu kontrol et", "Artık müsait değildir."],
          ],
        },
        {
          title: "TC-LIB-02 Müsait olmayan kitabı engelleme",
          precondition: "Kitap başka üyeye verilmiş.",
          steps: [
            ["Aktif üyeyi seç", "Üye seçilir."],
            ["Ödünç verilmiş kitabı aç", "Müsait olmadığı görünür."],
            ["Ödünç almayı dene", "İşlem açıklayıcı mesajla engellenir."],
            ["Kayıtları kontrol et", "İkinci ödünç kaydı yoktur."],
          ],
        },
      ],
    },
    {
      title: "FR-LIB-02 Pasif üye kitap ödünç alamamalı",
      description: "Pasif üye kitap ödünç alamamalı.",
      acceptanceCriteria: "İşlem açıklayıcı mesajla reddedilir.\nKayıt oluşmaz; kitap müsaitliği değişmez.",
      scenarios: [
        {
          title: "TC-LIB-03 Pasif üyeyi engelleme",
          precondition: "Pasif üye, müsait kitap.",
          steps: [
            ["Pasif üyeyi seç", "Pasif olduğu görünür."],
            ["Kitabı ödünç almayı dene", "İşlem reddedilir."],
            ["Kayıt ve kitap durumunu kontrol et", "Kayıt yok; kitap müsait."],
          ],
        },
      ],
    },
    {
      title: "FR-LIB-03 Üye en fazla üç kitap ödünç alabilmeli",
      description: "Üye aynı anda en fazla üç kitap ödünç alabilmeli. Üç sınırı bu demo için seçilmiş iş kuralıdır.",
      acceptanceCriteria: "İki kitabı olan üçüncüyü alabilir.\nÜç kitabı olan dördüncüyü alamaz.\nReddedilen işlem kayıtları değiştirmez.",
      scenarios: [
        {
          title: "TC-LIB-04 Üçüncü kitaba izin verme",
          precondition: "Aktif üye, iki açık ödünç, müsait kitap.",
          steps: [
            ["Açık ödünç sayısını kontrol et", "İki."],
            ["Kitabı ödünç al", "İşlem başarılı."],
            ["Sayıyı kontrol et", "Üç."],
          ],
        },
        {
          title: "TC-LIB-05 Dördüncü kitabı engelleme",
          precondition: "Aktif üye, üç açık ödünç, müsait kitap.",
          steps: [
            ["Dördüncü kitabı ödünç almayı dene", "Limit mesajıyla reddedilir."],
            ["Kayıtları kontrol et", "Sayı üç kalır; kitap müsait kalır."],
          ],
        },
      ],
    },
  ],
};

async function ensureProject(client, report) {
  const existing = await client.query(
    `SELECT p.id
     FROM projects p
     LEFT JOIN epics e ON e.project_id = p.id AND e.title = $2
     WHERE p.name = $1
     ORDER BY (e.id IS NOT NULL) DESC, p.created_at
     LIMIT 1`,
    [demo.project.name, demo.epic.title],
  );
  if (existing.rowCount > 0) {
    report.project = "existing";
    return existing.rows[0].id;
  }
  const inserted = await client.query(
    "INSERT INTO projects (name, description) VALUES ($1, $2) RETURNING id",
    [demo.project.name, demo.project.description],
  );
  report.project = "created";
  return inserted.rows[0].id;
}

async function ensureEpic(client, projectId, report) {
  const existing = await client.query(
    "SELECT id FROM epics WHERE project_id = $1 AND title = $2 ORDER BY created_at LIMIT 1",
    [projectId, demo.epic.title],
  );
  if (existing.rowCount > 0) {
    report.epic = "existing";
    return existing.rows[0].id;
  }
  const inserted = await client.query(
    "INSERT INTO epics (project_id, title, description, priority) VALUES ($1, $2, $3, $4) RETURNING id",
    [projectId, demo.epic.title, demo.epic.description, demo.epic.priority],
  );
  report.epic = "created";
  return inserted.rows[0].id;
}

async function ensureRequirement(client, epicId, requirement, report) {
  const existing = await client.query(
    "SELECT id FROM requirements WHERE epic_id = $1 AND title = $2 ORDER BY created_at LIMIT 1",
    [epicId, requirement.title],
  );
  if (existing.rowCount > 0) {
    report.requirements.existing += 1;
    return existing.rows[0].id;
  }
  const inserted = await client.query(
    `INSERT INTO requirements (epic_id, title, description, acceptance_criteria)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [epicId, requirement.title, requirement.description, requirement.acceptanceCriteria],
  );
  report.requirements.created += 1;
  return inserted.rows[0].id;
}

async function ensureScenario(client, requirementId, scenario, report) {
  const existing = await client.query(
    "SELECT id FROM test_scenarios WHERE requirement_id = $1 AND title = $2 ORDER BY created_at LIMIT 1",
    [requirementId, scenario.title],
  );
  if (existing.rowCount > 0) {
    report.scenarios.existing += 1;
    return;
  }
  const inserted = await client.query(
    "INSERT INTO test_scenarios (requirement_id, title, precondition) VALUES ($1, $2, $3) RETURNING id",
    [requirementId, scenario.title, scenario.precondition],
  );
  for (let index = 0; index < scenario.steps.length; index += 1) {
    const [instruction, expectedResult] = scenario.steps[index];
    await client.query(
      `INSERT INTO test_steps (scenario_id, position, instruction, expected_result)
       VALUES ($1, $2, $3, $4)`,
      [inserted.rows[0].id, index + 1, instruction, expectedResult],
    );
  }
  report.scenarios.created += 1;
}

async function ensureSprint(client, projectId, requirementIds, report) {
  const existing = await client.query(
    "SELECT id FROM sprints WHERE project_id = $1 AND name = $2 ORDER BY created_at LIMIT 1",
    [projectId, demo.sprint.name],
  );
  let sprintId;
  if (existing.rowCount > 0) {
    sprintId = existing.rows[0].id;
    report.sprint = "existing";
  } else {
    const inserted = await client.query(
      `INSERT INTO sprints (project_id, name, goal, starts_on, ends_on, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [projectId, demo.sprint.name, demo.sprint.goal, demo.sprint.startsOn, demo.sprint.endsOn, demo.sprint.status],
    );
    sprintId = inserted.rows[0].id;
    report.sprint = "created";
  }
  for (const requirementId of requirementIds) {
    const link = await client.query(
      `INSERT INTO sprint_requirements (sprint_id, requirement_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [sprintId, requirementId],
    );
    if (link.rowCount > 0) report.links += 1;
  }
}

export async function seedDemo(connectionString) {
  assertLocalDevDatabase(connectionString);
  const report = {
    project: "",
    epic: "",
    sprint: "",
    requirements: { created: 0, existing: 0 },
    scenarios: { created: 0, existing: 0 },
    links: 0,
  };
  await withTransaction(async (client) => {
    const projectId = await ensureProject(client, report);
    const epicId = await ensureEpic(client, projectId, report);
    const requirementIds = [];
    for (const requirement of demo.requirements) {
      const requirementId = await ensureRequirement(client, epicId, requirement, report);
      requirementIds.push(requirementId);
      for (const scenario of requirement.scenarios) {
        await ensureScenario(client, requirementId, scenario, report);
      }
    }
    await ensureSprint(client, projectId, requirementIds, report);
  });
  return report;
}

const isMain = process.argv[1] && process.argv[1].endsWith("seed-demo.js");

if (isMain) {
  const url = process.env.DATABASE_URL;
  if (!url || !url.trim()) {
    console.error("DATABASE_URL tanımlı değil. Demo kaydı eklenmedi.");
    process.exit(1);
  }
  seedDemo(url.trim())
    .then((report) => {
      console.log(`Proje: ${report.project}. Epic: ${report.epic}. Sprint: ${report.sprint}.`);
      console.log(
        `Gereksinim oluşturulan ${report.requirements.created}, duran ${report.requirements.existing}. Senaryo oluşturulan ${report.scenarios.created}, duran ${report.scenarios.existing}. Yeni sprint bağı ${report.links}.`,
      );
      console.log("Sprint 1 — Kitap ödünç alma: 2026-12-15 – 2026-12-21. Çalıştırma eklenmedi.");
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : "Demo kaydı eklenemedi.");
      process.exitCode = 1;
    })
    .finally(() => closePool());
}
