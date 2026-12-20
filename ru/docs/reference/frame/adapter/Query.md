# Query

`@foldy/frame/adapter` · type

Тип с методом `pipe` в основе фреймов и сгруппированных запросов. Параметр `K` равен `null` для фрейма и объекту ключей для ожидающей сводки группы. Импорт доступен только для типов. Значения создавайте через `Frame`.

```ts
import type { Query } from "@foldy/frame/adapter"
```

## TypeScript

```ts
class Query<out A extends object, out K extends object | null, out E, out R> extends Pipeable.Class {
    declare readonly [rowType]: readonly [
        row: A,
        keys: K
    ];
    readonly [planKey]: Plan<E, R>;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { Query } from "@foldy/frame/adapter"

type Row = { site: string }
const source: Query<Row, null, never, never> =
  Frame.fromRows([{ site: "A" }, { site: "A" }])
const grouped: Query<Row, { site: string }, never, never> =
  source.pipe(Frame.groupBy($ => ({ site: $.site })))
const read = grouped.pipe(
  Frame.summarize(() => ({ n: Frame.count() })),
  Frame.collect, Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"site":"A","n":2}]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Grouped`](/foldy/ru/docs/reference/frame/Frame.Grouped.md) · [`Plan`](/foldy/ru/docs/reference/frame/adapter/Plan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/query.ts#L7)
