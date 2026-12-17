# `@foldy/polars`

[Руководство](https://avytheone.github.io/foldy/ru/docs/polars/) · [API](https://avytheone.github.io/foldy/ru/docs/api/#Polars.layer) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Выполняйте запросы Foldy к локальным файлам Parquet с нативным драйвером Polars. Начните со слоя только для чтения и верните в TypeScript небольшой результат.

## Посмотрите первые строки доверенного файла

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"

type Sale = { title: string; units: number }

export const preview = (path: string) =>
  Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.where($ => $.units.gt(0)),
    Frame.preview({ rows: 10 }),
    Effect.provide(Polars.layerReadOnly),
  )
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
