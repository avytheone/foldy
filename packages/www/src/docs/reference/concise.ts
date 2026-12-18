import { t, type Text } from "../ideas.ts"
import { behavior, type Contract, type Topic } from "./contracts.ts"

// Small contracts often need one precise paragraph beside the compiler's declaration.
// Give longer explanations their own headings where the operation warrants it.
export function describe(guide: string, related: string, en: string, ru: string, options: {
  forms?: string
  resultType?: string
  keywords?: string
  notes?: Text[]
  sections?: Topic[]
} = {}): Contract {
  const { notes, sections, ...rest } = options
  return {
    summary: t(en, ru), guide, related: related.split(" ").filter(Boolean),
    sections: [...(notes?.length ? [behavior(...notes)] : []), ...(sections ?? [])],
    ...rest,
  }
}

export function dual(name: string, args: string) {
  return name + "(plan, " + args + ")\nplan.pipe(" + name + "(" + args + "))"
}

export function combine(...groups: Record<string, Contract>[]): Record<string, Contract> {
  const entries = groups.flatMap(group => Object.entries(group))
  const result = Object.fromEntries(entries)
  if (Object.keys(result).length !== entries.length) throw new Error("Duplicate API contract")
  return result
}
