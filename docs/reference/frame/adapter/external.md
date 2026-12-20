# external

`@foldy/frame/adapter` · function

Create a lazy scan descriptor for an executor. The caller supplies the row type and a trusted list of columns.

```ts
import { external } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import { external, type ExternalSource } from "@foldy/frame/adapter"

const source: ExternalSource = {
  kind: "archive", location: "batch-1", columns: ["n"],
}
const plan = external<{ n: number }>(source)
console.log(JSON.stringify(Frame.explain(plan).requires))
```

Expected output

```json
["archive"]
```

## Behavior

The columns are copied. No file opens and no schema decoder verifies `A`. The executor must recognize `kind` and validate `location`. `Frame.local` rejects external scans. Use `Parquet.scan` for the supported file contract.

## TypeScript

```ts
<A extends object>({ kind, location, columns }: ExternalSource): Frame<A>
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`ExternalSource`](/foldy/docs/reference/frame/adapter/ExternalSource.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L67)
