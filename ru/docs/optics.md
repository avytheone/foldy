# Оптики и выборки

**Оптика поля** позволяет один раз указать столбец и сохранить его тип. Добавьте условие и получите **выборку**. Подходящие ячейки можно прочитать или изменить в новой таблице. То же поле пригодится и для обучения модели.

**Оптики и выборки**. Тайм-ауты серверов равны 2, 5 и 8 секундам. Одно правило отмечает значения больше 4.

- Прочитать → 5 с · 8 с. Выборка вернула только подходящие ячейки столбца с тайм-аутом.
- Ограничить четырьмя → 2 с · 4 с · 4 с. При обновлении сохраняются все три строки и остальные поля. Исходная таблица остаётся прежней.

В Side B решили снизить на 2 цены от 20. Дополнительно можно задать минимальный остаток. Какие ценники заменить? Как будет выглядеть весь каталог после скидки?

## Получите оптику из схемы

Поле можно объявить ещё до появления таблицы. В модуле с правилами достаточно импортировать `Selection` и схему Effect.

```ts
import { Selection } from "@foldy/frame/selection"
import { Schema } from "effect"

const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NumberFromString,
}).pipe(Selection.withOptics)

const price = Offer.optic($ => $.price)
const row = Schema.decodeSync(Offer)({ title: "Relay", price: "20" })
console.log(price.read(row), price.lens.replace(18, row))
```

Цена декодируется в число 20. Линза возвращает новую запись с ценой 18. У `Offer.optic("price")` и `Offer.optic($ => $.price)` одинаковый тип. В обоих случаях редактор подскажет подходящие ключи. Функция внутри `optic` выбирает один ключ схемы и вызывается один раз при создании поля.

`Selection.withOptics` возвращает новую схему и сохраняет исходную без изменений. Проверки, аннотации и кодеки продолжают работать. Если вы меняете состав полей через `mapFields`, примените `Selection.withOptics` к новой схеме. Для обычной схемы доступна и запись `Frame.field(Offer, "price")`.

## Выберите строки или измените цены

Оставьте минимальную цену 20 и увеличьте минимальный остаток до 2. У Relay осталась одна копия, поэтому под скидку попадёт только Mono. Теперь поднимите порог цены до 23. Выборка станет пустой. В обновлённом каталоге по-прежнему будут все четыре альбома.

[Открыть интерактивный пример](/foldy/ru/docs/optics/#demo-optics)

```ts
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Effect, Schema } from "effect"

const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NullOr(Schema.Number), copies: Schema.Int,
}).pipe(Selection.withOptics)
const title = Offer.optic("title")
const price = Offer.optic($ => $.price)
const sale = Selection.where(Offer, $ => $.price.gte(20).and($.copies.gte(1)))
const tags = sale.select(title, price)
const prices = sale.select(price)

const catalog = Frame.fromRows([
  { title: "Orbit", price: 18, copies: 2 },
  { title: "Relay", price: 20, copies: 1 },
  { title: "Mono", price: 22, copies: 3 },
  { title: "Dunes", price: null, copies: 6 },
])

const selected = catalog.pipe(Frame.select(tags))
const revised = catalog.pipe(Frame.update(prices, p => p.sub(2)))
const report = Effect.all([Frame.collect(selected), Frame.collect(revised)])
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

- `Frame.where(sale)` оставляет полные строки Relay и Mono. `Frame.select(tags)` выбирает только их названия и исходные цены 20 и 22.
- `Frame.update(prices, change)` сохраняет все строки и столбцы. Меняются только две подходящие цены. Они становятся равны 18 и 20. При `false` и `null` цена сохраняется.

Каждый шаг видит данные на своём входе. Если применить фильтр **после** скидки, останется только Mono. Исходный каталог не меняется. Сравнить две версии можно через [Frame.diff](/foldy/ru/docs/combine.md) с параметрами `{ key: [title.name], compare: [price.name] }`.

## Используйте выборку повторно

`Selection.where(Offer, test)` требует декодированную форму `Offer` и допускает дополнительные столбцы. Если в других таблицах столбцов меньше, укажите, какие нужны условию. Например, `const many = Selection.where(Offer.optic("copies").when(n => n.gt(100)))` требует только `copies`. Для запроса с `many.select(price)` понадобится ещё `price`.

Когда условие и изменение относятся к одному полю, достаточно `const high = price.when(p => p.gte(20))`. Правило можно сразу передать в `Frame.where(high)` и `Frame.update(high, p => p.sub(2))`. Второй вызов строит тот же план, что и `Frame.derive(high.over(p => p.sub(2)))`.

Чтобы прочитать столбцы в заданных [позициях](/foldy/ru/docs/queries.md), передайте в `Frame.select` одну из выборок.

| Выборка | Альбомы из каталога |
| --- | --- |
| `Selection.slice(1, 3).select(title, price)` | Relay, Mono |
| `Selection.takeAt([-1, 0, -1]).select(title)` | Dunes, Orbit, Dunes |

Позиции отсчитываются в текущем порядке. Если порядок может меняться, сначала отсортируйте строки по уникальному ключу. Выборки по позициям и выборки нескольких столбцов доступны для чтения. Для `Frame.update` укажите одно поле и условие.

## Передайте поле в расчёт

Для одного выражения достаточно `$ => $.price`. Поле удобно завести, когда один столбец нужен в нескольких расчётах. Запросу достаточно тех ключей, которые он читает. Передайте фиксированный список полей в `Frame.select`, возьмите `Frame.series(price)` для расчёта [квантиля](/foldy/ru/docs/aggregation.md) или вызовите `price.read($)` внутри выражения.

На обычной записи `price.read(row)` возвращает значение. На `$` текущего шага строит новое выражение. Для повторного использования сохраняйте **саму функцию чтения**. Выражение из другой области видимости не пройдёт проверку и даст `InvalidPlan`.

Передайте поле прямо в `Stats.describe(price)` или `Stats.correlation({ x: price, y: copies })`. Такие расчёты можно сохранить рядом с выборкой и применять после `Frame.select`. [Пример с ценами в наличии](/foldy/ru/docs/examples/stats/offer-prices.md).

Для регулярного ряда продаж задайте `Forecast.series({ requires: Sale.fields, time: day, value: copies })`. В [примере с 11-й неделей](/foldy/ru/docs/examples/forecast/week-11.md) поле `day` ограничивает период обучения, а `copies` используется и для сводки, и для прогноза.

Один набор параметров [бутстрепа](/foldy/ru/docs/resampling.md) подходит для массива и фрейма.

```ts
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"

const Quote = Schema.Struct({ price: Schema.Finite, week: Schema.Int })
const price = Frame.field(Quote, "price")
const week = Frame.field(Quote, "week")
const rows = [18, 19, 21, 20, 22, 21, 19, 20].map((price, i) => ({
  price, week: 1 + Math.floor(i / 2),
}))
const sample = { value: price, clusterBy: week, random: { seed: 64723 }, resamples: 1000 }
const estimates = Effect.all([
  Stats.bootstrapMean(rows, sample),
  Stats.bootstrapMean(Frame.fromRows(rows), sample),
])
console.log(await Effect.runPromise(estimates.pipe(Effect.provide(Frame.local))))
```

Оба расчёта дают среднее **20** и границы **19 и 21**. Четырёх недель здесь хватает для сверки двух способов расчёта. Чтобы воспроизвести бутстреп при чтении файла, сначала отсортируйте строки по устойчивому ключу.

## Измените один параметр

Оптика выделяет часть значения. **Линза** всегда находит одну такую часть и позволяет заменить её с сохранением остальных данных. Для декодированного предложения вызов `price.lens.replace(18, offer)` вернёт новое предложение. Через композицию с другой оптикой Effect можно добраться до той же цены внутри записи о товаре.

```ts
import { Frame } from "@foldy/frame"
import { Effect, Optic, Schema } from "effect"

const Offer = Schema.Struct({ title: Schema.String, price: Schema.Finite })
const price = Frame.field(Offer, "price")
const base = { shop: "Side B", offer: { title: "Relay", price: 20 } }
const focus = Optic.id<typeof base>().key("offer").compose(price.lens)

const cases = Frame.vary(base, focus, [18, 20, 22]).pipe(
  Frame.select($ => ({ shop: $.shop, title: $.offer.title, price: price.read($.offer) })),
)
console.table(await Effect.runPromise(Frame.collect(cases).pipe(Effect.provide(Frame.local))))
```

Во всех трёх строках сохраняются Side B и Relay. `Frame.vary` принимает любую полную линзу Effect и создаёт строки **сразу в памяти**. Каждая замена начинается с `base`. Порядок и повторы сохраняются. Полученный ленивый фрейм можно передать в [model.predict](/foldy/ru/docs/models.md). Если коллекция уже в памяти и нужен обход нескольких элементов, соберите записи через `Optic.getAll` перед вызовом `Frame.fromRows`.

## Учитывайте ограничения

- `Frame.field` принимает имя одного обязательного скалярного поля обычной записи `Schema.Struct`. Поле может допускать `null`. Если неизвестная цена означает ноль, `Frame.derive(price.over(p => p.fillNull(0)))` сузит тип результата до `number`.
- Если сам ключ необязательный, [Frame.requireValues("price")](/foldy/ru/docs/queries.md) оставит строки с известной ценой. Объявите поле по схеме, где `price` обязателен. Линза работает с декодированным типом. При замене схема не проверяется, поэтому входные данные извне проверьте отдельно.
- Обновление поля строит обычную проекцию `derive`. Условная замена использует `Frame.ifElse`. Исполнитель видит привычные выражения. Применяйте линзу к записи, а `$` используйте для построения выражений.
- [Polars](/foldy/ru/docs/polars.md) и локальный исполнитель умеют читать поля вложенных структур. При `offer: null` выражение `price.read($.offer)` даёт `null`, даже если цена обязательна для каждого предложения. Если ключа `offer` нет, локально получится `undefined`. Обновлять можно столбцы верхнего уровня. Произвольные функции линзы выполняются в памяти и не попадают в план Parquet.

[Запускаемый пример](/foldy/ru/docs/examples/frame/optics.md) · [Справочник](/foldy/ru/docs/api/#Frame.field)

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`field.read`](/foldy/ru/docs/reference/frame/field.read.md) · [`field.lens`](/foldy/ru/docs/reference/frame/field.lens.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`expr.gte`](/foldy/ru/docs/reference/frame/expr.gte.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`Frame.vary`](/foldy/ru/docs/reference/frame/Frame.vary.md)
