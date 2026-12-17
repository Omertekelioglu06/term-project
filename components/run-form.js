"use client";

import { useActionState } from "react";
import { STATUS_LABELS, STEP_RESULTS } from "@/lib/labels";

export function RunForm({ action, projectId, run }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="runId" value={run.id} />
      <input type="hidden" name="requirementId" value={run.requirementId} />
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <p className="note">Passed, gerçekleşen sonuç beklenenle uyduğunda yazılır. İşlem reddedilse bile red beklenen sonuçsa adım Passed olur. Failed, beklenen sonuç gerçekleşmediğinde yazılır.</p>
      {run.steps.map((step) => (
        <fieldset className="panel" key={step.id}>
          <input type="hidden" name="stepId" value={step.id} />
          <p className="eyebrow">Adım {step.position}</p>
          <p>{step.instruction}</p>
          <p className="meta">Beklenen: {step.expectedResult}</p>
          <label>
            Sonuç
            <select name={`result:${step.id}`} defaultValue={step.result}>
              {STEP_RESULTS.map((result) => (
                <option key={result} value={result}>{STATUS_LABELS[result]}</option>
              ))}
            </select>
          </label>
          <label>
            Gerçekleşen sonuç
            <textarea name={`actual:${step.id}`} rows={2} maxLength={4000} defaultValue={step.actualResult} />
          </label>
          <label>
            Açıklama
            <textarea name={`explanation:${step.id}`} rows={2} maxLength={4000} defaultValue={step.explanation} placeholder="Neden Passed veya neden Failed?" />
          </label>
        </fieldset>
      ))}
      <button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : "Sonuçları kaydet"}</button>
    </form>
  );
}
