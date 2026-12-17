import { Frame } from "@foldy/frame"
import { Context } from "effect"
import { expectTypeOf } from "vitest"

class Archive extends Context.Service<Archive, string>()("test/explain/Archive") { }

export function explainContract(report: Frame<{ readonly id: string }, "archive-error", Archive>) {
  const view = Frame.explain(report)
  expectTypeOf(view).toEqualTypeOf<Frame.PlanView>()
  expectTypeOf<Frame.PlanView>().toEqualTypeOf<{
    readonly root: string
    readonly nodes: ReadonlyArray<Frame.PlanNodeView>
    readonly requires: ReadonlyArray<string>
  }>()
  expectTypeOf<Frame.PlanNodeView>().toEqualTypeOf<{
    readonly id: string
    readonly kind: string
    readonly name?: string
    readonly inputs: ReadonlyArray<string>
    readonly fields: ReadonlyArray<string>
  }>()
}
