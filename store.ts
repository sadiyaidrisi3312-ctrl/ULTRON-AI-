export type Msg = { role: "user" | "assistant"; text: string };
export type Conv = { id: string; title: string; msgs: Msg[]; t: number };
export type Task = { id: string; text: string; done: boolean };
export type Status = { keyConfigured: boolean; accessCodeRequired: boolean; defaultModel: string };

// Model names change often. Check https://ai.google.dev/gemini-api/docs/models
// You can also override the default with the GEMINI_MODEL environment variable.
export const MODELS = [
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash (default)" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (fastest)" },
  { id: "gemini-4-argon", label: "Gemini 4 Argon (most capable)" },
];

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: ignore */
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10);
