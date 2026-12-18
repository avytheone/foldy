# Запрос к Parquet

**Parquet** хранит данные по столбцам. Если из широкого архива нужны два поля, остальные часто можно пропустить при чтении. В запросе укажите файл и столбцы, а для чтения подключите совместимый исполнитель.

<!-- idea:parquet -->

Касса хранит чеки за год в Parquet. Для отчёта нужны только название пластинки и количество. Укажите эти столбцы через `@foldy/io`. Приложение выберет исполнителя при запуске отчёта.

## Выберите доверенные столбцы

После [подготовки](../../../frame/docs/ru/start.md) сохраните код в корне проекта и выполните `bun plan.ts`.

```ts
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"

type Sale = { title: string; units: number }
const sales = Parquet.scan<Sale>("sales.parquet", { title: true, units: true })
const paid = sales.pipe(Frame.where($ => $.units.gt(0)))

console.log(Frame.explain(paid).requires)
export const preview = Frame.preview(paid, { rows: 10 })
export const save = Frame.write(paid, Parquet.target("paid.parquet"))
```

Вы увидите `["file.parquet", "frame.filter"]`. Построить и изучить запрос можно без драйвера и файла. В [полном примере](../../examples/parquet.ts) чеки сгруппированы по названию пластинки. Для запуска обоих эффектов, `preview` и `save`, нужен сервис `Frame.Executor`.

Передайте путь к одному локальному файлу. У каждого поля `Sale` должна быть отметка `true`. Остальные столбцы можно оставить в архиве. Укажите реальные типы полей и допустимость пропусков. Исполнитель доверяет объявленным типам и пропускает построчное декодирование через Effect Schema. Для проверки входящих текстовых записей используйте [CSV](csv.md) или [JSON Lines](README.md).

## Выберите исполнителя

Для предпросмотра через [Polars](../../../polars/docs/ru/README.md) выполните `await Effect.runPromise(preview.pipe(Effect.provide(Polars.layerReadOnly)))`. Для `save` подключите `Polars.layer`, чтобы исполнитель мог записать результат.

Вызов `Frame.check(paid)` проверяет операции и объявленные столбцы без чтения. При выполнении драйвер сам открывает файл и выясняет физические типы. Слой `Frame.local` отклонит запрос с ошибкой `UnsupportedOperation` для `file.parquet`.

`Parquet.target(path)` поручает движку записать результат прямо в Parquet. В режиме `"create"` по умолчанию занятый путь даёт `TargetExists`. Для замены передайте `{ mode: "replace" }`. [Сервис записи](destinations.md) публикует готовый файл. Для приёмника строк вроде `Destination.csv` используйте `Frame.run` с исполнителем, который умеет выдавать поток строк.

## Преобразуйте небольшой CSV в Parquet

Одного исполнителя для такого плана нет. Источник `Source.csv` создаёт поток. Слой `Frame.local` читает его, но отклоняет `frame.write`. Исполнитель Polars принимает назначение Parquet, но отклоняет `frame.fromStream` и `frame.fromRows`. Смена слоя посреди ленивого плана не перенесёт данные между движками.

Для ограниченного пакета проверьте и соберите строки локально. Запишите их в новый **временный** файл через драйвер `nodejs-polars`, затем прочитайте файл через Foldy для проверки. После [подготовки](../../../frame/docs/ru/start.md) запустите программу командой `bun convert.ts`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet, Source } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const schema = Schema.Struct({
  title: Schema.String,
  units: Schema.fromJsonString(Schema.Finite),
})
const bytes = Stream.make("title,units\nRelay,2\nOrbit,1\n").pipe(Stream.encodeText)
const csv = Source.csv({ name: "sales.csv", bytes }, { schema })
const batch = await Effect.runPromise(csv.pipe(
  Frame.collect({ maxRows: 1000 }), Effect.provide(Frame.local),
))

const folder = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(folder, "sales.parquet")
  pl.DataFrame([
    pl.Series("title", batch.map(row => row.title), pl.String),
    pl.Series("units", batch.map(row => row.units), pl.Float64),
  ]).writeParquet(path)

  type Sale = typeof schema.Type
  const verify = Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.orderBy($ => [$.title.asc()]), Frame.collect(), Effect.provide(Polars.layerReadOnly),
  )
  console.log(JSON.stringify(await Effect.runPromise(verify)))
} finally {
  await rm(folder, { recursive: true })
}
```

```json
[{"title":"Orbit","units":1},{"title":"Relay","units":2}]
```

На 1001-й строке сработает ограничение. Размер каждого поля в байтах оно не ограничивает. В памяти должны поместиться и пакет, и столбцы нативного движка. Драйвер пишет в новый временный каталог напрямую, без гарантий публикации `Frame.write`. Для большого или общего архива вынесите создание и публикацию файлов в отдельный этап загрузки данных.

[Собрать групповой отчёт через исполнитель Polars](../../../polars/docs/ru/README.md)
