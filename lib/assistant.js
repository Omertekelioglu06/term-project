export function planAssistant(text, projectId) {
  const raw = String(text ?? "").trim();
  const value = raw.toLocaleLowerCase("en-US");
  if (!raw) return { error: "Write what you want to do." };

  if (/^(search|find|ara)\b/.test(value)) {
    const query = raw.replace(/^(search|find|ara)\s+/i, "").trim() || raw;
    return { href: `/search?q=${encodeURIComponent(query)}` };
  }

  const wantsCreate = /\b(add|create|new|ekle|oluştur|olustur)\b/.test(value);
  if (wantsCreate && /\b(project|proje)\b/.test(value)) return { href: "/projects/new" };

  if (!projectId) {
    if (/\b(project|proje|projects|projeler)\b/.test(value)) return { href: "/projects" };
    return { href: "/projects", message: "Open a project first, then ask again." };
  }

  if (wantsCreate && /\b(sprint)\b/.test(value)) return { href: `/projects/${projectId}/sprints/new` };
  if (wantsCreate && /\b(epic)\b/.test(value)) return { href: `/projects/${projectId}/epics/new` };
  if (wantsCreate && /\b(requirement|gereksinim)\b/.test(value)) return { href: `/projects/${projectId}/requirements/new` };
  if (wantsCreate && /\b(test|scenario|senaryo)\b/.test(value)) return { href: `/projects/${projectId}/requirements` };

  if (/\b(sprint|sprints)\b/.test(value)) return { href: `/projects/${projectId}/sprints` };
  if (/\b(requirement|requirements|gereksinim)\b/.test(value)) return { href: `/projects/${projectId}/requirements` };
  if (/\b(test|tests|scenario)\b/.test(value)) return { href: `/projects/${projectId}/tests` };
  if (/\b(epic|epics)\b/.test(value)) return { href: `/projects/${projectId}#epics` };
  if (/\b(project|proje)\b/.test(value)) return { href: `/projects/${projectId}` };

  return { href: `/search?q=${encodeURIComponent(raw)}` };
}
