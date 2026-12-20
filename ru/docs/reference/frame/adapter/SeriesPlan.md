# SeriesPlan

`@foldy/frame/adapter` · type

Исполнитель получает либо массив `Values`, либо `Column` с планом и выражением. Только во втором случае требуется выполнение запроса к источнику.

```ts
import type { SeriesPlan } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type SeriesPlan<A, E, R> = {
    readonly _tag: "Values";
    readonly values: ReadonlyArray<A>;
} | {
    readonly _tag: "Column";
    readonly input: Plan<E, R>;
    readonly expression: Expr<A>;
};
```

- [`SeriesPlan._tag`](/foldy/ru/docs/reference/frame/adapter/SeriesPlan/#member-_tag) — `Values` хранит массив. `Column` ссылается на выражение над входным планом, сохраняя его ошибки и требования.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesPlan, QuantileSpec } from "@foldy/frame/adapter"

const plan: SeriesPlan<number, never, never> = {
  _tag: "Values", values: [1, 3],
}
const spec: QuantileSpec = { p: 0.5, method: "linear", empty: "null" }
const read = Frame.Executor.use(engine => engine.quantile<never, never>(plan, spec))
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
2
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md) · [`QuantileSpec`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec.md) · [`Plan`](/foldy/ru/docs/reference/frame/adapter/Plan.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L114)
