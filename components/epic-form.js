"use client";

import { useActionState } from "react";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/validation";

export function EpicForm({ action, projectId, epic, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="form">
      <input type="hidden" name="projectId" value={projectId} />
      {epic?.id ? <input type="hidden" name="epicId" value={epic.id} /> : null}
      {state?.error ? (
        <p className="alert" role="alert">
          {state.error}
        </p>
      ) : null}
      <label>
        Epic başlığı
        <input name="title" required maxLength={120} defaultValue={epic?.title ?? ""} />
        {state?.details?.title ? <span className="field-error">{state.details.title}</span> : null}
      </label>
      <label>
        Açıklama
        <textarea name="description" rows={5} maxLength={4000} defaultValue={epic?.description ?? ""} />
        {state?.details?.description ? <span className="field-error">{state.details.description}</span> : null}
      </label>
      <label>
        Öncelik
        <select name="priority" required defaultValue={epic?.priority ?? "medium"}>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
        {state?.details?.priority ? <span className="field-error">{state.details.priority}</span> : null}
      </label>
      <button type="submit" disabled={pending}>
        {pending ? "Kaydediliyor…" : submitLabel}
      </button>
    </form>
  );
}
