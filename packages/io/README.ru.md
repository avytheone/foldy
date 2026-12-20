# `@foldy/io`

Получите типизированный фрейм из байтов с помощью Effect Schema. Читайте и записывайте CSV и JSON Lines через потоки, приёмники байтов или локальные файлы. Для Parquet здесь описывают вход и место записи, а при запуске подключают исполнителя.

[Чтение CSV](https://avytheone.github.io/foldy/ru/docs/csv/) · [Запись в файл](https://avytheone.github.io/foldy/ru/docs/destinations/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/?pkg=io&format=repo) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#io) · [npm](https://www.npmjs.com/package/@foldy/io) · [English](README.md)

**Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** [Что в выпуске](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.ru.md)

## Установка

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/io@0.1.0
```

Версии пакетов Foldy в одном проекте должны совпадать.

Сохраните программу ниже как `main.ts` в проекте с ESM и запустите её командой `node main.ts` на Node.js 24 или `bun main.ts`.

## В какой записи ошибка?

В названии альбома встречается запятая. Парсер CSV учтёт кавычки. Перед преобразованием в число проверим, что во втором столбце только цифры. Схема примет `02` и отклонит `?` или пустую ячейку.

![Два варианта второй записи. Строка 02 превращается в число 2, а вопросительный знак приводит к RecordError.](docs/example.svg)

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(
  Schema.decodeTo(Schema.FiniteFromString),
)
const sale = Schema.Struct({ title: Schema.String, units: Count })

const read = (cell: string) => {
  const csv = 'title,units\n"Orbit, Live",' + cell + '\n'
  const bytes = Stream.make(csv).pipe(Stream.encodeText)
  return Source.csv({ name: "till", bytes }, { schema: sale }).pipe(
    Frame.collect,
    Effect.catchTag("RecordError", e => Effect.succeed({
      reason: e.reason, record: e.address.record,
    })),
  )
}

const run = Effect.all({ valid: read("02"), invalid: read("?") })
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "valid":[{"title":"Orbit, Live","units":2}],
  "invalid":{"reason":"schema","record":2}
}
```

Заголовок считается **записью № 1**. Первая продажа попадёт в **запись № 2**, даже если название в кавычках занимает несколько строк. В [`RecordError`](https://avytheone.github.io/foldy/ru/docs/reference/io/RecordError/) также есть имя источника. В примере мы перехватили ошибку проверки записи по схеме. Ошибки открытия и чтения источника можно обработать отдельно.

## Подключите данные приложения

- **Поток.** Для примера выше достаточно `Frame.local`. С помощью `Destination.csv` и `Frame.run` можно [преобразовать поток JSON Lines в CSV](https://avytheone.github.io/foldy/ru/docs/examples/io/bytes/).
- **Файлы.** Импортируйте `NodeFiles` из `@foldy/io/node`. Для чтения добавьте `Layer.merge(Frame.local, NodeFiles.layerFileSystem)`. Для [конвертации файлов](https://avytheone.github.io/foldy/ru/docs/examples/io/convert/) понадобится `Layer.merge(Frame.local, NodeFiles.layer)`.
- **Parquet.** [`Parquet.scan`](https://avytheone.github.io/foldy/ru/docs/reference/io/Parquet.scan/) объявляет столбцы, а [`Parquet.target`](https://avytheone.github.io/foldy/ru/docs/reference/io/Parquet.target/) указывает путь для `Frame.write`. Обе операции выполняет [Polars](https://avytheone.github.io/foldy/ru/docs/polars/). Типы в объявлении должны соответствовать файлу.

## Запуск из исходников

[Клонируйте репозиторий](https://avytheone.github.io/foldy/ru/docs/start/) и выполните в его корне `bun install --frozen-lockfile`.

В [примере с остатками](https://avytheone.github.io/foldy/ru/docs/examples/io/csv-report/) программа создаст временный CSV-файл и покажет альбомы, которых осталось меньше трёх.

```sh
bun packages/io/examples/csv-report.ts
```

Дальше можно [соединить два CSV-файла и сохранить отчёт в JSON Lines](https://avytheone.github.io/foldy/ru/docs/csv-report/).

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
