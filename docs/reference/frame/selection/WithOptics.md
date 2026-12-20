# WithOptics

`@foldy/frame/selection` · type

The struct type returned by `Selection.withOptics`. Schema decoding and checks are retained. The added `optic` lookup infers a field from a literal name or key selector.

```ts
import type { WithOptics } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface WithOptics<C extends Schema.Struct.Fields> extends Schema.Struct<C> {
    readonly Rebuild: WithOptics<C>;
    readonly optic: Lookup<Schema.Struct.Type<C>>;
}
```

- [`WithOptics.Rebuild`](/foldy/docs/reference/frame/selection/WithOptics/#member-Rebuild) — Type used by Effect Schema when rebuilding the struct. Use `optic` to look up a field.
- [`WithOptics.optic`](/foldy/docs/reference/frame/selection/WithOptics/#member-optic) — Choose one required scalar field by literal name or with a key selector. The selector receives field names.

### Supporting types

```ts
type Lookup<S extends object> = {
    <const K extends ScalarKey<S>>(...key: SingleKey<K>): Field<S, K>;
    <const K extends ScalarKey<S>>(pick: (keys: Keys<S>) => K & (true extends Types.IsUnion<K> ? never : unknown)): Field<S, K>;
};
```

```ts
type ScalarKey<S> = {
    [K in keyof S]-?: {} extends Pick<S, K> ? never : S[K] extends Literal ? K : never;
}[keyof S] & string;
```

```ts
type SingleKey<K> = [
    name: K
] & (K extends unknown ? [
    name: K
] : never);
```

```ts
type Keys<S> = {
    readonly [K in ScalarKey<S>]: K;
};
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import {
  Selection, type WithOptics, type Condition, type SelectFields, type Matching,
} from "@foldy/frame/selection"

const fields = { stock: Schema.Number }
const Row: WithOptics<typeof fields> =
  Schema.Struct(fields).pipe(Selection.withOptics)
type Row = typeof Row.Type
const stock = Row.optic($ => $.stock)
const low: Condition<Row> = Selection.where(Row, $ => $.stock.lt(2))
const choose: SelectFields<Row, true> = low.select
const target: Matching<Row, readonly [typeof stock]> = choose(stock)

const read = Frame.fromRows([{ stock: 1 }, { stock: 4 }]).pipe(
  Frame.update(target, n => n.add(2)), Frame.collect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"stock":3},{"stock":4}]
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L83)
