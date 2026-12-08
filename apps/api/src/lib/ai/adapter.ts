import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { ApiBindings } from "../../types";

export function getLLMModel(env: Pick<ApiBindings, "GEMINI_API_KEY" | "GEMINI_MODEL">) {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const modelName = env.GEMINI_MODEL || "gemini-2.5-flash";
  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelName);
}

export function getActiveModelInfo(env: Pick<ApiBindings, "GEMINI_MODEL">) {
  const modelName = env.GEMINI_MODEL || "gemini-2.5-flash";
  return {
    provider: "google" as const,
    model: modelName,
    displayName: `Gemini (${modelName})`,
    isCloud: true,
  };
}
