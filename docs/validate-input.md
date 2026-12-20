# Validate an external batch

Accept an array of events only if every duration can be decoded as a finite number. Keep the distinction between an empty batch and a rejected one. After [setup](/foldy/docs/start.md), run this as `bun ingest.ts` in the workspace root.

## Keep the payload unknown until it passes

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Event = Schema.Struct({
  id: Schema.String,
  duration: Schema.fromJsonString(Schema.Finite),
})

function ingest(payload: unknown) {
  const events = Frame.fromEffect(Effect.succeed(payload), { schema: Event })
  return Frame.collect(events).pipe(
    Effect.map(rows => ({ accepted: true, rows })),
    Effect.catchTag("SchemaError", () =>
      Effect.succeed({ accepted: false, reason: "invalid payload" })),
  )
}

const run = Effect.all([
  ingest([{ id: "a", duration: "12" }]),
  ingest([{ id: "b", duration: "8" }, { id: "c", duration: "" }]),
]).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

```json
[
  {"accepted":true,"rows":[{"id":"a","duration":12}]},
  {"accepted":false,"reason":"invalid payload"}
]
```

The producer sends a JSON number inside a string. The first duration becomes the number 12. In the next batch the empty string is invalid. The whole batch fails, including the valid row. Change the second payload to `[]` and it succeeds with zero rows. The caller can safely distinguish those cases.

## Handle the right failure

`Frame.fromEffect` decodes the array when the query runs. A read that fails before decoding keeps its original error type. `Effect.catchTag("SchemaError", …)` handles the schema failure alone. In an application, retain the cause and source identifier for diagnostics. Here the response intentionally contains no raw record.

A preview of one row still asks this source to decode the array. To validate independently as records arrive, pass an Effect stream to `Frame.fromStream` with a schema. If the task is to quarantine bad records while keeping good ones, decode each value into a success or rejection **before** building the accepted frame. A failing stream stops at its first error.

A feed can pass every individual schema check and still repeat an identifier. After decoding, use [a quality profile](/foldy/docs/quality.md) to check the batch as a whole.

Read about [decoded row types](/foldy/docs/rows-and-schemas.md) or [parse a CSV file with record addresses](/foldy/docs/csv.md).

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
