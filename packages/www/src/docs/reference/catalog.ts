import { guides } from "../routes.ts"
import { quality } from "./quality.ts"
import { forecasts } from "./forecast.ts"
import { statsAdapter } from "./stats-adapter.ts"
import { modelApi } from "./model-api.ts"
import { regression } from "./regression.ts"
import { tests } from "./tests.ts"
import { summaries } from "./summaries.ts"
import { statsCore } from "./stats-core.ts"
import { distributions } from "./distributions.ts"
import { parquet } from "./parquet.ts"
import { writers } from "./writers.ts"
import { readers } from "./readers.ts"
import { frameAdapter } from "./frame-adapter.ts"
import { frameErrors } from "./frame-errors.ts"
import { execution } from "./execution.ts"
import { frameTypes } from "./frame-types.ts"
import { optics } from "./optics.ts"
import { combining } from "./combining.ts"
import { rows } from "./rows.ts"
import { aggregates } from "./aggregates.ts"
import { expressions } from "./expressions.ts"
import { preparation } from "./preparation.ts"
import { combine } from "./concise.ts"
import type { Exposure, SymbolInfo } from "./extract.ts"
import { notes, propertyAliases } from "./properties.ts"
import { scanUses } from "../usage.ts"
import { queries } from "./queries.ts"
import { fundamentals, type Contract } from "./contracts.ts"
import { programs, type Program } from "./programs.ts"

export type Reference = SymbolInfo & { contract: Contract; program: Program }
export const importLine = (entry: Exposure) =>
  'import ' + (entry.access === "type" || entry.access === "typeof" ? "type " : "") +
    '{ ' + entry.binding + ' } from "' + entry.module + '"'
const contracts = combine(
  fundamentals, queries, rows, expressions, preparation, aggregates, combining, optics, execution,
  frameTypes, frameErrors, frameAdapter, readers, writers, parquet, quality,
  statsCore, summaries, distributions, tests, regression, modelApi, statsAdapter, forecasts,
)
export const { inventory, mentions, inferences } = scanUses()
const names = new Set(inventory.map(r => r.name))
const examples = new Map<string, Program>()
for (const program of programs) {
  for (const name of program.symbols) {
    if (!names.has(name) || examples.has(name)) throw new Error("Unmatched or duplicate example for " + name)
    examples.set(name, program)
  }
}
for (const name of Object.keys(contracts)) if (!names.has(name)) throw new Error("Stale API contract for " + name)

export const references: Reference[] = inventory.map(entry => {
  const { name } = entry
  const contract = contracts[name]
  const program = examples.get(name)
  if (!contract || !program) throw new Error("Missing API contract or example for " + name)
  if (!guides.some(g => g.slug === contract.guide)) throw new Error("Unknown guide for " + name + " → " + contract.guide)
  for (const related of contract.related) {
    if (!names.has(related)) throw new Error("Unknown related symbol " + name + " → " + related)
  }
  return { ...entry, contract, program }
})
export const byName = new Map(references.map(entry => [entry.name, entry]))
export const byPath = new Map(references.map(entry => [entry.path, entry]))
export function publicUses(path: string) {
  const used = [...mentions.get(path) ?? []].map(name => byName.get(name)!)
  // Namespaces would add "Frame" next to every Frame.* operation.
  return used.filter(ref => ref.kind !== "namespace" || !used.some(other => other.name.startsWith(ref.name + ".")))
}
if (new Set(references.map(r => r.path.toLowerCase())).size !== references.length || byName.size !== references.length) {
  throw new Error("Public symbol or URL collision. Choose distinct canonical names and paths.")
}

export function relatedTypes(entry: SymbolInfo) {
  return [...new Set(Object.values(entry.types))].flatMap(name => byName.get(name) ?? [])
}

export const namespaceMembers = (entry: SymbolInfo) => entry.kind === "namespace"
  ? references.filter(r => r.name.startsWith(entry.name + ".") && r.name.split(".").length === 2)
  : []

export const isService = (entry: SymbolInfo) => entry.name === "Frame.Executor" || entry.name === "FileWriter"

// An instantiated single-measure shorthand can reduce to (field: never).
// Keep the full set in the machine-readable output, and label impossible calls in the UI.
export const callable = (entry: SymbolInfo) => isService(entry)
  ? [] : entry.signatures.filter(call => !call.signature.includes("(field: never)"))

export const propertyLinks = new Map<string, { ref: Reference; key: string }>()
for (const ref of references) {
  const keys = new Set(ref.fields.map(f => f.name))
  for (const key of keys) {
    if (!notes[ref.name]?.[key]) throw new Error("Missing field description for " + ref.name + "." + key)
    propertyLinks.set(ref.name + "." + key, { ref, key })
  }
  for (const [alias, key] of Object.entries(propertyAliases(ref.name) ?? {})) {
    if (propertyLinks.has(alias) || byName.has(alias)) throw new Error("Ambiguous member alias " + alias)
    propertyLinks.set(alias, { ref, key })
  }
  for (const [key, info] of Object.entries(notes[ref.name] ?? {})) {
    if (!keys.has(key)) throw new Error("Missing property " + ref.name + "." + key)
    if (info.example && !byName.has(info.example)) throw new Error("Missing example " + info.example)
  }
}
for (const name of Object.keys(notes)) if (!byName.has(name)) throw new Error("Unknown property owner " + name)

const receivers: Record<string, string> = {
  "Frame.Expr": "expr", "Frame.Field": "field", "Frame.FieldSelection": "selection", Condition: "condition",
  Distribution: "law", ContinuousDistribution: "law", DiscreteDistribution: "law", ProbabilityDistribution: "law",
}
export const fieldReference = (entry: SymbolInfo, field: string) => {
  const prefix = receivers[entry.name]
  return prefix ? byName.get(prefix + "." + field) : undefined
}
export const instanceMembers = (entry: SymbolInfo) =>
  entry.fields.flatMap(f => fieldReference(entry, f.name) ?? [])

const receiverTypes = {
  field: "Frame.Field<S, K>",
  selection: "Frame.FieldSelection<K, V>",
  condition: "Condition<A>",
  expr: "Frame.Expr<A, P>",
}
export function receiver(entry: SymbolInfo) {
  if (entry.access !== "instance") return
  const [name, method] = entry.name.split(".")
  const type = name === "law"
    ? ["pdf", "logPdf"].includes(method!) ? "ContinuousDistribution"
      : ["pmf", "logPmf"].includes(method!) ? "DiscreteDistribution" : "ProbabilityDistribution"
    : receiverTypes[name as keyof typeof receiverTypes]
  return { name: name!, type, target: byName.get(type.split("<")[0]!)! }
}
