# Polars.layerWithoutDependencies

`@foldy/polars` · value

Позволяет предоставить собственный `FileWriter` для слоя Polars. Сервис записи требуется при сборке слоя даже для запроса на чтение.

```ts
import { Polars } from "@foldy/polars"
```

```text
Polars.layerWithoutDependencies.pipe(Layer.provide(writer))
```

## TypeScript

```ts
Layer.Layer<Executor, ExecutionFailed, FileWriter>
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"

const layer = Polars.layerWithoutDependencies.pipe(
  Layer.provide(NodeFiles.layerWriter),
)
const plan = Parquet.scan<{ id: string }>("data.parquet", { id: true })
const check = Frame.check(plan).pipe(Effect.as("ok"), Effect.provide(layer))
console.log(JSON.stringify(await Effect.runPromise(check)))
```

Результат

```json
"ok"
```

## Поведение

В примере стандартный сервис передан явно. Собственный сервис должен предоставить временный путь, доступный нативному драйверу. Вход драйвер открывает самостоятельно. Если запись не нужна, выберите `Polars.layerReadOnly`.

Построение плана не требует драйвера. При сборке слоя загружается нативная библиотека, возможна ошибка `Frame.ExecutionFailed`. Вызов `Frame.check` проверяет операции и объявленные поля без открытия файла. Физические типы драйвер обнаруживает при выполнении. Автоматического перехода к локальному исполнению нет.

## См. также

- [Polars и Parquet](/foldy/ru/docs/polars.md)

[`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`FileWriterService`](/foldy/ru/docs/reference/io/FileWriterService.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutionFailed`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L12)
