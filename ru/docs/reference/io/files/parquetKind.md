# parquetKind

`@foldy/io/files` · value

Строковый идентификатор внешнего источника Parquet. При реализации исполнителя проверяйте его у узла плана `External`.

```ts
import { parquetKind } from "@foldy/io/files"
```

## TypeScript

```ts
"file.parquet"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import { Parquet, parquetKind } from "@foldy/io/files"

const plan = Parquet.scan<{ id: string }>("data.parquet", { id: true })
console.log(JSON.stringify(Frame.explain(plan).requires.includes(parquetKind)))
```

Результат

```json
true
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`external`](/foldy/ru/docs/reference/frame/adapter/external.md) · [`ExternalSource`](/foldy/ru/docs/reference/frame/adapter/ExternalSource.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L8)
