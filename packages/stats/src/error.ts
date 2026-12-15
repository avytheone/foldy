import { Data, Effect } from "effect"

export type StatsErrorReason = "InvalidArgument" | "InvalidObservation" | "InsufficientData" |
  "ConstantSample" | "SingularDesign" | "NoConvergence" | "NumericRange" | "SelectorFailed"

export class StatsError extends Data.TaggedError("StatsError")<{
  readonly message: string
  readonly reason: StatsErrorReason
  readonly row?: number
  readonly column?: string
  readonly cause?: unknown
}> { }

export function fail(reason: StatsErrorReason, message: string): never {
  throw new StatsError({ reason, message })
}

/** Expected domain errors enter the error channel. Programming defects stay defects. */
export const calculation = <A>(run: () => A) => Effect.try({
  try: run,
  catch: cause => {
    if (cause instanceof StatsError) return cause
    throw cause
  },
})

export function finite(value: number, name: string): number {
  if (!Number.isFinite(value)) fail("InvalidArgument", `${name} must be a finite number`)
  return value
}

export function positive(value: number, name: string): number {
  if (!(finite(value, name) > 0)) fail("InvalidArgument", `${name} must be positive`)
  return value
}

export function probability(value: number, name: string, open = false): number {
  if (!Number.isFinite(value) || (open ? value <= 0 || value >= 1 : value < 0 || value > 1)) {
    fail("InvalidArgument", `${name} must be in ${open ? "(0, 1)" : "[0, 1]"}`)
  }
  return value
}

export function result(value: number, name: string): number {
  if (!Number.isFinite(value)) fail("NumericRange", `${name} is outside the finite Float64 range`)
  return value
}
