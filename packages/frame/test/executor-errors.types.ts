import { Effect, Stream } from "effect"
import { expectTypeOf } from "vitest"
import { ExportDenied, Frame, Sink, UnsupportedOperation, type Executor, type FrameError } from "@foldy/frame"

export function executorErrorsContract<R>(report: Frame<{ delay: number }, "offline", R>) {
  expectTypeOf(Frame.write(report, Sink.file("parquet", "report.parquet"))).toEqualTypeOf<Effect.Effect<void, "offline" | FrameError, Executor | R>>()
  expectTypeOf(new UnsupportedOperation({ operation: "frame.window" })._tag).toEqualTypeOf<"UnsupportedOperation">()
  expectTypeOf(new ExportDenied({ message: "Export denied" })._tag).toEqualTypeOf<"ExportDenied">()
  type Other = Exclude<FrameError, UnsupportedOperation | ExportDenied>
  const result = Frame.collect(report).pipe(Effect.catchTags({
    UnsupportedOperation: error => {
      expectTypeOf(error).toEqualTypeOf<UnsupportedOperation>()
      return Effect.succeed(error.operation)
    },
    ExportDenied: error => {
      expectTypeOf(error).toEqualTypeOf<ExportDenied>()
      return Effect.succeed(error.message)
    },
  }))
  expectTypeOf(result).toEqualTypeOf<Effect.Effect<ReadonlyArray<{ delay: number }> | string, Other | "offline", Executor | R>>()
  const streamed = Frame.stream(report).pipe(Stream.catchTag("ExportDenied", () => Stream.empty))
  expectTypeOf(streamed).toEqualTypeOf<Stream.Stream<{ delay: number }, Exclude<FrameError, ExportDenied> | "offline", Executor | R>>()
}
