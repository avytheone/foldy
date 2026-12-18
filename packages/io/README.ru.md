# `@foldy/io`

[Руководство](https://avytheone.github.io/foldy/ru/docs/io/) · [Чтение CSV](https://avytheone.github.io/foldy/ru/docs/csv/) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#io) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Читайте и записывайте CSV и JSON Lines с проверкой через Effect Schema. Передайте путь к файлу или подключите поток байтов и приёмник приложения. Для [Parquet](https://avytheone.github.io/foldy/ru/docs/parquet/) опишите вход и цель записи.

## Прочитайте одну продажу из потока

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const sale = Schema.Struct({ title: Schema.String, units: Schema.fromJsonString(Schema.Finite) })
const bytes = Stream.make("title,units\nRelay,2\n").pipe(Stream.encodeText)
const sales = Source.csv({ name: "till", bytes }, { schema: sale })

console.log(await Effect.runPromise(Frame.collect(sales).pipe(Effect.provide(Frame.local))))
```

Поле `units` теперь содержит число `2`. Если ячейка пуста или число записано неверно, вы получите `RecordError` с именем источника и номером записи, начиная с единицы.

## Подключите доступ к файлам

Импортируйте `NodeFiles` из `@foldy/io/node`. Передайте `Layer.merge(Frame.local, NodeFiles.layerFileSystem)` для чтения или `Layer.merge(Frame.local, NodeFiles.layer)` для конвертации одного файла в другой.

[Отчёт JSONL по двум CSV](docs/ru/csv-report.md) · [Формат CSV](https://avytheone.github.io/foldy/ru/docs/csv/) · [Приёмники](https://avytheone.github.io/foldy/ru/docs/destinations/) · [Преобразование файла](https://avytheone.github.io/foldy/ru/docs/examples/io/convert/)

## Опишите запрос к Parquet

Укажите нужные столбцы доверенного файла в [`Parquet.scan<Row>(path, columns)`](https://avytheone.github.io/foldy/ru/docs/api/#Parquet.scan). Для нативной записи передайте `Parquet.target(path)` в `Frame.write`. [План](https://avytheone.github.io/foldy/ru/docs/examples/io/parquet/) можно изучить без драйвера. При запуске подключите [исполнителя Polars](https://avytheone.github.io/foldy/ru/docs/polars/).

## Запуск из исходников

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

[Установите зависимости в репозитории](https://avytheone.github.io/foldy/ru/docs/start/) и выполните команду из его корня.

```sh
bun packages/io/examples/bytes.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
