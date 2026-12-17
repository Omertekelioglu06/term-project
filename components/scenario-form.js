"use client";

import { useActionState } from "react";

export function ScenarioForm({ action, projectId, requirementId, scenario, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="form">
      <input type="hidden" name="projectId" value={projectId} />
      {requirementId ? <input type="hidden" name="requirementId" value={requirementId} /> : null}
      {scenario?.id ? <input type="hidden" name="scenarioId" value={scenario.id} /> : null}
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <label>
        Senaryo başlığı
        <input name="title" required maxLength={120} defaultValue={scenario?.title ?? ""} />
      </label>
      <label>
        Ön koşul
        <textarea name="precondition" rows={2} maxLength={4000} defaultValue={scenario?.precondition ?? ""} />
      </label>
      <button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : submitLabel}</button>
    </form>
  );
}
