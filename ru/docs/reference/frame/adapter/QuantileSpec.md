# QuantileSpec

`@foldy/frame/adapter` · type

Настройки квантиля для исполнителя после выбора перегрузки. Указаны вероятность, метод и правило для пустой выборки. Для неё предусмотрен только `null`.

```ts
import type { QuantileSpec } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface QuantileSpec {
    readonly p: number;
    readonly method: QuantileMethod;
    readonly empty: "null";
}
```

- [`QuantileSpec.p`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec/#member-p) — Вероятность для квантиля от 0 до 1 включительно. Для 90-го процентиля укажите 0,9.
- [`QuantileSpec.method`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec/#member-method) — Выберите, должен ли результат совпадать с наблюдением или допустима интерполяция.
- [`QuantileSpec.empty`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec/#member-empty) — Для ряда без известных значений поддерживается только политика `null`.

### Типы из сигнатуры

```ts
type QuantileMethod = "nearestRank" | "linear";
```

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

[`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`SeriesPlan`](/foldy/ru/docs/reference/frame/adapter/SeriesPlan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L19)
