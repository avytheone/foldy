import type { Frame, Time } from "@foldy/frame"
import type { Quality } from "@foldy/quality"
import type { Effect, Sink } from "effect"
import { expectTypeOf } from "vitest"
import { type CatalogRow, type Prepared, prepare, review } from "../examples/catalog.ts"

export function catalogContract(
  prepared: Prepared,
  input: Frame<CatalogRow, "offline", "feed">,
  output: Sink.Sink<void, Prepared, never, "disk-full", "store">,
) {
  const clean = input.pipe(prepare)
  expectTypeOf(clean).toEqualTypeOf<Frame<Prepared, "offline", "feed">>()
  expectTypeOf<Prepared["id"]>().toEqualTypeOf<number>()
  expectTypeOf<Prepared["sku"]>().toEqualTypeOf<string | null>()
  expectTypeOf<Prepared["fee"]>().toEqualTypeOf<number>()
  expectTypeOf<Prepared["magnitude"]>().toEqualTypeOf<number | null>()
  expectTypeOf<Prepared["at"]>().toEqualTypeOf<string | null>()
  expectTypeOf<Prepared["instant"]>().toEqualTypeOf<Time.Instant | null>()
  expectTypeOf<Prepared["day"]>().toEqualTypeOf<Time.CalendarDate | null>()
  expectTypeOf<Prepared["invalidAt"]>().toEqualTypeOf<boolean>()
  const audited = review(input, output)
  expectTypeOf<Effect.Error<typeof audited>>().toEqualTypeOf<"offline" | "disk-full" | Frame.Failure>()
  expectTypeOf<Effect.Services<typeof audited>>().toEqualTypeOf<"feed" | "store" | Frame.Executor>()
  type Audit = Effect.Success<typeof audited>
  expectTypeOf<Audit["before"]>().toEqualTypeOf<Quality.Profile<"sku" | "fee">>()
  expectTypeOf<Audit["after"]>().toEqualTypeOf<Audit["before"]>()
  expectTypeOf<Audit["report"]>().toEqualTypeOf<Quality.Report<"sku" | "fee">>()
  expectTypeOf<Audit["decision"]>().toEqualTypeOf<"accepted" | "QualityRejected">()
  // @ts-expect-error The snapshot and its plans cannot be retrieved from the report.
  type Plan = Audit["clean"]
  // @ts-expect-error The row keeps invalid and missing timestamps distinct.
  const day: Time.CalendarDate = prepared.day
  void day
}
