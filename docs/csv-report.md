# Turn two CSV files into a JSONL report

How long does a parcel wait at each hub? One file records a scan each time a parcel enters a queue. The other assigns each order to a hub. Calculate the **mean wait per timed scan** and publish the result with enough information to tell whether a hub ran slowly or stopped recording times.

## Decide what one row means

| File | One row | May the order repeat? |
| --- | --- | --- |
| `scans.csv` | One visit to a queue, with a wait in seconds if recorded | Yes |
| `orders.csv` | The hub assigned to an order | No |
| `report.jsonl` | All scans at one hub | No order key remains |

Order A1 has four scans. A blank wait means the timer failed. Zero means the parcel went straight through. Order C3 is missing from the directory. Keep that scan in its own group so the totals still reconcile.

## Run the job

After [setup](/foldy/docs/start.md), save this as `report.ts` in the workspace root. Run `bun report.ts`. It writes the two files, publishes the report and reads it back through its output schema. The temporary directory is removed at scope exit.

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Seconds = Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))
const Wait = Schema.Union([
  Schema.Literal("").transform("null"),
  Schema.String,
]).pipe(Schema.decodeTo(Schema.fromJsonString(Schema.NullOr(Seconds))))
const Scan = Schema.Struct({ order: Schema.NonEmptyString, wait: Wait })
const Order = Schema.Struct({
  order: Schema.NonEmptyString, hub: Schema.NonEmptyString,
})
const Report = Schema.Struct({
  hub: Schema.NullOr(Schema.NonEmptyString),
  scans: Schema.Int, timed: Schema.Int, mean: Schema.NullOr(Seconds),
})

const job = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const scans = join(dir, "scans.csv")
  const orders = join(dir, "orders.csv")
  const output = join(dir, "report.jsonl")
  yield* fs.writeFileString(scans,
    "order,wait\nA1,0\nA1,10\nA1,\nA1,20\nA4,30\nB2,\nC3,2\n")
  yield* fs.writeFileString(orders, "order,hub\nA1,North\nA4,North\nB2,South\n")

  const lookup = Source.csv(orders, { schema: Order })
  const report = Source.csv(scans, { schema: Scan }).pipe(
    Frame.join(lookup, {
      on: ["order"], how: "left", cardinality: "many-to-one",
    }),
    Frame.groupBy($ => ({ hub: $.hub })),
    Frame.summarize($ => ({
      scans: Frame.count(),
      timed: Frame.countWhere($.wait.isNotNull()),
      mean: Frame.mean($.wait),
    })),
    Frame.orderBy($ => [$.hub.asc()]),
  )

  yield* report.pipe(Frame.run(Destination.jsonl(output, { schema: Report })))
  return yield* Source.jsonl(output, { schema: Report }).pipe(Frame.collect)
})

const services = Layer.merge(NodeFiles.layer, Frame.local)
const result = await Effect.runPromise(job.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(result))
```

```json
[
  {"hub":"North","scans":5,"timed":4,"mean":15},
  {"hub":"South","scans":1,"timed":0,"mean":null},
  {"hub":null,"scans":1,"timed":1,"mean":2}
]
```

## Check the numbers

- **North** has five scans and four recorded times. The answer is `(0 + 10 + 20 + 30) / 4 = 15` seconds. An equal-weight average of the two order means would give `(10 + 30) / 2 = 20`. That estimates the typical order’s average wait.
- **South** has one scan and no time. A zero mean would incorrectly reward a broken timer.
- **Unknown hub** accounts for the seventh scan. The input schema rejects empty hub names. Here `hub: null` can only come from the [left join](/foldy/docs/join-tables.md). Multiple unmatched orders would share this group.

The program prints the **array read back** by `Frame.collect`. The file itself contains three objects, one per line. The final read is a small verification step. Publishing via `Frame.run` does not require collecting the input into an array, although the local join, grouping and sort [need memory](/foldy/docs/large-inputs.md).

## Follow the contracts

1. [CSV decoding](/foldy/docs/csv.md) gives `wait: number | null`. The codec accepts blank cells and the literal `null`. A value like `-10` fails validation at the source.
2. `Frame.join` adds `hub: string | null`. The many-to-one constraint keeps all seven scans and checks uniqueness on the directory side at execution.
3. `Frame.groupBy` and `Frame.summarize` discard `order`. `Frame.count` sees all scans. The count of recorded times is the denominator of the mean. Sorting locally puts the missing hub last.
4. `Destination.jsonl` checks the final shape during encoding. `NodeFiles.layer` supplies both file access and publication. `Frame.local` runs the query. To keep the result, use an output path outside the temporary directory and [choose a write mode](/foldy/docs/destinations.md).

## Try a bad input

Change just one line in the input, predict what will happen and rerun the file.

| Change | What to check |
| --- | --- |
| Fill the blank for A1 with `0` | North falls to 12 seconds. All five scans now count as timed. |
| Change `A1,10` to `A1,-10` | `RecordError.schema` at record 3, including the header. Check units at the source. |
| Add a second `A1,North` to the directory | `duplicate-join-key` even though the names agree. Do not remove the cardinality check to make the job pass. |
| Leave only the header in the directory | One group, `hub: null`, seven scans, five times, mean 12.4. |
| Leave only the header in the scan file | The grouped report is empty. The file contains no records. |

For a different failure, [look up the rule or tag](/foldy/docs/troubleshooting.md). Keep the two input revisions with the report if it has to be reproducible. Two independent files can change between reads.

## API in this code

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
