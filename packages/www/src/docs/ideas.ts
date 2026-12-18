import type { Language } from "./routes.ts"

export type Text = Readonly<Record<Language, string>>
export const t = (en: string, ru: string): Text => ({ en, ru })
export const option = (label: Text, answer: Text | string, note: Text) =>
  ({ label, answer: typeof answer === "string" ? t(answer, answer) : answer, note })
type Choice = ReturnType<typeof option>
export const idea = (title: Text, prompt: Text, first: Choice, second: Choice, third?: Choice) =>
  ({ title, prompt, options: third ? [first, second, third] : [first, second] })
export type Idea = ReturnType<typeof idea>

// Each example follows its own plain-language explanation. Preserve it in
// the Markdown for GitHub, and reuse it in runnable examples and search.
export function explanations(source: string) {
  const paragraphs = source.trim().split(/\n\s*\n/)
  return paragraphs.flatMap((p, index) => {
    const key = /^<!-- idea:([a-z-]+) -->$/.exec(p)?.[1]
    if (!key) return []
    const text = paragraphs[index - 1]
    if (!text || /^(#|\||<|```)/.test(text)) throw new Error("Missing explanation for " + key)
    return [{ key, text: plainText(text) }]
  })
}

export function plainText(text: string) {
  return text.replace(/<!--[^]*?-->/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ")
}
