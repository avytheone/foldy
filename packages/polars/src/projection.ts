import { DataViolation } from "@foldy/frame"
import type { ScopedColumns } from "@foldy/frame/adapter"
import pl, { type DataType } from "nodejs-polars"
import { addName, invalid, numberTypes, type Prepared, unsupported } from "./shared.ts"
import { prepare } from "./steps.ts"

// Model projections work in finite Float64. Check before narrowing an
// integer, or a driver could silently round Int64 predictor values.
async function checkFinite(frame: pl.LazyDataFrame, names: readonly string[], phase: "binding" | "result") {
  const schema: Readonly<Record<string, DataType>> = (await frame.select([...names]).limit(0).collect()).schema
  const checks = names.map(name => {
    const type = schema[name]!.variant
    if (type !== "Null" && !numberTypes[type]) unsupported(`model ${phase} on physical ${type} input`)
    const value = pl.col(name).cast(pl.Float64)
    return value.isNull().or(value.isFinite().not())
  })
  if ((await frame.filter(checks.reduce((a, b) => a.or(b))).limit(1).collect()).height > 0) {
    throw new DataViolation({ rule: `finite-projection-${phase}`, message: `Model ${phase} must be a finite number` })
  }
}

/** Bind predictors under fresh names so aliases cannot overwrite input
 * fields. Both the binding and the scoring step stay in the lazy plan. */
export function extendModel(input: Prepared, bindings: ScopedColumns, outputs: ScopedColumns): Prepared {
  const names = new Set(input.names)
  const resultNames = outputs.entries.map(([name]) => {
    if (input.names.has(name)) invalid(`Projection column ${JSON.stringify(name)} already exists in the input`)
    addName(names, name, "projection")
    return name
  })
  if (!bindings.entries.length || !resultNames.length) invalid("Model projections need bindings and outputs")
  const aliases = new Map<string, string>()
  let next = 0
  const columns = bindings.entries.map(([key, expression]) => {
    if (aliases.has(key)) invalid("Model predictor names must be unique")
    let name = `_foldy_${next++}`
    while (names.has(name)) name = `_foldy_${next++}`
    aliases.set(key, name)
    return [name, expression] as const
  })
  const bind = prepare({ _tag: "Derive", columns }, { scope: bindings.scope, names: input.names })
  const project = prepare({ _tag: "Derive", columns: outputs.entries }, {
    scope: outputs.scope, names: new Set(aliases.keys()), bindings: aliases,
  })
  const temporary = [...aliases.values()]
  return {
    names,
    open: async () => {
      const bound = await bind.apply(await input.open())
      await checkFinite(bound, temporary, "binding")
      const scored = await project.apply(bound)
      await checkFinite(scored, resultNames, "result")
      return scored.select([...names])
    },
  }
}
