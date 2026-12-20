// Compiled again by pack:local as an independent NodeNext declaration consumer.
import { Frame, Text } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"
import { Effect } from "effect"

export const measure = Quality.profile("sku", "fee")
export const rules = { minRows: 1, columns: { sku: { required: true, unique: true } } } satisfies Quality.Rules<"sku" | "fee">

export function audit<E, R>(input: Frame<{ sku?: string | null; fee: number | null }, E, R>) {
  return Frame.withMaterialized(input, snapshot => Effect.gen(function*() {
    const before = yield* snapshot.pipe(measure)
    const clean = snapshot.pipe(Frame.derive($ => ({ sku: Text.trim($.sku), fee: $.fee.fillNull(0) })))
    const after = yield* Quality.profile(clean, "fee", "sku")
    const report = Quality.assess(after, rules)
    yield* Quality.enforce(report)
    return { before, after, report, change: Quality.diff(before, after) }
  }))
}

export const example = audit(Frame.fromRows([{ sku: " X ", fee: null }]))
export const rejected = (error: QualityRejected) => error.report.violations
