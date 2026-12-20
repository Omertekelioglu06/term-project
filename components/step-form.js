"use client";

import { useActionState } from "react";

export function StepForm({ action, projectId, scenarioId, step, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="form compact">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="scenarioId" value={scenarioId} />
      {step?.id ? <input type="hidden" name="stepId" value={step.id} /> : null}
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <label>
        Step
        <textarea name="instruction" required rows={2} maxLength={2000} defaultValue={step?.instruction ?? ""} />
      </label>
      <label>
        Expected result
        <textarea name="expectedResult" required rows={2} maxLength={2000} defaultValue={step?.expectedResult ?? ""} />
      </label>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
    </form>
  );
}
