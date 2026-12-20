"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/lib/auth-actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {});
  const [visible, setVisible] = useState(false);
  return (
    <form action={formAction} className="gate-card">
      <p className="eyebrow">Giriş</p>
      <h2>Üye girişi</h2>
      <p className="lede">Kayıtlar içeride. Kullanıcı adı ve şifre olmadan sayfalar açılmaz.</p>
      {state?.error ? <p className="alert" role="alert">{state.error}</p> : null}
      <label>
        Kullanıcı adı
        <input name="username" autoComplete="username" required maxLength={80} />
      </label>
      <div className="password-block">
        <label>
          Şifre
          <input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={80} />
        </label>
        <button className="secondary small" type="button" onClick={() => setVisible((value) => !value)}>
          {visible ? "Şifreyi gizle" : "Şifreyi göster"}
        </button>
      </div>
      <button type="submit" disabled={pending}>{pending ? "Açılıyor…" : "Giriş yap"}</button>
    </form>
  );
}
