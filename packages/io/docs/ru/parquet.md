# Запрос к Parquet

**Parquet** хранит данные по столбцам. Если из широкого архива нужны два поля, остальные часто можно пропустить при чтении. В запросе укажите файл и столбцы, а для чтения подключите совместимый исполнитель.

<!-- idea:parquet -->

Касса хранит чеки за год в Parquet. Для отчёта нужны только название пластинки и количество. Укажите эти столбцы через `@foldy/io`. Приложение выберет исполнителя при запуске отчёта.

## Выберите доверенные столбцы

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

[Зачем здесь магазин пластинок? Введение в практикум Side B](../../../frame/docs/ru/side-b.md)
