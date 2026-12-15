import { Context } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

class Source extends Context.Service<Source, string>()("test/unpivot/Source") { }
declare const notes: unique symbol

interface Schedule {
  readonly route: string
  readonly [notes]: string
  readonly morning: number | null
  readonly evening: boolean | undefined
}

export function unpivotContract(input: Frame<Schedule, "source-error", Source>) {
  const unpivot = Frame.unpivot({ columns: ["morning", "evening"], namesTo: "shift", valuesTo: "delay" })
  const shifts = input.pipe(unpivot)
  type Row = {
    readonly route: string
    readonly [notes]: string
    readonly shift: "morning" | "evening"
    readonly delay: number | boolean | null | undefined
  }
  expectTypeOf(shifts).toEqualTypeOf<Frame<Row, "source-error", Source>>()

  const pivot = Frame.pivot({ index: ["route"], columns: "shift", values: "delay", levels: ["morning", "evening"], fill: null })
  expectTypeOf(shifts.pipe(pivot, unpivot)).toEqualTypeOf<Frame<Omit<Row, typeof notes>, "source-error", Source>>()

  // @ts-expect-error Each selected column must exist on the input row type.
  unpivot(Frame.fromRows([{ route: "T7", morning: 1 }]))
  // @ts-expect-error An empty list selects no cells.
  Frame.unpivot({ columns: [], namesTo: "shift", valuesTo: "delay" })
}
