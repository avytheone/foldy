# `@foldy/polars`

[Руководство](https://avytheone.github.io/foldy/ru/docs/polars/) · [Большие файлы](https://avytheone.github.io/foldy/ru/docs/large-inputs/) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#polars) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Выполняйте запросы Foldy к локальным файлам Parquet с нативным драйвером Polars. Начните со слоя только для чтения и верните в TypeScript небольшой результат.

## Посмотрите первые строки доверенного файла

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

type Sale = { title: string; units: number }

export const preview = (path: string) =>
  Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.where($ => $.units.gt(0)),
    Frame.orderBy($ => [$.title.asc(), $.units.desc()]),
    Frame.preview({ rows: 10 }),
    Effect.provide(Polars.layerReadOnly),
  )

const folder = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(folder, "sales.parquet")
  pl.DataFrame({
    title: ["Relay", "Orbit", "Relay", "Mono"],
    units: [2, 2, 1, 0],
  }).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(path)
  console.log(JSON.stringify(await Effect.runPromise(preview(path))))
} finally {
  await rm(folder, { recursive: true })
}
```

```json
[{"title":"Orbit","units":2},{"title":"Relay","units":2},{"title":"Relay","units":1}]
```

Описание должно соответствовать файлу, включая возможные пропуски и числовые типы. Исполнитель проверяет поддержку операций. Построчного декодирования по схеме нет.

Для нативной записи используйте `Polars.layer` и `Frame.write(Parquet.target(path))`. Драйвер загружается при сборке слоя. [Готовый пример](https://avytheone.github.io/foldy/ru/docs/examples/polars/parquet-report/) сам создаёт и удаляет временный файл Parquet.

[Поддерживаемые операции и 64-битные идентификаторы](https://avytheone.github.io/foldy/ru/docs/polars/) · [Запись итогов в Parquet](https://avytheone.github.io/foldy/ru/docs/examples/polars/write-parquet/)

## Запуск из исходников

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

[Установите зависимости в репозитории](https://avytheone.github.io/foldy/ru/docs/start/) и выполните команду из его корня.

```sh
bun packages/polars/examples/parquet-report.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
