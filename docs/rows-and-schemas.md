# Rows, columns and schemas

A transport feed sends `"7"`. Is that a route number, a delay in minutes or a placeholder? TypeScript sees a string. A schema tells Foldy how to read it. You still decide what the number means.

## Put the conversion at the boundary

The arrival report needs arithmetic on delays, even though its source sends text. Decode once on the way in, then work with numeric expressions. Each measured delay arrives as a JSON number inside a string. An empty string is invalid. The producer uses `null` when the receiver was offline.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Arrival = Schema.Struct({
  route: Schema.String,
  delay: Schema.NullOr(Schema.fromJsonString(Schema.Finite)),
})
const payload: unknown = [
  { route: "T7", delay: "7" },
  { route: "M2", delay: null },
  { route: "T7", delay: "0" },
]
const calls = Frame.fromEffect(Effect.succeed(payload), { schema: Arrival })
const measured = calls.pipe(Frame.requireValues("delay"))

type ArrivalRow = Frame.Row<typeof calls>
type Measured = Frame.Row<typeof measured>
const read = Frame.collect(measured).pipe(Effect.provide(Frame.local))
const rows: ReadonlyArray<Measured> = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

```json
[{"route":"T7","delay":7},{"route":"T7","delay":0}]
```

There are three useful descriptions of the same record.

| Where | Type of `delay` | What justifies it |
| --- | --- | --- |
| At the boundary, `typeof Arrival.Encoded` | `string \| null` | The format the decoder expects |
| In `ArrivalRow` | `number \| null` | The schema accepted the input and converted the string |
| In `Measured` | `number` | `Frame.requireValues` discarded rows without a measurement |

A row is the object you will eventually receive. A column is a named field across rows. The builder for a transformation receives `Frame.Fields<ArrivalRow>`, so `$.delay` refers to that column as an [expression](/foldy/docs/expressions.md). You can compute with it before any row has been read.

## Choose a representation for missing facts

Zero is a measured on-time arrival. Replacing all missing delays with zero makes the operator look more punctual. Excluding them answers a smaller question about measured arrivals. If the receiver fails especially often on late services, that smaller group may be unrepresentative.

The schema above requires the key. It allows `null` but rejects an absent key, `undefined` and nonnumeric text. Try deleting `delay` from M2. The read fails during decoding, before the filter could remove that row. For an optional key, declare that explicitly in the schema. For trusted TypeScript rows without decoding, `Frame.requireValues` also excludes absent and undefined cells.

## Decide what the static type can prove

`Frame.fromRows` without a schema trusts its array. It infers fields and value types without checking the contents at runtime. An annotation such as `Frame.fromRows<ArrivalRow>([])` helps the compiler. An executor that must name fields on a completely empty input can still need `{ schema: Arrival }`, for example to supply nulls on the right of a left join.

A schema checks each row. It cannot establish that an entire month arrived, that two timestamps use the same zone or that every identifier occurs just once. Put those checks where the relevant evidence is available. A join can check key cardinality. A forecast can verify the spacing of the whole time series. A data producer may have to attest that the file is complete.

For a concrete failure and recovery, [validate a payload](/foldy/docs/validate-input.md). For the next part of the query, [follow the expressions](/foldy/docs/expressions.md).

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
