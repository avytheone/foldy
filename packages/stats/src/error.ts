import { Data } from "effect"

export class StatsError extends Data.TaggedError("StatsError")<{
  readonly message: string
  readonly cause?: unknown
}> { }
