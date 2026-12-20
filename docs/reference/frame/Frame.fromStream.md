# Frame.fromStream

`@foldy/frame` · function

Attach a stream of objects to a local frame. Subscribe only when the query runs.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromStream(stream)
Frame.fromStream(unknownRows, { schema: Row })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromStream(Stream.make({ n: 2 }, { n: 5 }, { n: 8 }))
const read = Frame.stream(plan).pipe(
  Stream.take(2),
  Stream.map(row => row.n),
  Stream.runCollect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[2,5]
```

## Behavior

A schema decodes each element and adds `SchemaError` and its services to the stream’s errors and requirements. Without one, typed rows and missing fields pass through. An empty stream yields no rows. A truncated read can leave a later record unvalidated.

Use `Frame.local`. An upstream stream can emit chunks. Even a small preview may cause more elements to be acquired. Sorting, windows and some joins can still buffer the input.

## TypeScript

Overload 1

```ts
<A extends object, E, R>(stream: Stream.Stream<A, E, R>): Frame<A, E, R>
```

Overload 2

```ts
<A extends object, E, R, SR>(stream: Stream.Stream<unknown, E, R>, options: { readonly schema: Schema.ConstraintDecoder<A, SR>; }): Frame<A, E | Schema.SchemaError, R | SR>
```

### Other import paths

- `import type { fromStream } from "@foldy/frame/adapter"` · `typeof fromStream`

## See also

- [Process a large input incrementally](/foldy/docs/large-inputs.md)

- [A bad receipt after two good ones](/foldy/docs/examples/frame/stream.md)

[`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L48)
