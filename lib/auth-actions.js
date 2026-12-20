"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, credentialsMatch, sessionCookieName, sessionMaxAge } from "./session.js";

function sessionCookie(token) {
  return {
    name: sessionCookieName,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: token ? sessionMaxAge : 0,
    },
  };
}

export async function loginAction(_previous, formData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!process.env.AUTH_USERNAME || !process.env.AUTH_PASSWORD || !process.env.SESSION_SECRET) {
    return { error: "Sign-in is not configured. The gate stays closed." };
  }
  if (!credentialsMatch(username, password)) {
    return { error: "Username or password is wrong." };
  }
  const token = await createSession(username);
  const cookie = sessionCookie(token);
  const jar = await cookies();
  jar.set(cookie.name, cookie.value, cookie.options);
  redirect("/projects");
}

export async function logoutAction() {
  const jar = await cookies();
  jar.set(sessionCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  redirect("/login");
}
