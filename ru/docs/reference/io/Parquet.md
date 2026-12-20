# Parquet

`@foldy/io` · namespace

Описывает вход или выход Parquet для одного файла. Пакет IO задаёт описание, а чтение или запись выполняет выбранный исполнитель.

```ts
import { Parquet } from "@foldy/io"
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

## TypeScript

[`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md)

### Другие пути импорта

- `import { Parquet } from "@foldy/io/files"` · `Parquet`

## См. также

- [Запрос к Parquet](/foldy/ru/docs/parquet.md)

[`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L11)
