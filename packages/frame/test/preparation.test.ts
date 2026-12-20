import { expect, layer } from "@effect/vitest"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Effect } from "effect"

layer(Frame.local)("Preparing values", it => {
  it.effect("keeps raw values, nested field names, blanks and missing cells separate", () => Effect.gen(function*() {
    type Row = { meta?: { trim: string; abs: number; str: string; dt: string } | null }
    const data = Frame.fromRows<Row>([
      { meta: { trim: "\uFEFF \tstraße\u00a0", abs: -2, str: "İΣΟΣ АБВ", dt: "2024-02-29" } },
      { meta: { trim: "  ", abs: -0, str: "", dt: "2026-02-29" } },
      { meta: null }, {},
    ])
    const clean = data.pipe(Frame.select($ => ({
      sku: Text.upper(Text.trim($.meta.trim)),
      magnitude: Num.abs($.meta.abs),
      label: Text.lower($.meta.str),
      day: Time.parseDate($.meta.dt, { onInvalid: "null" }),
    })))
    const missing = { sku: null, magnitude: null, label: null, day: null }
    expect(yield* Frame.collect(clean)).toEqual([
      { sku: "STRASSE", magnitude: 2, label: "i\u0307σος абв", day: "2024-02-29" },
      { sku: "", magnitude: 0, label: "", day: null }, missing, missing,
    ])
  }))

  it.effect("applies scalar operations after aggregation and keeps exact intermediate fractions", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ name: " x ", n: -1, at: "2026-03-01T21:00:00Z" }])
    const tiny = 2 ** -54
    const plan = input.pipe(
      Frame.derive($ => ({ magnitude: Num.abs($.n.sub(tiny)) })),
      Frame.summarize($ => ({
        name: Text.upper(Text.trim(Frame.min($.name))),
        delta: Num.abs(Frame.sum($.n).sub(tiny)).sub(1),
        kept: Frame.sum($.magnitude).sub(1),
        day: Time.localDate(Time.parseInstant(Frame.min($.at)), { timeZone: "Europe/Moscow" }),
      })),
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
    )
    expect(yield* Frame.collect(plan)).toEqual([{ name: "X", delta: tiny, kept: tiny, day: "2026-03-02" }])
  }))

  it.effect("checks scopes and configuration without evaluating the source or exposing literal values", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => { reads++; return [{ sku: "a", n: 1, at: "bad" }] }))
    let other!: Frame.Expr<string>
    Frame.select(Frame.fromRows([{ sku: "other" }]), $ => ({ saved: other = $.sku }))
    const valid = input.pipe(
      Frame.where($ => Text.lower($.sku).eq("secret")),
      Frame.orderBy($ => [Num.abs($.n).desc()]),
      Frame.groupBy($ => ({ sku: Text.trim($.sku) })),
      Frame.summarize($ => ({ at: Time.parseInstant(Frame.min($.at)) })),
      Frame.derive($ => ({ day: Time.localDate($.at, { timeZone: "UTC" }) })),
    )
    const view = Frame.explain(valid)
    expect(view.requires).toEqual(expect.arrayContaining(["expr.lower", "expr.abs", "expr.trim", "expr.parseInstant", "expr.localDate"]))
    expect(JSON.stringify(view)).not.toContain("secret")
    yield* Frame.check(valid)
    for (const invalid of [
      input.pipe(Frame.select(() => ({ sku: Text.upper(other) }))),
      input.pipe(Frame.select(() => ({ day: Time.parseDate(other) }))),
      input.pipe(Frame.select($ => ({ day: Time.localDate(Time.parseInstant($.at), { timeZone: "Bad/Zone" }) }))),
      input.pipe(Frame.select($ => ({ day: Time.parseDate($.at, { onInvalid: "ignore" as never }) }))),
    ]) {
      expect(yield* Effect.flip(Frame.check(invalid))).toBeInstanceOf(Frame.InvalidPlan)
      expect(yield* Effect.flip(Frame.collect(invalid))).toBeInstanceOf(Frame.InvalidPlan)
    }
    expect(reads).toBe(0)
  }))
})
