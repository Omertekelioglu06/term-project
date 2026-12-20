"use client";

import { useActionState } from "react";

export function RequirementForm({ action, projectId, epics, requirement, epicId, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="form">
      <input type="hidden" name="projectId" value={projectId} />
      {requirement?.id ? <input type="hidden" name="requirementId" value={requirement.id} /> : null}
      {epicId ? <input type="hidden" name="epicId" value={epicId} /> : null}
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      {epicId ? null : (
        <label>
          Epic
          <select name="epicId" required defaultValue={requirement?.epicId ?? ""}>
            <option value="">Select an epic</option>
            {epics.map((epic) => (
              <option key={epic.id} value={epic.id}>{epic.title}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Title
        <input name="title" required maxLength={120} defaultValue={requirement?.title ?? ""} />
      </label>
      <label>
        Description
        <textarea name="description" rows={4} maxLength={4000} defaultValue={requirement?.description ?? ""} />
      </label>
      <label>
        Acceptance criteria
        <textarea name="acceptanceCriteria" rows={4} maxLength={4000} defaultValue={requirement?.acceptanceCriteria ?? ""} />
      </label>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
    </form>
  );
}
