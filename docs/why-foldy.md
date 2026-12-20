# Why Foldy?

If you already have four numbers, a loop can give you their average. Now imagine a bus operator asking for the same report every morning. A sensor occasionally goes offline, the file format changes, and someone wants to know why last Monday’s average went up. The harder question is **which readings made it into that number?**

Foldy lets you describe that decision in TypeScript. The row type follows each transformation. The program also carries the failures you may need to handle and the services you must supply to run it. You can review these parts separately.

## Follow one number back to its source

The feed records a delay in minutes or `null` for a missing reading. What was the mean recorded delay on route T7? The program includes the feed itself. After [setup](/foldy/docs/start.md), save it as `arrivals.ts` and run `bun arrivals.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { Stats } from "@foldy/stats"

const Arrival = Schema.Struct({
  route: Schema.String,
  delay: Schema.NullOr(Schema.Finite),
})
const bytes = Stream.make(
  '{"route":"T7","delay":7}\n',
  '{"route":"M2","delay":2}\n',
  '{"route":"T7","delay":null}\n',
  '{"route":"T7","delay":5}\n',
).pipe(Stream.encodeText)

const arrivals = Source.jsonl({ name: "arrivals", bytes }, { schema: Arrival })
const route = arrivals.pipe(Frame.where($ => $.route.eq("T7")))
const report = route.pipe(Stats.describe({ value: $ => $.delay, maxRows: 1000 }))

const { n, dropped, mean } = await Effect.runPromise(
  report.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify({ n, dropped, mean }))
```

```json
{"n":2,"dropped":1,"mean":6}
```

**6 minutes** is the mean of 7 and 5. The third T7 arrival has no measurement. The M2 arrival never reaches the calculation. Keep `n` and `dropped` with the mean. If the sensor cuts out during severe delays, the mean for measured arrivals can make the service look better than it was.

Read the program upwards from its answer.

1. **Run.** `Effect.runPromise` starts the read. `Frame.local` supplies an executor. Until then, `report` describes work you could also compose with another Effect.
2. **Analyze.** `Stats.describe` asks for a column and returns an Effect. It collects the projected values in memory. The limit applies to T7 rows **before** excluding missing readings. Lower `maxRows` to 2 and the report fails with `Frame.OutputLimitExceeded` instead of returning a partial mean.
3. **Choose the population.** `Frame.where` adds a condition to a plan. At this point `delay` still has type `number | null`. Use `Frame.collect(route)` instead of the analysis to inspect all three rows.
4. **Decode.** `Source.jsonl` checks each requested record against `Arrival`. Change the second line to `{"route":"M2","delay":"2"}`. Even though the report asks for T7, you get a `RecordError` on line 2. Decoding comes before filtering.

The compiler can catch a misspelled `$.delay`. It cannot check tomorrow’s file. The schema checks the file. Neither can tell you whether a missed observation is more likely during a delay. That calls for a decision about [how to sample](/foldy/docs/statistical-computations.md).

## Which packages do I need?

| I have… | Add | What changes |
| --- | --- | --- |
| Typed rows or a stream | `@foldy/frame` and `effect` | Build and run [a query](/foldy/docs/thinking-in-frames.md) locally. |
| Files or bytes | `@foldy/io` | Declare a [source](/foldy/docs/csv.md) or [destination](/foldy/docs/destinations.md). Local paths need file services. |
| A Parquet query to run natively | `@foldy/polars` | Supply [a different executor](/foldy/docs/polars.md) for a supported plan. Check its limits before moving a query. |
| Missing or repeating keys in a batch | `@foldy/quality` | [Compare two profiles](/foldy/docs/quality.md) and make an acceptance decision. |
| A sample, experiment or set of predictors | `@foldy/stats` | Estimate, test or [fit a model](/foldy/docs/statistical-models.md) on selected columns. |
| Measurements at regular intervals | `@foldy/forecast` | Fit one series and [evaluate predictions](/foldy/docs/evaluate-forecast.md) at historical cutoffs. |

For a few transformations on a small trusted array, ordinary TypeScript may be all you need. Foldy earns its place when a calculation must survive changes of input, be reused across reports or fit into an Effect application with explicit resource lifetimes. If the work needs a particular native operation, check [executor support](/foldy/docs/polars.md) first. Fitting a model still requires memory for the training data.

## What makes a report repeatable?

The code describes a plan. The same path might point to a different file tomorrow. To reproduce a result later, keep the input revision, schema, code and lockfile, executor, options and any random seed. To make several calculations agree **during one run**, share a [snapshot](/foldy/docs/streams-and-snapshots.md).

Next, [follow the same arrivals through a query](/foldy/docs/thinking-in-frames.md). The question changes from “how many minutes?” to “how often was the bus late?”

## API in this code

[`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
