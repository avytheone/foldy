# Frame.local

`@foldy/frame` · value

Готовый слой `Frame.Executor` для массивов, Effect и Stream. Настраивать драйвер не нужно.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.collect(plan).pipe(Effect.provide(Frame.local))
```

## TypeScript

```ts
Layer.Layer<Executor, never, never>
```

### Другие пути импорта

- `import type { local } from "@foldy/frame/adapter"` · `typeof local`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source: Frame<{ n: number }> = Frame.fromRows([{ n: 2 }])
const plan = source.pipe(Frame.select($ => ({ twice: $.n.mul(2) })))
type Result = Frame.Row<typeof plan>
const expected: Result = { twice: 4 }

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"twice":4}]
```

## Поведение

Слой поддерживает потоки строк, снимки, точную арифметику и квантили. Сервисы источника и приёмника предоставляются отдельно. Локальный исполнитель отклонит внешний план Parquet и собственную выгрузку. Для CSV и JSON Lines используйте источники и приёмники из `@foldy/io`.

## См. также

- [Сервисы и слои](/foldy/ru/docs/layers.md)

- [Что заканчивается на полке?](/foldy/ru/docs/examples/frame/shelf.md)
- [Каждый артикул указывает на одну строку?](/foldy/ru/docs/examples/quality/profile.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)

[`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/local.ts#L6)
