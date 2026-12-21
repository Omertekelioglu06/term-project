"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState } from "react";
import { assistantAction } from "@/lib/assistant-actions";

function projectIdFrom(pathname) {
  const match = pathname.match(/^\/projects\/([0-9a-f-]{36})/i);
  return match ? match[1] : "";
}

export function AssistantBar() {
  const pathname = usePathname() || "";
  const [state, formAction, pending] = useActionState(assistantAction, {});
  if (pathname === "/login") return null;

  return (
    <section className="assistant-bar" aria-label="AI assistant">
      <div>
        <p className="eyebrow">AI assistant</p>
        <h2>What do you want to do?</h2>
        <p className="lede">Ask about this project, a requirement, a sprint, or a test. The answer stays on this page.</p>
      </div>
      <form action={formAction} className="assistant-form">
        <input type="hidden" name="projectId" value={projectIdFrom(pathname)} />
        <input name="request" required maxLength={400} placeholder="Which requirements are still waiting for tests?" />
        <button type="submit" disabled={pending}>{pending ? "Thinking…" : "Ask"}</button>
      </form>
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      {state?.answer ? <p className="assistant-answer">{state.answer}</p> : null}
      {state?.href ? <p><Link href={state.href}>Open the matching page</Link></p> : null}
    </section>
  );
}
