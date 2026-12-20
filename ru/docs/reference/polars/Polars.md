# Polars

`@foldy/polars` · namespace

Слои нативного выполнения поддерживаемых планов Parquet. Стройте запрос операциями `Frame` и выбирайте слой при запуске.

```ts
import { Polars } from "@foldy/polars"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(dir, "data.parquet")
  pl.DataFrame({ id: ["A", "B"] }).writeParquet(path)
  const data = Parquet.scan<{ id: string }>(path, { id: true })
  const read = Frame.collect(data).pipe(Effect.provide(Polars.layerReadOnly))
  console.log(JSON.stringify(await Effect.runPromise(read)))
} finally {
  await rm(dir, { recursive: true })
}
```

Результат

```json
[{"id":"A"},{"id":"B"}]
```

## Поведение

Построение плана не требует драйвера. При сборке слоя загружается нативная библиотека, возможна ошибка `Frame.ExecutionFailed`. Вызов `Frame.check` проверяет операции и объявленные поля без открытия файла. Физические типы драйвер обнаруживает при выполнении. Автоматического перехода к локальному исполнению нет.

Для выдачи в JavaScript исключите знаковый Int64, в том числе во вложенных значениях и при пустом результате. Уберите столбец проекцией или преобразуйте его в текст. UInt64 представлен как bigint. При inner и left запрещены знаковый Int64 и вложенные столбцы даже вне ключа. Semi и anti проверяют только типы ключей. Упорядоченные окна выполняются нативно. Потоки, снимки, максимум по всему разделу, точная арифметика и квантили доступны локально.

## TypeScript

[`Polars.layerWithoutDependencies`](/foldy/ru/docs/reference/polars/Polars.layerWithoutDependencies.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md)

## См. также

- [Polars и Parquet](/foldy/ru/docs/polars.md)

[`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Polars.layerWithoutDependencies`](/foldy/ru/docs/reference/polars/Polars.layerWithoutDependencies.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L18)
