# Frame.Materialized

`@foldy/frame` · type

Фрейм над снимком с ограниченным сроком жизни. Тип самого снимка — `Frame.Materialized<A>`. Функция с аргументом `Frame<A>` тоже примет его. Для чтения нужен исполнитель. Ошибки и требования источника обрабатываются при создании снимка.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Materialized`

## TypeScript

```ts
type Materialized<A extends object> = Snapshot<A>;
```

### Другие пути импорта

- `import type { Materialized } from "@foldy/frame/adapter"` · `Materialized`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = Frame.withMaterialized(plan, summarize)
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

Результат

```json
{"rows":[[{"n":1}],[{"n":1}]],"reads":1}
```

## Поведение

Тип не запрещает вернуть снимок наружу. Завершите все зависимые чтения до закрытия области. При позднем чтении локальный исполнитель вернёт `Frame.ExpiredMaterialization`.

## См. также

- [Потоки и снимки](/foldy/ru/docs/streams-and-snapshots.md)

[`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L17)
