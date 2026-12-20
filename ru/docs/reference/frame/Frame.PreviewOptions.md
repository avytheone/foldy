# Frame.PreviewOptions

`@foldy/frame` · type

Задаёт длину запрашиваемого начала результата.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.PreviewOptions`

## TypeScript

```ts
interface PreviewOptions {
    readonly rows: number;
}
```

- [`Frame.PreviewOptions.rows`](/foldy/ru/docs/reference/frame/Frame.PreviewOptions/#member-rows) — Максимальное число начальных строк. Укажите неотрицательное безопасное целое. Короткий результат вернётся целиком.

### Другие пути импорта

- `import type { PreviewOptions } from "@foldy/frame/adapter"` · `PreviewOptions`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = data.pipe(Frame.preview(options), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"n":1}]
```

## Поведение

Поле `rows` обязательно. Допустимо неотрицательное целое число в безопасном диапазоне. Неверный предел даёт `Frame.InvalidPlan`. Ноль или пустой результат дают пустой массив. Более короткий результат возвращается как есть, включая пропуски.

## См. также

- [Потоки и снимки](/foldy/ru/docs/streams-and-snapshots.md)

[`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.CollectOptions`](/foldy/ru/docs/reference/frame/Frame.CollectOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L14)
