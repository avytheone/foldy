import type { Contract } from "./contracts.ts"
import { distributions } from "./distributions.ts"
import { expressions } from "./expressions.ts"
import { optics } from "./optics.ts"
import { note, type Note } from "./field.ts"

// These properties have full reference pages. Reuse the same explanation and
// let the reader jump straight to the method's own executable example.
function members(group: Record<string, Contract>, prefix: string, keys?: string) {
  const selected = keys?.split(" ")
  const entries = Object.entries(group).filter(([name]) => name.startsWith(prefix + "."))
  return Object.fromEntries(entries.flatMap(([name, contract]) => {
    const field = name.slice(prefix.length + 1)
    if (selected && !selected.includes(field)) return []
    return [[field, { text: contract.summary, example: name }]]
  })) as Record<string, Note>
}

const probability = {
  ...members(distributions, "law", "cdf survival quantile inverseSurvival draw sample"),
  name: note("Name of the probability family, for example `normal`.", "Название семейства распределений, например `normal`."),
  mean: note("Theoretical expectation. A law without a finite mean has `null` here.",
    "Математическое ожидание. Если у распределения нет конечного среднего, здесь будет `null`."),
  variance: note("Theoretical variance, in squared units. `null` if it has no finite value.",
    "Теоретическая дисперсия в квадрате исходных единиц. При отсутствии конечного значения равна `null`."),
}
const kind = note("Discriminant of the law. Use `law.pdf` for a continuous density and `law.pmf` for a discrete mass.",
  "Тип распределения. У непрерывного распределения плотность даёт `law.pdf`, у дискретного вероятность отдельного значения даёт `law.pmf`.")

export const receiverFields = {
  "Frame.Expr": members(expressions, "expr"),
  "Frame.Field": members(optics, "field"),
  "Frame.FieldSelection": members(optics, "selection"),
  Condition: members(optics, "condition"),
  ProbabilityDistribution: probability,
  Distribution: { ...probability, kind },
  ContinuousDistribution: { ...probability, kind, ...members(distributions, "law", "pdf logPdf") },
  DiscreteDistribution: { ...probability, kind, ...members(distributions, "law", "pmf logPmf") },
}
