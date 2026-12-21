"use server";

import { assistantSnapshot } from "./assistant-context.js";
import { planAssistant } from "./assistant.js";
import { askModel, llmConfigured } from "./llm.js";

export async function assistantAction(_prev, formData) {
  const request = String(formData.get("request") ?? "").trim();
  const projectId = String(formData.get("projectId") ?? "").trim();
  if (!request) return { error: "Write what you want to do." };

  const plan = planAssistant(request, projectId || null);
  if (!llmConfigured()) {
    return {
      answer: "AI is not configured on this server. The matching page is linked below.",
      href: plan.href || "/projects",
    };
  }

  try {
    const snapshot = await assistantSnapshot(projectId || null);
    const answer = await askModel([
      {
        role: "system",
        content: "You are the assistant inside a requirement, sprint, and test tracker. Answer in the user's language. Use only the JSON snapshot. If a record is missing, say so. If the user wants to add or delete something, explain which page and button to use. Do not claim that you created, changed, or deleted a record. Keep the answer short.",
      },
      {
        role: "user",
        content: `Request: ${request}\nSnapshot: ${JSON.stringify(snapshot)}`,
      },
    ]);
    return { answer, href: plan.href || null };
  } catch {
    return {
      error: "AI is temporarily unavailable.",
      href: plan.href || null,
    };
  }
}
