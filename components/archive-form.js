"use client";

import { useActionState } from "react";

export function ArchiveForm({ action, projectId, epicId, archived }) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={epicId || projectId} />
      {epicId ? (
        <>
          <input type="hidden" name="projectId" value={projectId} />
          <input type="hidden" name="epicId" value={epicId} />
        </>
      ) : null}
      <input type="hidden" name="archived" value={archived ? "false" : "true"} />
      {state?.error ? (
        <p className="alert" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className={archived ? "button" : "button danger"} type="submit" disabled={pending}>
        {pending ? "Kaydediliyor…" : archived ? "Arşivden çıkar" : "Arşivle"}
      </button>
    </form>
  );
}
