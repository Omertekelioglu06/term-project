"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/lib/auth-actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {});
  const [visible, setVisible] = useState(false);
  return (
    <form action={formAction} className="gate-card">
      <p className="eyebrow">Sign in</p>
      <h2>Member sign in</h2>
      <p className="lede">Records stay behind this sign-in. Pages do not open without a username and password.</p>
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <label>
        Username
        <input name="username" autoComplete="username" required maxLength={80} />
      </label>
      <div className="password-block">
        <label>
          Password
          <input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={80} />
        </label>
        <button className="secondary small" type="button" onClick={() => setVisible((value) => !value)}>
          {visible ? "Hide password" : "Show password"}
        </button>
      </div>
      <button type="submit" disabled={pending}>{pending ? "Opening…" : "Sign in"}</button>
    </form>
  );
}
