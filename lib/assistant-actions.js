"use server";

import { redirect } from "next/navigation";
import { planAssistant } from "./assistant.js";

export async function assistantAction(_prev, formData) {
  const plan = planAssistant(formData.get("request"), formData.get("projectId"));
  if (plan.error) return { error: plan.error };
  redirect(plan.href);
}
