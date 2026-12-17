"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/auth-actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {});
  return (
    <form action={formAction} className="gate-card">
      <p className="eyebrow">Giriş</p>
      <h2>Kapıyı aç</h2>
      <p className="lede">Kayıtlar içeride. Kullanıcı adı ve şifre olmadan sayfalar açılmaz.</p>
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <label>
        Kullanıcı adı
        <input name="username" autoComplete="username" required maxLength={80} />
      </label>
      <label>
        Şifre
        <input name="password" type="password" autoComplete="current-password" required maxLength={80} />
      </label>
      <button type="submit" disabled={pending}>{pending ? "Açılıyor…" : "Giriş yap"}</button>
    </form>
  );
}
