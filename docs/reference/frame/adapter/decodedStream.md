# decodedStream

`@foldy/frame/adapter` · function

Attach a trusted stream of decoded rows. The optional schema AST provides column metadata only.

```ts
import { decodedStream } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { decodedStream } from "@foldy/frame/adapter"

const Row = Schema.Struct({ n: Schema.Number })
const plan = decodedStream(Stream.make({ n: 1 }), Row.ast)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":1}]
```

## Behavior

The stream’s type, errors, services, missing values and emptiness pass through. The metadata can describe even an empty input. Supplying an AST cannot catch invalid rows. Decode at the boundary or use `Frame.fromStream` with a schema.

## TypeScript

```ts
<A extends object, E, R>(rows: Stream.Stream<A, E, R>, schema?: SchemaAST.AST): Frame<A, E, R>
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L63)
