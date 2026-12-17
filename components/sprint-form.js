"use client";

import { useActionState } from "react";
import { SPRINT_STATUSES, STATUS_LABELS } from "@/lib/labels";

export function SprintForm({ action, projectId, sprint, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="form">
      <input type="hidden" name="projectId" value={projectId} />
      {sprint?.id ? <input type="hidden" name="sprintId" value={sprint.id} /> : null}
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <label>
        Sprint adı
        <input name="name" required maxLength={120} defaultValue={sprint?.name ?? ""} />
      </label>
      <label>
        Hedef
        <textarea name="goal" rows={3} maxLength={4000} defaultValue={sprint?.goal ?? ""} />
      </label>
      <label>
        Başlangıç
        <input name="startsOn" type="date" required defaultValue={sprint?.startsOn ?? ""} />
      </label>
      <label>
        Bitiş
        <input name="endsOn" type="date" required defaultValue={sprint?.endsOn ?? ""} />
      </label>
      <label>
        Durum
        <select name="status" defaultValue={sprint?.status ?? "planned"}>
          {SPRINT_STATUSES.map((status) => (
            <option key={status} value={status}>{STATUS_LABELS[status]}</option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : submitLabel}</button>
    </form>
  );
}
