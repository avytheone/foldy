import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { type FileWriter, Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { expect, expectTypeOf, test, vi } from "vitest"

const driver = vi.hoisted(() => vi.fn(() => { throw new Error("native driver unavailable") }))
vi.mock("nodejs-polars", () => driver())

test("defers loading the Parquet driver and reports load errors during layer construction", async () => {
  const plan = Parquet.scan<{ n: number }>("fixture.parquet", { n: true })
  expect(Frame.explain(plan).nodes[0]?.kind).toBe("file.parquet")
  const program = Frame.check(plan).pipe(Effect.provide(Polars.layerReadOnly))
  expect(driver).not.toHaveBeenCalled()
  const failure = await Effect.runPromise(Effect.flip(program))
  expect(driver).toHaveBeenCalledTimes(1)
  expect(failure).toMatchObject({ _tag: "ExecutionFailed", cause: expect.any(Error) })
})

test("only the ready-to-use layer supplies all write dependencies", () => {
  expectTypeOf(Polars.layer).toEqualTypeOf<Layer.Layer<Frame.Executor, Frame.ExecutionFailed>>()
  expectTypeOf(Polars.layerReadOnly).toEqualTypeOf<Layer.Layer<Frame.Executor, Frame.ExecutionFailed>>()
  expectTypeOf(Polars.layerWithoutDependencies).toEqualTypeOf<Layer.Layer<Frame.Executor, Frame.ExecutionFailed, FileWriter>>()
})
