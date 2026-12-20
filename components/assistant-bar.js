"use client";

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
    <section className="assistant-bar" aria-label="Assistant">
      <div>
        <p className="eyebrow">AI assistant</p>
        <h2>What do you want to do?</h2>
        <p className="lede">Write a request for any section. For example: add sprint, add requirement, search login.</p>
      </div>
      <form action={formAction} className="assistant-form">
        <input type="hidden" name="projectId" value={projectIdFrom(pathname)} />
        <input name="request" required maxLength={200} placeholder="add sprint" />
        <button type="submit" disabled={pending}>{pending ? "Working…" : "Do it"}</button>
      </form>
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
    </section>
  );
}
