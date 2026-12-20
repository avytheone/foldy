# Polars.layer

`@foldy/polars` · value

Выполняет планы Parquet с возможностью нативной записи. Слой сам предоставляет стандартный сервис записи Node.js.

```ts
import { Polars } from "@foldy/polars"
```

```text
Frame.write(plan, target).pipe(Effect.provide(Polars.layer))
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
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = Frame.write(scan(input), Parquet.target(output))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}
```

Результат

```json
{"rows":[{"name":"Ada"}],"secondWrite":"TargetExists"}
```

## Поведение

Построение плана не требует драйвера. При сборке слоя загружается нативная библиотека, возможна ошибка `Frame.ExecutionFailed`. Вызов `Frame.check` проверяет операции и объявленные поля без открытия файла. Физические типы драйвер обнаруживает при выполнении. Автоматического перехода к локальному исполнению нет.

При нативной выгрузке можно сохранить физические столбцы Int64 без преобразования в JavaScript. Сервис сначала готовит временный файл. Стандартный режим цели отклоняет конфликт имён. Отсутствие входа и сбой драйвера могут привести к `Frame.ExecutionFailed`.

Для выдачи в JavaScript исключите знаковый Int64, в том числе во вложенных значениях и при пустом результате. Уберите столбец проекцией или преобразуйте его в текст. UInt64 представлен как bigint. При inner и left запрещены знаковый Int64 и вложенные столбцы даже вне ключа. Semi и anti проверяют только типы ключей. Упорядоченные окна выполняются нативно. Потоки, снимки, максимум по всему разделу, точная арифметика и квантили доступны локально.

## См. также

- [Polars и Parquet](/foldy/ru/docs/polars.md)

- [Сохранить итоги силами Polars](/foldy/ru/docs/examples/polars/write-parquet.md)

[`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutionFailed`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L22)
