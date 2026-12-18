# Составить план отчёта по Parquet

Frame.explain показывает file.parquet, шаги запроса и agg.count. Файл и драйвер для этого не нужны.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/io/examples/parquet.ts
```

[io/examples/parquet.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/parquet.ts)

```ts
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"

// The archive also contains receipt numbers. The report only requests two columns.
type Sale = { title: string; units: number }
export const report = Parquet.scan<Sale>("sales.parquet", { title: true, units: true }).pipe(
  Frame.where($ => $.units.gt(0)),
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize(() => ({ receipts: Frame.count() })),
)

// The application supplies Frame.Executor when it runs either Effect.
export const preview = Frame.preview(report, { rows: 10 })
export const save = Frame.write(report, Parquet.target("receipts.parquet"))

if (import.meta.main) console.log(Frame.explain(report).requires)
```

Parquet хранит данные по столбцам. Если из широкого архива нужны два поля, остальные часто можно пропустить при чтении. В запросе укажите файл и столбцы, а для чтения подключите совместимый исполнитель.

[Запрос к Parquet](/foldy/ru/docs/parquet.md)

## API в коде

[`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md)
