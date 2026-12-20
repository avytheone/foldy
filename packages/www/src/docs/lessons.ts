import type { Idea } from "./ideas.ts"
import { rowLessons } from "./rows.ts"
import { statsLessons } from "./statistics.ts"
import { forecastLessons } from "./forecasting.ts"

const lessons = new Map<string, Idea>(Object.entries({ ...rowLessons, ...statsLessons, ...forecastLessons }))
export function lesson(key: string) {
  const found = lessons.get(key)
  if (!found) throw new Error("Unknown concept " + key)
  return found
}

// A guide can explain several techniques. Pick the one the program actually uses.
const focus: Record<string, string> = {
  "frame/ordered-window": "fill-direction",
  "frame/filter-joins": "join-filter",
  "frame/delivery": "diff", "frame/concat": "concat", "frame/indexing": "index", "frame/quantile": "quantile",
  "stats/listening-time": "tail", "stats/weekly-interval": "bootstrap", "stats/release-profile": "pca",
  "stats/holdout": "holdout", "stats/forecast": "interval", "stats/traffic": "joint", "stats/booth-hours": "exposure",
  "forecast/relay": "seasonal", "forecast/components": "season", "forecast/next-week": "totals",
}

export function exampleIdea(example: { pkg: string; name: string }, items: { key: string; text: string }[]) {
  const key = focus[example.pkg + "/" + example.name]
  const match = key ? items.find(item => item.key === key) : items[0]
  if (!match) throw new Error("Missing concept for example " + example.name)
  return match
}
