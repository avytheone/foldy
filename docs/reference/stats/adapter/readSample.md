# readSample

`@foldy/stats/adapter` · function

Collect a projected frame, validate the roles named in `spec` and transpose complete rows to aligned arrays. The result includes `data`, `n` and `dropped`. A sample can be empty.

```ts
import { readSample } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { readSample } from "@foldy/stats/adapter"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 3 }])
const read = readSample(data, { x: "number" }, { maxRows: 3 }).pipe(
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
{"n":2,"dropped":1,"data":{"x":[1,3]}}
```

## Behavior

The executor and source requirements are preserved. `maxRows` applies before exclusions. By default null or absent roles exclude the whole row before other checks. `missing: "fail"` and invalid observed values yield `InvalidObservation` with a one-based row and role name.

Use `number` for finite numbers, `positive` or `nonnegative` for restricted signs, `fraction` for (0, 1), `count` for nonnegative safe integers, `boolean` for flags, `binary` for flags or 0/1 and `category` for scalar labels.

## TypeScript

```ts
<E, R, S extends Readonly<Record<string, keyof Values>>>(projected: Frame<Readonly<Record<string, unknown>>, E, R>, spec: S, options: SampleOptions): Effect<Sample<S>, FrameError | StatsError | E, Executor | R>
```

### Supporting types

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
type Sample<S extends Kinds> = SampleSize & {
    readonly data: {
        readonly [K in keyof S]: Array<Values[S[K]]>;
    };
};
```

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`atLeast`](/foldy/docs/reference/stats/adapter/atLeast.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L80)
