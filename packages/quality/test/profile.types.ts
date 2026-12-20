import { Frame, Time } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"
import { Context, Effect, Schema } from "effect"
import { expectTypeOf } from "vitest"

class Feed extends Context.Service<Feed, string>()("quality/Feed") {}
class Decoder extends Context.Service<Decoder, number>()("quality/Decoder") {}
interface Item {
  sku?: string | null
  fee: number | undefined
  active: boolean
  serial: bigint
  missing: null
  omitted: undefined
  day: Time.CalendarDate
  meta: { code: string }
  tags: readonly string[]
  untyped: unknown
  mixed: string | { code: string }
}

const selected = Quality.profile("sku", "fee")

export function profileContract(
  input: Frame<Item, "offline", Feed>,
  schema: Schema.ConstraintDecoder<Item, Decoder>,
  read: Effect.Effect<unknown, "offline", Feed>,
  dynamic: "sku" | "fee",
  variants: Frame<{ value: string } | { value: { name: string } }>,
) {
  type Result = Effect.Effect<Quality.Profile<"sku" | "fee">, "offline" | Frame.Failure, Feed | Frame.Executor>
  expectTypeOf(input.pipe(selected)).toEqualTypeOf<Result>()
  expectTypeOf(input.pipe(Quality.profile("sku", "fee"))).toEqualTypeOf<Result>()
  expectTypeOf(Quality.profile(input, "sku", "fee")).toEqualTypeOf<Result>()
  const keys = ["sku", "fee"] as const
  expectTypeOf(Quality.profile(input, ...keys)).toEqualTypeOf<Result>()
  expectTypeOf(input.pipe(Quality.profile(...keys))).toEqualTypeOf<Result>()
  const decoded = Frame.fromEffect(read, { schema }).pipe(Quality.profile("sku"))
  expectTypeOf(decoded).toEqualTypeOf<Effect.Effect<Quality.Profile<"sku">,
    "offline" | Schema.SchemaError | Frame.Failure, Feed | Decoder | Frame.Executor>>()
  const scalar = Quality.profile(input, "active", "serial", "missing", "omitted", "day")
  expectTypeOf<Effect.Success<typeof scalar>>().toEqualTypeOf<Quality.Profile<"active" | "serial" | "missing" | "omitted" | "day">>()
  // @ts-expect-error Select at least one field.
  Quality.profile(input)
  // @ts-expect-error A pipeable measurement needs names too.
  Quality.profile()
  // @ts-expect-error A field name cannot widen the source row.
  Quality.profile(input, "typo")
  // @ts-expect-error A pipeable selection checks every key.
  input.pipe(Quality.profile("sku", "typo"))
  // @ts-expect-error Never claim to measure both fields for a single dynamic name.
  Quality.profile(input, dynamic)
  // @ts-expect-error A dynamic pipe argument could select either of two different shapes.
  input.pipe(Quality.profile(dynamic))
  // @ts-expect-error Nested objects need an explicit scalar projection.
  input.pipe(Quality.profile("meta"))
  // @ts-expect-error A partly structured union is not scalar.
  Quality.profile(input, "mixed")
  // @ts-expect-error Every variant of a row must provide a scalar.
  Quality.profile(variants, "value")
  // @ts-expect-error Unknown cells need a decoder.
  Quality.profile(input, "untyped")
  // @ts-expect-error Array-valued fields are not scalar.
  Quality.profile(input, "tags")
  // @ts-expect-error A grouped query still needs a summary.
  input.pipe(Frame.groupBy($ => ({ active: $.active })), Quality.profile("active"))
}

export function reusePolicy<K extends string>(profile: Quality.Profile<K>, rules: Quality.Rules<K>): Quality.Report<K> {
  return Quality.assess(profile, rules)
}

export function reportContract(profile: Quality.Profile<"sku" | "fee">) {
  expectTypeOf(profile.rows).toEqualTypeOf<number>()
  expectTypeOf(profile.columns.sku).toEqualTypeOf<Quality.ColumnProfile>()
  expectTypeOf(profile.columns.fee.missingRate).toEqualTypeOf<number | null>()
  // @ts-expect-error Only requested fields exist on the profile.
  profile.columns.id
  // @ts-expect-error A rule cannot add a measurement.
  Quality.assess(profile, { columns: { id: { unique: true } } })
  // @ts-expect-error A rule cannot add another field even if one key is valid.
  Quality.assess(profile, { columns: { fee: { required: true }, wrong: { unique: true } } })
  const extra = { columns: { fee: { required: true }, wrong: { unique: true } } }
  // @ts-expect-error Reusable rules must also match measured columns.
  Quality.assess(profile, extra)
  // @ts-expect-error This limit is a fraction.
  Quality.assess(profile, { columns: { sku: { maxMissingRate: "10%" } } })
  // @ts-expect-error Unknown options cannot silently disable a check.
  Quality.assess(profile, { columns: { sku: { required: true, uniqe: true } } })
  const requiredSku: Quality.Rules<"sku"> = { columns: { sku: { required: true } } }
  expectTypeOf(Quality.assess(profile, requiredSku)).toEqualTypeOf<Quality.Report<"sku" | "fee">>()
  const report = Quality.assess(profile, { minRows: 1, columns: { sku: { required: true, unique: true } } })
  expectTypeOf(report).toEqualTypeOf<Quality.Report<"sku" | "fee">>()
  expectTypeOf(report.violations[0]!.actual).toEqualTypeOf<number>()
  expectTypeOf(Quality.enforce(report)).toEqualTypeOf<Effect.Effect<void, QualityRejected<"sku" | "fee">>>()
  // @ts-expect-error A profile does not imply a policy.
  Quality.enforce(profile)
  const impact = Quality.diff(profile, profile)
  if (impact._tag === "Difference") {
    expectTypeOf(impact.columns.sku.duplicates).toEqualTypeOf<number>()
    // @ts-expect-error No change was measured on this field.
    impact.columns.id
  }
}
