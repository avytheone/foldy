import { Context } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

class Source extends Context.Service<Source, number>()("test/arithmetic/Source") { }

export function arithmeticContract(input: Frame<{ readonly n: number | null }, "read-error", Source>) {
  const apply = Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })
  expectTypeOf(input.pipe(apply)).toEqualTypeOf<typeof input>()
  // @ts-expect-error A decimal spelling does not specify the original bits of a number.
  Frame.withArithmetic({ mode: "exact-rational", inputs: "decimal" })
  // @ts-expect-error The executor must honor the requested arithmetic mode.
  Frame.withArithmetic({ mode: "approximate", inputs: "binary64-exact" })
}
