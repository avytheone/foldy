# Parquet.scan

`@foldy/io` · function

Строит ленивый план для доверенных столбцов одного локального файла Parquet. Задайте тип строки явно.

```ts
import { Parquet } from "@foldy/io"
```

```text
Parquet.scan<{ id: string }>("data.parquet", { id: true })
```

Результат `Frame<A>`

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

Для каждого поля `A` укажите `true`, включая необязательные поля. Чтобы прочитать часть столбцов, сузьте `A`. Физические типы и допустимость пропусков должны соответствовать описанию заранее. Декодирования и приведения на этой границе нет. Драйвер Polars читает один локальный файл без раскрытия шаблонов и поиска разделов Hive.

Построение плана не требует драйвера. При сборке слоя загружается нативная библиотека, возможна ошибка `Frame.ExecutionFailed`. Вызов `Frame.check` проверяет операции и объявленные поля без открытия файла. Физические типы драйвер обнаруживает при выполнении. Автоматического перехода к локальному исполнению нет.

Для выдачи в JavaScript исключите знаковый Int64, в том числе во вложенных значениях и при пустом результате. Уберите столбец проекцией или преобразуйте его в текст. UInt64 представлен как bigint. При inner и left запрещены знаковый Int64 и вложенные столбцы даже вне ключа. Semi и anti проверяют только типы ключей. Упорядоченные окна выполняются нативно. Потоки, снимки, максимум по всему разделу, точная арифметика и квантили доступны локально.

## TypeScript

```ts
<A extends object>(path: string, columns: { readonly [K in keyof A]-?: true; }): Frame<A>
```

### Другие пути импорта

- `import { Parquet } from "@foldy/io/files"` · `Parquet.scan`

## См. также

- [Запрос к Parquet](/foldy/ru/docs/parquet.md)

- [Составить план отчёта по Parquet](/foldy/ru/docs/examples/io/parquet.md)
- [Перенести отчёт на Parquet](/foldy/ru/docs/examples/polars/parquet-report.md)
- [Сохранить итоги силами Polars](/foldy/ru/docs/examples/polars/write-parquet.md)

[`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`parquetKind`](/foldy/ru/docs/reference/io/files/parquetKind.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L13)
