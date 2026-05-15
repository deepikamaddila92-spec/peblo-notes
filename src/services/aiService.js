import { assertGeminiConfig, config, isGeminiConfigured } from "../lib/config.js";
import { ServiceError } from "../lib/errors.js";

/** @typedef {'summary' | 'actions' | 'title'} AiTaskType */

const PROMPTS = {
  summary: (content) =>
    `Summarise this note in 2-3 sentences. Return only the summary text.\n\n${content}`,
  actions: (content) =>
    `Extract action items from this note as a JSON array of strings. Return only valid JSON, no markdown or explanation.\n\n${content}`,
  title: (content) =>
    `Suggest a concise, professional title for this note (5 words max). Return only the title text.\n\n${content}`,
};

/**
 * @param {AiTaskType} type
 * @param {string} content
 */
function buildPrompt(type, content) {
  const trimmed = content?.trim();
  if (!trimmed) {
    throw new ServiceError("Note content is required for AI generation", {
      code: "EMPTY_CONTENT",
      status: 400,
    });
  }
  return PROMPTS[type](trimmed);
}

/**
 * Call Google Gemini generateContent API.
 * @param {string} prompt
 */
async function callGemini(prompt) {
  const { apiKey, model, apiBase } = assertGeminiConfig();
  const url = `${apiBase}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1024,
      },
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    const message =
      data?.error?.message ||
      data?.error?.status ||
      "Gemini API request failed";
    throw new ServiceError(message, {
      code: "GEMINI_UPSTREAM",
      status: res.status >= 400 ? res.status : 502,
      cause: data,
    });
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    throw new ServiceError("Empty response from Gemini", {
      code: "GEMINI_EMPTY",
      status: 502,
    });
  }

  return text;
}

/**
 * @param {string} raw
 * @returns {string[]}
 */
function parseActionItems(raw) {
  const cleaned = raw.replace(/```json|```/gi, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
  } catch {
    /* fall through */
  }
  return cleaned
    .split("\n")
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
}

/**
 * Unified AI entry point used by API routes and server actions.
 * @param {AiTaskType} type
 * @param {string} content
 */
export async function generateAI(type, content) {
  if (!isGeminiConfigured()) {
    throw new ServiceError(
      "GEMINI_API_KEY is not configured. Add it to your environment variables.",
      { code: "MISSING_GEMINI_KEY", status: 503 },
    );
  }

  const prompt = buildPrompt(type, content);
  const text = await callGemini(prompt);

  if (type === "actions") {
    return { text, actionItems: parseActionItems(text) };
  }

  return { text };
}

/** @param {string} content */
export async function generateSummary(content) {
  const { text } = await generateAI("summary", content);
  return text;
}

/** @param {string} content */
export async function extractActionItems(content) {
  const { text, actionItems } = await generateAI("actions", content);
  return { text, actionItems: actionItems ?? parseActionItems(text) };
}

/** @param {string} content */
export async function suggestTitle(content) {
  const { text } = await generateAI("title", content);
  return text.trim();
}

export { isGeminiConfigured, config as aiConfig };
