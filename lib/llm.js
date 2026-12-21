function modelList() {
  try {
    const parsed = JSON.parse(process.env.VK_AVAILABLE_LLM_MODELS || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string" && item.trim()) : [];
  } catch {
    return [];
  }
}

export function llmConfigured() {
  return Boolean(process.env.VK_LLM_API_KEY && process.env.VK_LLM_BASE_URL && modelList().length > 0);
}

export async function askModel(messages) {
  const key = process.env.VK_LLM_API_KEY;
  const models = modelList();
  if (!key || !process.env.VK_LLM_BASE_URL || models.length === 0) {
    throw new Error("AI is not configured.");
  }
  let base = String(process.env.VK_LLM_BASE_URL).replace(/\/$/, "");
  if (!base.endsWith("/v1")) base += "/v1";

  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: models[0],
      temperature: 0.2,
      messages,
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!response.ok) {
    throw new Error("AI is temporarily unavailable.");
  }
  const payload = await response.json();
  const text = payload?.choices?.[0]?.message?.content;
  if (!text || !String(text).trim()) throw new Error("AI returned an empty answer.");
  return String(text).trim();
}
