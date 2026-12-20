import { Data, Effect } from "effect"
import type { Report } from "./assess.ts"

export class QualityRejected<K extends string = string> extends Data.TaggedError("QualityRejected")<{
  readonly report: Report<K>
}> {
  override get message() { return "Quality checks failed: " + this.report.violations.length }
}

/** Explicitly refuse a failed report. No input, executor or new measurement is required. */
export function enforce<K extends string>(report: Report<K>): Effect.Effect<void, QualityRejected<K>> {
  return report.passed ? Effect.void : Effect.fail(new QualityRejected({ report }))
}
