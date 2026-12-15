import { Context, Effect, type Schema } from "effect"
import { Agg, Columns, type Executor, Expr, Frame, Rows, type FrameError, type Grouped } from "@foldy/frame"

interface Arrival { readonly id: string; readonly delay?: number | null }
class Feed extends Context.Service<Feed, { readonly region: string }>()("test/Feed") { }
class Archive extends Context.Service<Archive, { readonly destination: string }>()("test/Archive") { }

// Compile-only consumer examples include deliberately invalid queries.
export function typeContract(rows: ReadonlyArray<Arrival>, schema: Schema.ConstraintCodec<Arrival, Arrival, Feed, Archive>) {
  const input = Frame.fromRows(rows, { schema })
  const report = input.pipe(
    Frame.requireValues("delay"),
    Columns.select($ => ({ minutes: $.delay, id: $.id })),
    Rows.where($ => $.minutes.gt(0)),
  )
  // Reading requires Feed and Executor. Only encoding requires Archive.
  const read: Effect.Effect<ReadonlyArray<{ readonly minutes: number; readonly id: string }>,
    Schema.SchemaError | FrameError, Feed | Executor> = Frame.collect(report)
  const check: Effect.Effect<void, FrameError, Executor> = Frame.check(report)
  // @ts-expect-error The reader still needs Feed alongside Frame.local.
  const withoutFeed: Effect.Effect<ReadonlyArray<object>, Schema.SchemaError | FrameError> =
    Effect.provide(Frame.collect(report), Frame.local)
  // @ts-expect-error The source schema can still fail with SchemaError.
  const noSchemaError: Effect.Effect<ReadonlyArray<object>, FrameError, Feed | Executor> = Frame.collect(report)
  // @ts-expect-error Cannot require an unknown column.
  input.pipe(Frame.requireValues("other"))
  // @ts-expect-error Columns.select removed the original delay field.
  report.pipe(Columns.select($ => ({ lost: $.delay })))
  // @ts-expect-error Rows.where requires a predicate.
  report.pipe(Rows.where($ => $.minutes))
  // @ts-expect-error Sorting requires a nonempty key.
  report.pipe(Rows.orderBy(() => []))
  const key = Symbol("column")
  // @ts-expect-error Columns.select cannot create a symbol column.
  Columns.select(() => ({ [key]: Expr.literal(1) }))
  const columns = { visible: Expr.literal(1), [key]: Expr.literal(2) }
  // @ts-expect-error Columns.derive must detect symbols mixed with string keys.
  input.pipe(Columns.derive(() => columns))
  const byRoute: Grouped<Arrival, { route: string }, Schema.SchemaError, Feed> =
    input.pipe(Frame.groupBy($ => ({ route: $.id })))
  // @ts-expect-error Grouping alone does not determine the result rows.
  Frame.collect(byRoute)
  // @ts-expect-error Summarize groups before transforming rows.
  byRoute.pipe(Frame.limit(1))
  const summary = byRoute.pipe(Frame.summarize(() => ({ n: Agg.count() })))
  const totals: Effect.Effect<ReadonlyArray<{ route: string; n: number }>, Schema.SchemaError | FrameError, Feed | Executor> =
    Frame.collect(summary)
  // @ts-expect-error The summary still requires the source service.
  const missingFeed: Effect.Effect<ReadonlyArray<object>, Schema.SchemaError | FrameError> =
    Effect.provide(Frame.collect(summary), Frame.local)
  // @ts-expect-error A source column does not automatically survive grouping.
  summary.pipe(Columns.select($ => ({ id: $.id })))
  // @ts-expect-error A summary projection cannot read a single row field.
  input.pipe(Frame.summarize($ => ({ id: $.id })))
  // @ts-expect-error Grouping keys require string names.
  input.pipe(Frame.groupBy($ => ({ [key]: $.id })))
  // @ts-expect-error Summary columns require string names.
  byRoute.pipe(Frame.summarize(() => ({ [key]: Agg.count() })))
  return { read, check }
}
