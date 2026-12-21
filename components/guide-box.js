"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { assistantAction } from "@/lib/assistant-actions";

function projectIdFrom(pathname) {
  const match = pathname.match(/^\/projects\/([0-9a-f-]{36})/i);
  return match ? match[1] : "";
}

export function GuideBox() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(assistantAction, {});
  const projectId = projectIdFrom(pathname);

  if (pathname === "/login") return null;

  function go(href) {
    setOpen(false);
    router.push(href);
  }

  return (
    <div className="guide">
      {open ? (
        <section className="guide-panel" aria-label="AI assistant">
          <div className="panel-head">
            <h2>What do you want to do?</h2>
            <button className="small secondary" type="button" onClick={() => setOpen(false)}>Close</button>
          </div>
          <p className="lede">Ask a question. The answer stays in this box. Shortcuts still open a page.</p>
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
          <form className="guide-form" action={formAction}>
            <input type="hidden" name="projectId" value={projectId} />
            <label>
              What do you want to do
              <input name="request" required maxLength={400} placeholder="Which requirements are still waiting for tests?" />
            </label>
            <button type="submit" disabled={pending}>{pending ? "Thinking…" : "Ask"}</button>
          </form>
          {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
          {state?.answer ? <p className="guide-answer">{state.answer}</p> : null}
          {state?.href ? <p><Link href={state.href}>Open the matching page</Link></p> : null}
        </section>
      ) : null}
      <button className="guide-toggle" type="button" onClick={() => setOpen((value) => !value)}>
        What do you want to do?
      </button>
    </div>
  );
}
