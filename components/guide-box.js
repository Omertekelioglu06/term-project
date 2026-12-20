"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function projectIdFrom(pathname) {
  const match = pathname.match(/^\/projects\/([0-9a-f-]{36})/i);
  return match ? match[1] : null;
}

function destination(text, projectId) {
  const value = text.trim().toLocaleLowerCase("tr-TR");
  if (!value) return null;
  if (value.includes("yeni proje")) return "/projects/new";
  if (value.includes("proje")) return projectId ? `/projects/${projectId}` : "/projects";
  if (!projectId) return "/projects";
  if (value.includes("epic")) return `/projects/${projectId}#epics`;
  if (value.includes("gereksinim")) return `/projects/${projectId}/requirements`;
  if (value.includes("test")) return `/projects/${projectId}/tests`;
  if (value.includes("sprint")) return `/projects/${projectId}/sprints`;
  return null;
}

export function GuideBox() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  const projectId = projectIdFrom(pathname);

  useEffect(() => {
    if (pathname === "/projects") setOpen(true);
  }, [pathname]);

  if (pathname === "/login") return null;

  function go(href) {
    setOpen(false);
    setHint("");
    router.push(href);
  }

  function submit(event) {
    event.preventDefault();
    const href = destination(text, projectId);
    if (!href) {
      setHint("Proje, epic, gereksinim, test veya sprint yaz.");
      return;
    }
    if (!projectId && href === "/projects" && !text.toLocaleLowerCase("tr-TR").includes("proje")) {
      setHint("Önce bir proje seç. Sonra epic, gereksinim, test veya sprinte gidebilirsin.");
    }
    go(href);
  }

  return (
    <div className="guide">
      {open ? (
        <section className="guide-panel" aria-label="Ne yapmak istiyorsun">
          <div className="panel-head">
            <h2>Ne yapmak istiyorsun?</h2>
            <button className="small secondary" type="button" onClick={() => setOpen(false)}>Kapat</button>
          </div>
          <p className="lede">Birini seç veya ne istediğini yaz. Kutu seni doğru adrese götürür.</p>
          <div className="guide-actions">
            <button type="button" onClick={() => go("/projects")}>Projeler</button>
            <button type="button" className="secondary" onClick={() => go("/projects/new")}>Yeni proje</button>
            {projectId ? (
              <>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}#epics`)}>Epicler</button>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}/requirements`)}>Gereksinimler</button>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}/tests`)}>Testler</button>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}/sprints`)}>Sprintler</button>
              </>
            ) : null}
          </div>
          <form className="guide-form" onSubmit={submit}>
            <label>
              Ne yapmak istiyorsun
              <input value={text} onChange={(event) => setText(event.target.value)} placeholder="ör. sprint panosu" />
            </label>
            <button type="submit">Git</button>
          </form>
          {hint ? <p className="note">{hint}</p> : null}
        </section>
      ) : null}
      <button className="guide-toggle" type="button" onClick={() => setOpen((value) => !value)}>
        Ne yapmak istiyorsun?
      </button>
    </div>
  );
}
