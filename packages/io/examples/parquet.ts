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
