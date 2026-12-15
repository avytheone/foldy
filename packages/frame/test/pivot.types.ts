import { Context } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

class Source extends Context.Service<Source, string>()("test/pivot/Source") { }

interface Count {
  readonly route: string
  readonly kind: string | null
  readonly value: bigint | null
  readonly day: string
}

export function pivotContract(input: Frame<Count, "source-error", Source>) {
  const pivot = Frame.pivot({ index: ["route"], columns: "kind", values: "value", levels: ["known", "missing"], fill: 0 })
  interface Row {
    readonly route: string
    readonly known: bigint | null | 0
    readonly missing: bigint | null | 0
  }
  expectTypeOf(input.pipe(pivot)).toEqualTypeOf<Frame<Row, "source-error", Source>>()

  // @ts-expect-error Pivot requires every referenced input field.
  pivot(Frame.fromRows([{ route: "T7", kind: "known" }]))
  // @ts-expect-error Categories must be strings or null.
  pivot(Frame.fromRows([{ route: "T7", kind: 1, value: 2n }]))
}
