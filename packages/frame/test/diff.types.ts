import { Context, type Effect } from "effect"
import { type DiffRow, type Executor, Frame, type FrameError } from "@foldy/frame"
import { expectTypeOf } from "vitest"

class Morning extends Context.Service<Morning, string>()("test/diff/Morning") { }
class Evening extends Context.Service<Evening, string>()("test/diff/Evening") { }
declare const metadata: unique symbol
interface First { route?: "M2" | null; delay?: number | null; note: string;[metadata]: number }
interface Second { route: "T7" | undefined; delay: "confirmed";[metadata]: number }

export function diffContract(first: Frame<First, "morning-error", Morning>, second: Frame<Second, "evening-error", Evening>) {
  const changes = Frame.diff(first, second, { key: ["route"], compare: ["delay"] })
  expectTypeOf(first.pipe(Frame.diff(second, { key: ["route"], compare: ["delay"] }))).toEqualTypeOf<typeof changes>()
  type Row = DiffRow<{ route: "M2" } | { route: "T7" }, { delay?: number | null }, { delay: "confirmed" }>
  type Errors = "morning-error" | "evening-error" | FrameError
  type Services = Morning | Evening | Executor
  const read = Frame.collect(changes)
  type Read = Effect.Effect<ReadonlyArray<Row>, Errors, Services>
  expectTypeOf(read).toExtend<Read>()
  expectTypeOf<Read>().toExtend<typeof read>()

  // @ts-expect-error A diff requires a key.
  Frame.diff(first, second, { key: [], compare: [] })
  // @ts-expect-error Only the morning report includes note.
  Frame.diff(first, second, { key: ["route"], compare: ["note"] })
  // @ts-expect-error The input to this pipeline has no note column.
  second.pipe(Frame.diff(first, { key: ["route"], compare: ["note"] }))
  // @ts-expect-error Both inputs need string column names.
  Frame.diff(first, second, { key: [metadata], compare: [] })
}
