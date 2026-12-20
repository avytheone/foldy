# JsonlOptions

`@foldy/io` · type

Row decoder, missing-field policy and byte limit for JSON Lines.

```ts
import type { JsonlOptions } from "@foldy/io"
```

## TypeScript

```ts
interface JsonlOptions<A extends object, R = never> {
    readonly schema: Schema.ConstraintDecoder<A, R>;
    readonly missingField?: "reject";
    readonly maxRecordBytes?: number;
}
```

- [`JsonlOptions.schema`](/foldy/docs/reference/io/JsonlOptions/#member-schema) — Decode each line’s parsed JSON object.
- [`JsonlOptions.missingField`](/foldy/docs/reference/io/JsonlOptions/#member-missingField) — The only supported policy. Express optional properties in the schema. Absent keys are never filled with null automatically. Default `"reject"`.
- [`JsonlOptions.maxRecordBytes`](/foldy/docs/reference/io/JsonlOptions/#member-maxRecordBytes) — Positive safe integer limiting one record in bytes. An oversized record gives `RecordError.size`. Default `1048576`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type JsonlOptions } from "@foldy/io"

const bytes = Stream.make('{"n":1}\n{"n":2}').pipe(Stream.encodeText)
const options: JsonlOptions<{ n: number }> = {
  schema: Schema.Struct({ n: Schema.Number }),
  missingField: "reject",
}
const data = Source.jsonl({ name: "events", bytes }, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":1},{"n":2}]
```

## Behavior

`missingField` defaults to `"reject"`, the only accepted policy. The decoder decides which properties are optional. Absent properties are never automatically filled with null. A positive safe `maxRecordBytes` limits each line to 1 MiB by default, including CR but excluding LF.

## See also

- [Read JSON Lines](/foldy/docs/io.md)

[`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/jsonl.ts#L7)
