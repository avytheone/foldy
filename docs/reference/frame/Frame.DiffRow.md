# Frame.DiffRow

`@foldy/frame` · type

A discriminated union for one changed key. Check `kind` before reading the matching version.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.DiffRow`

## TypeScript

```ts
type DiffRow<Key extends object, Before extends object, After extends object = Before> = {
    readonly kind: "added";
    readonly key: Key;
    readonly before: null;
    readonly after: After;
} | {
    readonly kind: "removed";
    readonly key: Key;
    readonly before: Before;
    readonly after: null;
} | {
    readonly kind: "changed";
    readonly key: Key;
    readonly before: Before;
    readonly after: After;
};
```

- [`Frame.DiffRow.kind`](/foldy/docs/reference/frame/Frame.DiffRow/#member-kind) — Discriminant of the change. Unchanged keys produce no row. Use this field to narrow `before` and `after` together.
- [`Frame.DiffRow.key`](/foldy/docs/reference/frame/Frame.DiffRow/#member-key) — Values of the identifying fields shared by both snapshots. The key must be complete and unique within each snapshot.
- [`Frame.DiffRow.before`](/foldy/docs/reference/frame/Frame.DiffRow/#member-before) — Compared fields of the old row. `null` for an addition. A missing property within the row stays absent.
- [`Frame.DiffRow.after`](/foldy/docs/reference/frame/Frame.DiffRow/#member-after) — Compared fields of the new row. `null` for a removal. For a change this includes even the compared fields that stayed equal.

### Other import paths

- `import type { DiffRow } from "@foldy/frame/adapter"` · `DiffRow`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Change = Frame.DiffRow<{ id: number }, { units: number }>
function delta(row: Change) {
  switch (row.kind) {
    case "added": return row.after.units
    case "removed": return -row.before.units
    case "changed": return row.after.units - row.before.units
  }
}

const changes = Frame.diff(
  Frame.fromRows([{ id: 1, units: 7 }, { id: 2, units: 3 }]),
  Frame.fromRows([{ id: 2, units: 4 }, { id: 3, units: 5 }]),
  { key: ["id"], compare: ["units"] },
)
const read = Frame.collect(changes).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(delta)))
```

Expected output

```json
[-7,1,5]
```

## Behavior

`key` holds the identifying fields. For `added` the `before` side is null. For `removed` the `after` side is null. For `changed` both sides hold just the comparison fields. `After` defaults to `Before` if the shapes agree.

## See also

- [Compare two snapshots](/foldy/docs/compare-snapshots.md)

[`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L43)
