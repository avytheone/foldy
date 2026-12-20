# Frame.fromValues

`@foldy/frame` · function

Создаёт ленивую серию из массива наблюдений. Для локального квантиля подойдут числа или `null`. Декодирования нет.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromValues([2, null, 8])
```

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

## Поведение

Считайте массив неизменяемым. Чтение серии требует `Frame.local`. Квантиль пустой числовой серии равен `null`.

## TypeScript

```ts
<A>(values: ReadonlyArray<A>): Series<A>
```

### Другие пути импорта

- `import type { fromValues } from "@foldy/frame/adapter"` · `typeof fromValues`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Когда ждать доставку?](/foldy/ru/docs/examples/frame/quantile.md)

[`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md) · [`Frame.series`](/foldy/ru/docs/reference/frame/Frame.series.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/series.ts#L28)
