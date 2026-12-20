# Polars.layerReadOnly

`@foldy/polars` · value

Предоставляет `Frame.Executor` для чтения, просмотра и проверки плана Parquet. Попытка нативной записи даёт `Frame.ExportDenied` до открытия входа.

```ts
import { Polars } from "@foldy/polars"
```

```text
Frame.collect(plan).pipe(Effect.provide(Polars.layerReadOnly))
```

## TypeScript

```ts
Layer.Layer<Executor, ExecutionFailed, never>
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

## См. также

- [Polars и Parquet](/foldy/ru/docs/polars.md)

- [Перенести отчёт на Parquet](/foldy/ru/docs/examples/polars/parquet-report.md)
- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.ExportDenied`](/foldy/ru/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutionFailed`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L24)
