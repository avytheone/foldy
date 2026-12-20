# `@foldy/polars`

Выполняйте запросы Foldy к локальным файлам Parquet на нативном движке Polars. Передайте ему фильтрацию, выбор столбцов и группировку. Верните в TypeScript небольшую сводку или сразу запишите результат в новый файл Parquet.

[Поддерживаемые операции](https://avytheone.github.io/foldy/ru/docs/polars/) · [Большие объёмы данных](https://avytheone.github.io/foldy/ru/docs/large-inputs/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/?pkg=polars&format=repo) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#polars) · [npm](https://www.npmjs.com/package/@foldy/polars) · [English](README.md)

**Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** [Что в выпуске](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.ru.md)

## Установка

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/io@0.1.0 @foldy/polars@0.1.0 nodejs-polars@0.26.2
```

Версии пакетов Foldy в одном проекте должны совпадать.

Сохраните программу ниже как `main.ts` в проекте с ESM и запустите её командой `node main.ts` на Node.js 24 или `bun main.ts`.

## Посчитайте чеки в архиве

Для запуска нужен нативный модуль `nodejs-polars` под вашу платформу. Первые три строки после импортов создают временный файл Parquet. Если файл уже есть, начните с `Parquet.scan`. Подставьте путь и укажите проверенные столбцы.

![Три чека объединяются в две группы. Два чека с Relay и один с Orbit.](docs/example.svg)

```ts
import { mkdtempDisposable } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

await using dir = await mkdtempDisposable(join(tmpdir(), "foldy-"))
const path = join(dir.path, "sales.parquet")
pl.DataFrame({ title: ["Relay", "Orbit", "Relay"] }).writeParquet(path)

const report = Parquet.scan<{ title: string }>(path, { title: true }).pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize(() => ({ receipts: Frame.count() })),
  Frame.orderBy($ => [$.receipts.desc(), $.title.asc()]),
  Frame.collect({ maxRows: 10 }),
  Effect.provide(Polars.layerReadOnly),
)

console.log(JSON.stringify(await Effect.runPromise(report)))
```

```json
[
  {"title":"Relay","receipts":2},
  {"title":"Orbit","receipts":1}
]
```

**Лимит относится к группам.** При одиннадцати разных названиях запрос вернёт ошибку. А одиннадцать миллионов чеков с теми же двумя названиями дадут две строки результата. Объём вычислений и расход памяти внутри Polars этот лимит не ограничивает.

## Выберите исполнителя

- [`Polars.layerReadOnly`](https://avytheone.github.io/foldy/ru/docs/reference/polars/Polars.layerReadOnly/) разрешает чтение. В примере для создания входного файла мы отдельно вызываем `nodejs-polars`.
- [`Polars.layer`](https://avytheone.github.io/foldy/ru/docs/reference/polars/Polars.layer/) разрешает и [запись в Parquet](https://avytheone.github.io/foldy/ru/docs/examples/polars/write-parquet/) через `Frame.write(Parquet.target(path))`.
- [`Frame.check`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.check/) проверяет, поддерживает ли исполнитель план. [`Parquet.scan`](https://avytheone.github.io/foldy/ru/docs/reference/io/Parquet.scan/) доверяет объявленным типам. Сверьте допустимость пропусков. При переводе больших 64-битных идентификаторов в `number` можно потерять точность.

## Запуск из исходников

[Клонируйте репозиторий](https://avytheone.github.io/foldy/ru/docs/start/) и выполните в его корне `bun install --frozen-lockfile`.

Программа ниже [сравнивает результаты двух исполнителей](https://avytheone.github.io/foldy/ru/docs/examples/polars/parquet-report/) по числу проданных пластинок в архиве из четырёх строк.

```sh
bun packages/polars/examples/parquet-report.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
