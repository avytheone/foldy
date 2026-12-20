# Статистика в Side B

**Выборка** — это наблюдения, по которым вы отвечаете на вопрос. Для начала посчитайте, сколько их. Сравните среднее с **медианой**, значением в середине упорядоченного списка. Если они далеко друг от друга, поищите необычные наблюдения.

**Среднее и медиана**. Четыре сборки заняли по 2 минуты, одна — 22. Сколько времени закладывать?

- Обычное ожидание → 2 минуты. В середине упорядоченного списка стоит двойка. Медиана даёт ориентир для обычной сборки. Долгие сборки всё ещё возможны.
- Машинное время → 6 минут на сборку. На пять сборок ушло 30 минут. При расчёте ресурсов на всю очередь важно учесть и долгую сборку.

На месте полки, которая приносит две продажи за смену, хотят поставить кабину прослушивания. Сколько дополнительных пластинок купят посетители, если смогут сначала их послушать? Во время испытания временная кабина стоит в свободном углу. Полка остаётся на месте в обеих сменах.

## Начните с одного числа в неделю

Каждую неделю в Side B выбирали две сопоставимые смены. В какую из них будет работать кабина, решали жребием. Каждое число ниже — **продажи с кабиной минус продажи без неё**. Минус означает, что в смену с кабиной продали меньше. Вечер премьеры остался без пары, поэтому разность для него неизвестна. Все данные в этой истории вымышлены.

[Открыть интерактивный пример](/foldy/ru/docs/stats/#demo-stats)

В своём проекте с ESM установите Stats вместе с Frame и Effect.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0
```

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const gains = [-1, 3, 4, 0, 2, 5, 1, 1, 4, 3, -2, 4, null]
const weeks = Frame.fromRows(gains.map(copies => ({ copies })))

const report = weeks.pipe(Stats.describe({ value: $ => $.copies, maxRows: 13 }))
const result = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(result.n, result.dropped, result.mean, result.median)
```

Получится `12 1 2 2.5`. Для двенадцати недель есть пары, одну пропустили. Средний прирост — две пластинки, медианный — две с половиной. **В среднем по этой выборке** кабина сравнялась с полкой. В отдельные недели продажи падали. Прежде чем убирать полку, [оцените неопределённость](/foldy/ru/docs/mean-tests.md).

Если вы только знакомитесь с Foldy, [скачайте репозиторий](/foldy/ru/docs/start/#запустите-примеры-из-репозитория) и запустите [пилотный пример](/foldy/ru/docs/examples/stats/pilot.md). В нём есть оба столбца продаж, поэтому расчёт легко изменить.

```sh
bun packages/stats/examples/pilot.ts
```

## Запишите вопрос в виде запроса

Через `$` доступны выражения для столбцов этого фрейма. Например, `value: $ => $.booth.sub($.plain)` считает прибавку прямо в запросе. Чтобы посчитать среднее в каждой группе, используйте `Frame.mean` внутри `Frame.summarize`. Для анализа всей выбранной совокупности строк используйте `Stats`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shifts = Frame.fromRows([
  { busy: true, gains: [3, 0, 5, 4, -2] },
  { busy: false, gains: [-1, 4, 2, 1, 1, 3, 4] },
].flatMap(({ busy, gains }) => gains.map(gain => ({ busy, gain }))))

const report = shifts.pipe(
  Frame.groupBy($ => ({ busy: $.busy })),
  Frame.summarize($ => ({ mean: Frame.mean($.gain), sd: Frame.stdDev($.gain) })),
  Frame.collect,
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

В обеих группах средняя прибавка составила по две пластинки. В пяти полных парах на смену с кабиной пришло не меньше 30 посетителей, в семи — меньше. Такое разбиение описывает выборку. По нему нельзя установить, как посещаемость влияет на прибавку. Стандартное отклонение прибавки в людные смены около **2,92**, в тихие — **1,83**. Оно описывает разброс по неделям. Стандартная ошибка общей средней равна **0,64** и характеризует неопределённость оценки среднего при независимых наблюдениях.

## Один расчёт для нескольких выборок

Какая средняя цена у пластинок в наличии? Связана ли она с остатком? Опишите два расчёта один раз через [оптики полей](/foldy/ru/docs/optics.md). Их можно вынести в отдельный модуль и применить к любому фрейму с нужными столбцами.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Offer = Schema.Struct({
  price: Schema.NullOr(Schema.Number), copies: Schema.Int,
}).pipe(Selection.withOptics)
const price = Offer.optic($ => $.price)
const copies = Offer.optic("copies")

const available = Selection.where(copies.when(n => n.gt(0))).select(price, copies)
const prices = Stats.describe(price)
const relation = Stats.correlation({ x: price, y: copies })

const catalog = Frame.fromRows([
  { price: 18, copies: 2 }, { price: 20, copies: 1 }, { price: 22, copies: 3 },
  { price: null, copies: 6 }, { price: 40, copies: 0 },
])
const sample = catalog.pipe(Frame.select(available))
const result = Effect.all({ summary: sample.pipe(prices), pair: sample.pipe(relation) })
const { summary, pair } = await Effect.runPromise(result.pipe(Effect.provide(Frame.local)))
console.log(summary.n, summary.dropped, summary.mean, pair.coefficient)
```

Получится `3 1 20 0.5`. Выборка оставила четыре предложения в наличии. Цена одного из них неизвестна, поэтому в расчёт вошли три строки. `dropped` учитывает только пропуски **после** применения выборки.

Для дополнительных настроек передайте объект, например `Stats.describe({ value: price, missing: "fail" })`. Для вычислений можно сочетать поле с выражением, например `Stats.correlation({ x: price, y: $ => $.copies.mul(2) })` внутри `sample.pipe(...)`. В [полном примере](/foldy/ru/docs/examples/stats/offer-prices.md) те же поля участвуют в бутстрепе по магазинам.

## Выберите вопрос

| Что нужно решить? | С чего начать |
| --- | --- |
| Хватит ли восьми копий? | [Распределения, квантили и моделирование](/foldy/ru/docs/distributions.md) |
| Окупается ли кабина? | [Парные и независимые выборки](/foldy/ru/docs/mean-tests.md) |
| С каким плейлистом слушают дольше? | [Сравнение групп, ранги и поправки](/foldy/ru/docs/groups-and-ranks.md) |
| Помогает ли приглашение продать пластинку? | [Доли и точные тесты](/foldy/ru/docs/proportions.md) |
| Почему один вечер изменил корреляцию? | [Пирсон, Спирмен и Кендалл](/foldy/ru/docs/correlation.md) |
| Как обучить, сохранить и подключить модель? | [Классы моделей, прогноз и Layer](/foldy/ru/docs/models.md) |
| Сколько заказать в расчёте на 30 посетителей? | [Линейная регрессия](/foldy/ru/docs/regression.md) и [модели для счётных данных](/foldy/ru/docs/generalized-models.md) |
| Сколько заказать, если известны только прошлые продажи? | [Временные ряды с @foldy/forecast](/foldy/ru/docs/forecast.md) |
| Какая неделя сильнее всего повлияла на модель? | [Влияние наблюдений и проверка остатков](/foldy/ru/docs/diagnostics.md) |
| Сколько поставок заняли десять дней или дольше? | [Гистограмма](/foldy/ru/docs/resampling/#посчитайте-доставки-по-интервалам) |
| Какие альбомы чаще слушают в магазине, а какие заказывают в сети? | [Метод главных компонент](/foldy/ru/docs/resampling/#сопоставьте-несколько-признаков) |
| Как учесть связь между днями одной недели? | [Бутстреп по неделям](/foldy/ru/docs/resampling/#сохраните-связь-дней-одной-недели) |

## Уточните, какие строки попали в расчёт

У рассмотренных методов вызовы `Stats.describe(frame, options)` и `frame.pipe(Stats.describe(options))` возвращают один и тот же ленивый Effect. Подключайте исполнителя один раз на границе приложения. Требования и ошибки источника сохраняются в типе Effect. Если нужно несколько раз проанализировать меняющийся источник локально, получите общий снимок через [Frame.withMaterialized](/foldy/ru/docs/execution.md).

- Селекторы оставляют в проекции только нужные поля. Исполнитель выполняет запрос, затем статистические методы работают с собранными наблюдениями в памяти. Фильтруйте заранее и указывайте `maxRows`. При превышении лимита получите `OutputLimitExceeded` **до** удаления пропусков. Без лимита размер результата не ограничен.
- По умолчанию пропуск в любом выбранном столбце исключает наблюдение целиком. Пары и признаки остаются согласованными. Проверяйте `n` и `dropped` или задайте `missing: "fail"`. Сам факт отсутствия значения может быть важен. Удаление строк не устраняет смещение выборки.
- Бесконечность и NaN в полных строках дают `StatsError`. Если указано поле `StatsError.row`, строки отсчитываются от единицы в результате проекции. Строка в `StatsError.column` обозначает роль или имя признака. Проверьте тип перед выводом. В Bun в этом поле может оказаться числовая позиция в исходном коде. Для равномерного временного ряда нужны полные наблюдения.

Условия применения отдельных методов собраны в [справочнике](/foldy/ru/docs/stats-api.md). Работу с CSV, JSONL и Parquet показывает [отчёт по четырём источникам](/foldy/ru/docs/source-parity.md).

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md)
