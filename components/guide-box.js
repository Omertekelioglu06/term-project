"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function projectIdFrom(pathname) {
  const match = pathname.match(/^\/projects\/([0-9a-f-]{36})/i);
  return match ? match[1] : null;
}

function destination(text, projectId) {
  const value = text.trim().toLocaleLowerCase("en-US");
  if (!value) return null;
  if (value.includes("new project")) return "/projects/new";
  if (value.includes("project")) return projectId ? `/projects/${projectId}` : "/projects";
  if (!projectId) return "/projects";
  if (value.includes("epic")) return `/projects/${projectId}#epics`;
  if (value.includes("requirement")) return `/projects/${projectId}/requirements`;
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
      setHint("Write project, epic, requirement, test, or sprint.");
      return;
    }
    go(href);
  }

  return (
    <div className="guide">
      {open ? (
        <section className="guide-panel" aria-label="What do you want to do">
          <div className="panel-head">
            <h2>What do you want to do?</h2>
            <button className="small secondary" type="button" onClick={() => setOpen(false)}>Close</button>
          </div>
          <p className="lede">Pick one or type the request. The box opens that page.</p>
          <div className="guide-actions">
            <button type="button" onClick={() => go("/projects")}>Projects</button>
            <button type="button" className="secondary" onClick={() => go("/projects/new")}>New project</button>
            {projectId ? (
              <>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}#epics`)}>Epics</button>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}/requirements`)}>Requirements</button>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}/tests`)}>Tests</button>
                <button type="button" className="secondary" onClick={() => go(`/projects/${projectId}/sprints`)}>Sprints</button>
              </>
            ) : null}
          </div>
          <form className="guide-form" onSubmit={submit}>
            <label>
              What do you want to do
              <input value={text} onChange={(event) => setText(event.target.value)} placeholder="sprint board" />
            </label>
            <button type="submit">Go</button>
          </form>
          {hint ? <p className="note">{hint}</p> : null}
        </section>
      ) : null}
      <button className="guide-toggle" type="button" onClick={() => setOpen((value) => !value)}>
        What do you want to do?
      </button>
    </div>
  );
}
