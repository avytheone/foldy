# Statistic

`@foldy/stats` · type

Callable protocol for statistics with fixed roles. `S` binds role names to observation kinds, `O` adds method-specific options and `B` is the result.

```ts
import type { Statistic } from "@foldy/stats"
```

## TypeScript

```ts
interface Statistic<S extends Kinds, O, B> {
    <A extends object>(options: Argument<A, S, O>): <E, R>(input: Frame<A, E, R>) => Analysis<B, E, R>;
    <const F extends FieldRoles<S>>(options: FieldOptions<S, O, F>): <E, R>(input: Frame<FieldRow<F[keyof S]>, E, R>) => Analysis<B, E, R>;
    <const F extends Focus<number | null>>(field: Shorthand<S, O, F>): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<B, E, R>;
    <A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, S, O>): Analysis<B, E, R>;
}
```

### Supporting types

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

```ts
interface Values {
    number: number;
    boolean: boolean;
    category: Category;
    binary: number | boolean;
    count: number;
    positive: number;
    nonnegative: number;
    fraction: number;
}
```

```ts
type Argument<A extends object, S extends Kinds, O> = Options<A, S, O> | Shorthand<S, O, FieldReader<Selector<A, number>>>;
```

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type Shorthand<S, O, F> = [
    { readonly value: "number"; },
    {}
] extends [
    S,
    O
] ? F : never;
```

```ts
type FieldRoles<S extends Kinds> = {
    readonly [K in keyof S]: Focus<Values[S[K]] | null>;
};
```

```ts
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Expected output

```json
2
```

## Behavior

The overloads cover a frame and options, pipeable options, field optics and, for single measurements without other required settings, a bare field. Prefer the actual methods on `Stats` for application code.

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L46)
