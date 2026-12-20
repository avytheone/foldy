# Frame.Grouped

`@foldy/frame` · type

Промежуточный тип между группировкой и сводкой. `A` описывает исходную строку, `K` — выведенный объект ключей, `E` и `R` — ошибки и сервисы источника.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Grouped`

## TypeScript

```ts
type Grouped<A extends object, K extends object, E = never, R = never> = Query<A, K, E, R>;
```

### Другие пути импорта

- `import type { Grouped } from "@foldy/frame/adapter"` · `Grouped`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { site: string }
const source = Frame.fromRows([{ site: "A" }, { site: "A" }])
const grouped: Frame.Grouped<Row, { site: string }> =
  Frame.groupBy(source, $ => ({ site: $.site }))
const plan = grouped.pipe(Frame.summarize(() => ({ n: Frame.count() })))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"site":"A","n":2}]
```

## Поведение

Добавьте сводку перед чтением, фильтрацией или сортировкой результата. Сгруппированный запрос остаётся планом. Отдельных коллекций JavaScript по ключам у него нет.

Для этого промежуточного типа `Frame.Row`, `Frame.Error` и `Frame.Services` дают `never`. После `Frame.summarize` вернётся фрейм с новой формой строки и исходными `E` и `R`.

## См. также

- [Что означает одна строка](/foldy/ru/docs/query-shape.md)

[`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/ru/docs/reference/frame/Frame.Services.md) · [`Query`](/foldy/ru/docs/reference/frame/adapter/Query.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L28)
