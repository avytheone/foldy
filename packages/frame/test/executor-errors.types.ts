import { Effect, Stream } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

export function executorErrorsContract<R>(report: Frame<{ delay: number }, "offline", R>) {
  expectTypeOf(Frame.write(report, Frame.fileTarget("parquet", "report.parquet"))).toEqualTypeOf<Effect.Effect<void, "offline" | Frame.Failure, Frame.Executor | R>>()
  expectTypeOf(new Frame.UnsupportedOperation({ operation: "frame.window" })._tag).toEqualTypeOf<"UnsupportedOperation">()
  expectTypeOf(new Frame.ExportDenied({ message: "Export denied" })._tag).toEqualTypeOf<"ExportDenied">()
  type Other = Exclude<Frame.Failure, Frame.UnsupportedOperation | Frame.ExportDenied>
  const result = Frame.collect(report).pipe(Effect.catchTags({
    UnsupportedOperation: error => {
      expectTypeOf(error).toEqualTypeOf<Frame.UnsupportedOperation>()
      return Effect.succeed(error.operation)
    },
    ExportDenied: error => {
      expectTypeOf(error).toEqualTypeOf<Frame.ExportDenied>()
      return Effect.succeed(error.message)
    },
  }))
  expectTypeOf(result).toEqualTypeOf<Effect.Effect<ReadonlyArray<{ delay: number }> | string, Other | "offline", Frame.Executor | R>>()
  const streamed = Frame.stream(report).pipe(Stream.catchTag("ExportDenied", () => Stream.empty))
  expectTypeOf(streamed).toEqualTypeOf<Stream.Stream<{ delay: number }, Exclude<Frame.Failure, Frame.ExportDenied> | "offline", Frame.Executor | R>>()
}
