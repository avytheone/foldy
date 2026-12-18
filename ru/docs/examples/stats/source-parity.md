# Сверить четыре источника

Массив, CSV, JSONL и Parquet дают одинаковые дневные доли. День без известных количеств остаётся в таблице.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/source-parity.ts
```

[stats/examples/source-parity.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/source-parity.ts)

```ts
import { join } from "node:path"
import { Frame } from "@foldy/frame"
import { Destination, Parquet, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import { Stats } from "@foldy/stats"
import { Effect, FileSystem, Layer, Schema, Stream } from "effect"
import pl from "nodejs-polars"

const keys = { shop: Schema.String, week: Schema.String, day: Schema.String }
const units = Schema.NullOr(Schema.Finite)
const observation = Schema.Struct({ ...keys, units })
// The CSV contract uses a JSON number for units and the literal null for an unknown count.
const csvObservation = Schema.Struct({ ...keys, units: Schema.fromJsonString(units) })
type Observation = typeof observation.Type

export const assessShop = Effect.fn("assessShop")(function*<E, R>(
  input: Frame<Observation, E, R>, shop: string, maxDays: number,
) {
  const days = yield* input.pipe(
    Frame.where($ => $.shop.eq(shop)),
    Frame.groupBy($ => ({ week: $.week, day: $.day })),
    Frame.summarize($ => ({ bulkShare: Frame.share($.units.gt(5)) })),
    Frame.orderBy($ => [$.day.asc(), $.week.asc()]),
    Frame.collect({ maxRows: maxDays }),
  )
  const measured = days.filter((d): d is typeof d & { bulkShare: number } => d.bulkShare !== null)
  const interval = measured.length === 0 ? null : yield* Stats.bootstrapMean(measured, {
    value: d => d.bulkShare, clusterBy: d => d.week, random: { seed: 64723 },
  })
  return { days, interval }
})

export function compareSources(input: { rows: readonly Observation[]; csv: string; jsonl: string; parquet: string }, shop: string, maxDays: number) {
  const report = <E, R>(source: Frame<Observation, E, R>) => assessShop(source, shop, maxDays)
  const parquet = Parquet.scan<Observation>(input.parquet, { shop: true, week: true, day: true, units: true })
  return Effect.all({
    rows: report(Frame.fromRows(input.rows)),
    csv: report(Source.csv(input.csv, { schema: csvObservation })),
    jsonl: report(Source.jsonl(input.jsonl, { schema: observation })),
    parquet: report(parquet).pipe(Effect.provide(Polars.layerReadOnly)),
  })
}

if (import.meta.main) {
  const example = Effect.gen(function*() {
    const fs = yield* FileSystem.FileSystem
    const dir = yield* fs.makeTempDirectoryScoped({ prefix: "shop-report-" })
    const rows = [
      { shop: "Side B", week: "B", day: "2026-02-09", units: 12 },
      { shop: "Side B", week: "A", day: "2026-02-02", units: 0 },
      { shop: "Side B", week: "A", day: "2026-02-03", units: 5 },
      { shop: "Side B", week: "B", day: "2026-02-10", units: null },
    ]
    const csv = join(dir, "sales.csv"), jsonl = join(dir, "sales.jsonl"), parquet = join(dir, "sales.parquet")
    const stream = Stream.fromIterable(rows)
    yield* stream.pipe(Stream.run(Destination.csv(csv, {
      schema: csvObservation, columns: ["shop", "week", "day", "units"],
    })))
    yield* stream.pipe(Stream.run(Destination.jsonl(jsonl, { schema: observation })))
    yield* Effect.try(() => pl.DataFrame(rows).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(parquet))
    return yield* compareSources({ rows, csv, jsonl, parquet }, "Side B", 31)
  })
  const live = Layer.merge(Frame.local, NodeFiles.layer)
  console.log(JSON.stringify(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))), null, 2))
}
```

При переезде число строк может сохраниться, а отчёт измениться. Для сверки источников задайте один вопрос об одних и тех же записях обеим системам. Сравните ключи, единицы измерения, пропуски и сами ответы до переключения.

[Один отчёт, четыре источника](/foldy/ru/docs/source-parity.md)

## API в коде

[`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md)
