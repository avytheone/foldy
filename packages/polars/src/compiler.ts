import { validateAddress, validateDropDuplicates, validateJoin, type Address, type Plan } from "@foldy/frame/adapter"
import { isLocalFilePath, parquetKind } from "@foldy/io/files"
import pl from "nodejs-polars"
import { applyAddress } from "./address.ts"
import { concatFrames, distinctFrame, dropDuplicatesFrame, joinFrames } from "./combine.ts"
import { addName, invalid, unsupported, type Apply, type Prepared, type Step } from "./shared.ts"
import { prepare } from "./steps.ts"
import { extendModel } from "./projection.ts"

const exactArithmetic = "frame.exact-rational"

function preparePlan<E, R>(plan: Plan<E, R>): Prepared {
  // Keep linear chains (including address operations) iterative; recurse only at tree nodes.
  const steps: Array<Step<E, R> | Extract<Plan<E, R>, Address | { _tag: "DropDuplicates" }>> = []
  let source: Plan<E, R> = plan
  while (source._tag === "Step" || source._tag === "Slice" || source._tag === "TakeAt" || source._tag === "Loc" ||
    source._tag === "DropDuplicates") {
    if (source.exact) unsupported(exactArithmetic)
    steps.push(source)
    const input: Plan<E, R> = source.input
    if (source._tag === "Step" && input._tag === "GroupBy") {
      const { operation } = source
      if (operation._tag !== "Summarize") invalid("groupBy requires summarize")
      if (input.exact) unsupported(exactArithmetic)
      if (input.scope !== input.input.scope || operation.keys !== input.keys) invalid("Invalid grouped summary input")
      source = input.input
    } else {
      if (source._tag === "Step" && source.operation._tag === "Summarize" && source.operation.keys !== null) {
        invalid("summarize has no groupBy input")
      }
      source = input
    }
  }
  if (source.exact || source._tag === "Arithmetic") unsupported(exactArithmetic)
  let base: Prepared
  switch (source._tag) {
    case "External": {
      const { kind, location, columns } = source.source
      if (kind !== parquetKind) unsupported(kind)
      if (!isLocalFilePath(location)) invalid("Parquet requires a local file path")
      if (columns.length === 0) invalid("Parquet requires at least one declared column")
      const declared = new Set<string>()
      for (const name of columns) addName(declared, name, "Parquet")
      const selected = [...declared]
      base = {
        names: declared,
        open: () => pl.scanParquet(location, { glob: false, hivePartitioning: false }).select(selected),
      }
      break
    }
    case "Float64Projection": {
      const projection = source.projection
      if (projection._tag === "Invalid") invalid(projection.message)
      const input = preparePlan(source.input)
      if (projection._tag === "Extend") {
        base = extendModel(input, projection.bindings, projection.columns)
        break
      }
      const { entries, scope } = projection.columns
      const select = prepare({ _tag: "Select", columns: entries }, { scope, names: input.names })
      base = { names: select.names, open: async () => select.apply(await input.open()) }
      break
    }
    case "Concat": {
      if (!Array.isArray(source.inputs) || source.inputs.length === 0) invalid("concat requires at least one input")
      const inputs = source.inputs.map(input => preparePlan(input))
      const names = inputs[0]!.names
      for (const input of inputs) {
        if (input.names.size !== names.size || [...names].some(name => !input.names.has(name))) {
          invalid("concat requires matching column names; align them with select")
        }
      }
      const selected = [...names]
      base = {
        names,
        open: async () => concatFrames(await Promise.all(inputs.map(async input => (await input.open()).select(selected))), selected),
      }
      break
    }
    case "Join": {
      const left = preparePlan(source.left), right = preparePlan(source.right)
      const names = validateJoin(source.options, left.names, right.names) ?? invalid("join requires known columns")
      const { on, how, cardinality } = source.options
      base = {
        names,
        open: async () => joinFrames(await left.open(), await right.open(), left.names, right.names, on, how, cardinality),
      }
      break
    }
    case "Distinct": {
      const input = preparePlan(source.input)
      if (!Array.isArray(source.fields)) invalid("distinct requires a list of column names")
      const names = new Set<string>()
      for (const name of source.fields) {
        addName(names, name, "distinct")
        if (!input.names.has(name)) invalid(`distinct input does not have column ${JSON.stringify(name)}`)
      }
      if (names.size === 0) for (const name of input.names) names.add(name)
      const selected = [...names]
      base = { names, open: async () => distinctFrame(await input.open(), selected) }
      break
    }
    case "GroupBy": return invalid("groupBy requires summarize")
    case "Rows": return unsupported(`frame.${source.origin ?? "fromRows"}`)
    case "Stream": return unsupported("frame.fromStream")
    case "Materialized": return unsupported("frame.materialize")
    default: {
      const tag = source._tag
      return unsupported(`frame.${tag[0]!.toLowerCase()}${tag.slice(1)}`)
    }
  }

  const pipeline: Apply[] = []
  let names = base.names
  for (let i = steps.length - 1; i >= 0; i--) {
    const instruction = steps[i]!
    if (instruction._tag === "Step") {
      const step = prepare(instruction.operation, { scope: instruction.input.scope, names })
      names = step.names
      pipeline.push(step.apply)
    } else if (instruction._tag === "DropDuplicates") {
      const { options } = instruction
      validateDropDuplicates(options, names)
      const keys = [...options.by]
      pipeline.push(frame => dropDuplicatesFrame(frame, keys, options.keep))
    } else {
      validateAddress(instruction, names)
      pipeline.push(applyAddress(instruction, names))
    }
  }
  return {
    names,
    open: async () => {
      let frame = await base.open()
      for (const apply of pipeline) frame = await apply(frame)
      return frame
    },
  }
}

/** Validates every branch against declared columns, without opening Parquet files. */
export function compile<E, R>(plan: Plan<E, R>): () => Promise<pl.LazyDataFrame> {
  const prepared = preparePlan(plan)
  return async () => prepared.open()
}
