# Should the catalog be loaded?

The missing SKU rate rises from 20% to 40%. IDs 1 and 2 now share RL-7. The report rejects the batch and no rows are written.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/quality/examples/catalog.ts
```

[quality/examples/catalog.ts](https://github.com/avytheone/foldy/blob/main/packages/quality/examples/catalog.ts)

```ts
import { Effect, type Sink } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Quality } from "@foldy/quality"

export interface CatalogRow {
  id: number
  sku: string | null
  delta: number | null
  fee: number | null
  at: string | null
}

export const catalog: readonly CatalogRow[] = [
  { id: 1, sku: " rl-7 ", delta: -2, fee: 0, at: "2026-03-01T20:59:00Z" },
  { id: 2, sku: "RL-7", delta: 0, fee: null, at: "2026-03-01T21:00:00Z" },
  { id: 3, sku: "ORB", delta: 1, fee: 25, at: "2026-02-30T12:00:00Z" },
  { id: 4, sku: "   ", delta: null, fee: 0, at: null },
  { id: 5, sku: null, delta: 3, fee: 10, at: "2026-03-02T03:00:00+03:00" },
]

export const rules = {
  minRows: 1,
  columns: { sku: { required: true, unique: true } },
} satisfies Quality.Rules<"sku" | "fee">

export function prepare<E, R>(input: Frame<CatalogRow, E, R>) {
  return input.pipe(
    Frame.derive($ => ({
      sku: Text.upper(Text.trim($.sku)),
      magnitude: Num.abs($.delta),
      fee: $.fee.fillNull(0), // Only this supplier uses a missing fee to mean zero.
      instant: Time.parseInstant($.at, { onInvalid: "null" }),
    })),
    Frame.derive($ => ({
      sku: Frame.ifElse($.sku.eq(""), null, $.sku),
      invalidAt: $.at.isNotNull().and($.instant.isNull()),
      day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    })),
  )
}

export type Prepared = Frame.Row<ReturnType<typeof prepare>>

function ids<E, R>(rows: Frame<{ id: number }, E, R>) {
  return rows.pipe(
    Frame.select($ => ({ id: $.id })),
    Frame.orderBy($ => [$.id.asc()]),
    Frame.collect,
    Effect.map(matches => matches.map(row => row.id)),
  )
}

// Only the diagnostic query excludes missing keys. Keep every row in the catalog.
export function conflicts<E, R>(clean: Frame<Prepared, E, R>) {
  const known = clean.pipe(Frame.requireValues("sku"))
  const repeated = known.pipe(
    Frame.groupBy($ => ({ sku: $.sku })),
    Frame.summarize(() => ({ copies: Frame.count() })),
    Frame.where($ => $.copies.gt(1)),
  )
  return known.pipe(
    Frame.join(repeated, { on: ["sku"], how: "inner", cardinality: "many-to-one" }),
    ids,
  )
}

export function review<E, R, WriteError = never, WriteServices = never>(
  raw: Frame<CatalogRow, E, R>,
  destination?: Sink.Sink<void, Prepared, never, WriteError, WriteServices>,
) {
  // One source read, then two profiles and two diagnostic queries over the snapshot.
  return Frame.withMaterialized(raw, snapshot => Effect.gen(function*() {
    const before = yield* snapshot.pipe(Quality.profile("sku", "fee"))
    const clean = snapshot.pipe(prepare)
    const after = yield* clean.pipe(Quality.profile("sku", "fee"))
    const impact = Quality.diff(before, after)
    const report = Quality.assess(after, rules)
    const conflictIds = yield* conflicts(clean)
    const invalidAtIds = yield* clean.pipe(Frame.where($ => $.invalidAt), ids)

    const approval = yield* Effect.result(Quality.enforce(report))
    if (approval._tag === "Success" && destination) yield* Frame.run(clean, destination)
    const decision = approval._tag === "Success" ? "accepted" as const : approval.failure._tag
    return { before, after, impact, report, conflictIds, invalidAtIds, decision }
  }))
}

if (import.meta.main) {
  const program = review(Frame.fromRows(catalog)).pipe(Effect.provide(Frame.local))
  console.log(JSON.stringify(await Effect.runPromise(program), null, 2))
}
```

A normalization step can make two identifiers equal. Keep a stable row ID alongside the key you are changing. This lets you trace a count of repeats back to the affected records.

[Can we load the Side B catalog?](/foldy/docs/catalog-quality.md)

## API in this code

[`Quality.Rules`](/foldy/docs/reference/quality/Quality.Rules.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Num.abs`](/foldy/docs/reference/frame/Num.abs.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
