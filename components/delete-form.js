"use client";

import { useActionState } from "react";

export function DeleteForm({ action, fields, label, warning }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="delete-form">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label className="delete-confirm">
        <input type="checkbox" name="confirm" value="yes" required />
        {warning}
      </label>
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <button className="button danger" type="submit" disabled={pending}>
        {pending ? "Deleting…" : label}
      </button>
    </form>
  );
}
