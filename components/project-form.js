"use client";

import { useActionState } from "react";

export function ProjectForm({ action, project, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="form">
      {project?.id ? <input type="hidden" name="id" value={project.id} /> : null}
      {state?.error ? (
        <p className="alert" role="alert">
          {state.error}
        </p>
      ) : null}
      <label>
        Proje adı
        <input name="name" required maxLength={120} defaultValue={project?.name ?? ""} />
        {state?.details?.name ? <span className="field-error">{state.details.name}</span> : null}
      </label>
      <label>
        Açıklama
        <textarea name="description" rows={5} maxLength={4000} defaultValue={project?.description ?? ""} />
        {state?.details?.description ? <span className="field-error">{state.details.description}</span> : null}
      </label>
      <button type="submit" disabled={pending}>
        {pending ? "Kaydediliyor…" : submitLabel}
      </button>
    </form>
  );
}
