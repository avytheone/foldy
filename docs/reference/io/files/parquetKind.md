# parquetKind

`@foldy/io/files` · value

The literal source kind attached to a Parquet scan. Match it on an `External` plan node when implementing an executor.

```ts
import { parquetKind } from "@foldy/io/files"
```

## TypeScript

```ts
"file.parquet"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import { Parquet, parquetKind } from "@foldy/io/files"

const plan = Parquet.scan<{ id: string }>("data.parquet", { id: true })
console.log(JSON.stringify(Frame.explain(plan).requires.includes(parquetKind)))
```

Expected output

```json
true
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`external`](/foldy/docs/reference/frame/adapter/external.md) · [`ExternalSource`](/foldy/docs/reference/frame/adapter/ExternalSource.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L8)
