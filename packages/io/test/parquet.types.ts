import type { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { expectTypeOf } from "vitest"

type Sale = { readonly title: string; readonly units: number | null }
const sales = Parquet.scan<Sale>("sales.parquet", { title: true, units: true })
const target = Parquet.target("report.parquet")
expectTypeOf(sales).toEqualTypeOf<Frame<Sale>>()
expectTypeOf(Frame.collect(sales)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Sale>, Frame.Failure, Frame.Executor>>()
expectTypeOf(sales.pipe(Frame.write(target))).toEqualTypeOf<Effect.Effect<void, Frame.Failure, Frame.Executor>>()

// @ts-expect-error All declared fields must be selected.
Parquet.scan<Sale>("sales.parquet", { title: true })
// @ts-expect-error Only fields of the requested row belong in the selection.
Parquet.scan<Sale>("sales.parquet", { title: true, units: true, price: true })
// @ts-expect-error The native target supports create and replace.
Parquet.target("report.parquet", { mode: "append" })
// @ts-expect-error A native target is not a row sink.
Frame.run(sales, target)
