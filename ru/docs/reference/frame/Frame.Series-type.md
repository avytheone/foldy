# Frame.Series

`@foldy/frame` · type

Ленивый одномерный вход. `A` описывает отдельное значение, `E` и `R` — ошибки и сервисы источника. Квантиль серии даёт скалярный Effect.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Series`

## TypeScript

```ts
type Series<A, E = never, R = never> = SeriesQuery<A, E, R>;
```

### Другие пути импорта

- `import type { Series } from "@foldy/frame/adapter"` · `Series`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

Результат

```json
2
```

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.fromValues`](/foldy/ru/docs/reference/frame/Frame.fromValues.md) · [`Frame.series`](/foldy/ru/docs/reference/frame/Frame.series.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/series.ts#L21)
