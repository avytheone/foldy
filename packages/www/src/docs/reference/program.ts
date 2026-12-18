export interface Program {
  symbols: string[]
  code: string
  expected: unknown
  alternate?: { style: "direct" | "pipe"; code: string }
}
export const example = (names: string, code: string, expected: unknown): Program =>
  ({ symbols: names.split(" "), code: code.trim(), expected })

export const localRows = (names: string, setup: string, expected: unknown, effect = "Effect"): Program =>
  example(names, `import { ${effect} } from "effect"
import { Frame } from "@foldy/frame"

${setup}

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, expected)
