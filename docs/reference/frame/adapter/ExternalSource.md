# ExternalSource

`@foldy/frame/adapter` · type

Describes a source by kind, location and declared column names. No records or credentials are loaded by constructing it.

```ts
import type { ExternalSource } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface ExternalSource {
    readonly kind: string;
    readonly location: string;
    readonly columns: ReadonlyArray<string>;
}
```

- [`ExternalSource.kind`](/foldy/docs/reference/frame/adapter/ExternalSource/#member-kind) — Discriminator for the executor’s source handler. Also visible in `Frame.explain`.
- [`ExternalSource.location`](/foldy/docs/reference/frame/adapter/ExternalSource/#member-location) — Source address consumed by the corresponding handler. Constructing the descriptor does not open it.
- [`ExternalSource.columns`](/foldy/docs/reference/frame/adapter/ExternalSource/#member-columns) — Names supplied by the external source declaration. They let a checker reason about the plan before execution.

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

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`external`](/foldy/docs/reference/frame/adapter/external.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L80)
