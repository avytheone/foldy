# Статистика в Side B

На месте полки, которая приносит две продажи за смену, хотят поставить кабину прослушивания. Сколько дополнительных пластинок купят посетители, если смогут сначала их послушать?

## Начните с одного числа в неделю

Каждую неделю в Side B выбирали две сопоставимые смены. В какую из них будет работать кабина, решали жребием. Каждое число ниже — **продажи с кабиной минус продажи без неё**. Минус означает, что в смену с кабиной продали меньше. Вечер премьеры остался без пары, поэтому разность для него неизвестна. Все данные в этой истории вымышлены.

<!-- interactive -->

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

Получится `12 1 2 2.5`. Для двенадцати недель есть пары, одну пропустили. Средний прирост — две пластинки, медианный — две с половиной. **В среднем по этой выборке** кабина сравнялась с полкой. В отдельные недели продажи падали. Прежде чем убирать полку, [оцените неопределённость](mean-tests.md).

Если вы только знакомитесь с Foldy, [подготовьте проект](../../../frame/docs/ru/start.md) и запустите [пилотный пример](../../examples/pilot.ts). В нём есть оба столбца продаж, поэтому расчёт легко изменить.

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

При любой посещаемости средняя прибавка равна двум пластинкам. Стандартное отклонение прибавки в людные смены около **2,92**, в тихие — **1,83**. Оно описывает разброс по неделям. Стандартная ошибка общей средней равна **0,64** и характеризует неопределённость оценки среднего при независимых наблюдениях.

## Один расчёт для нескольких выборок

Какая средняя цена у пластинок в наличии? Связана ли она с остатком? Опишите два расчёта один раз через [оптики полей](../../../frame/docs/ru/optics.md). Их можно вынести в отдельный модуль и применить к любому фрейму с нужными столбцами.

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

Для дополнительных настроек передайте объект, например `Stats.describe({ value: price, missing: "fail" })`. Для вычислений можно сочетать поле с выражением, например `Stats.correlation({ x: price, y: $ => $.copies.mul(2) })` внутри `sample.pipe(...)`. В [полном примере](../../examples/offer-prices.ts) те же поля участвуют в бутстрепе по магазинам.

## Выберите вопрос

| Что нужно решить? | С чего начать |
| --- | --- |
| Хватит ли восьми копий? | [Распределения, квантили и моделирование](distributions.md) |
| Окупается ли кабина? | [Парные и независимые выборки](mean-tests.md) |
| С каким плейлистом слушают дольше? | [Сравнение групп, ранги и поправки](groups-and-ranks.md) |
| Помогает ли приглашение продать пластинку? | [Доли и точные тесты](proportions.md) |
| Почему один вечер изменил корреляцию? | [Пирсон, Спирмен и Кендалл](correlation.md) |
| Как обучить, сохранить и подключить модель? | [Классы моделей, прогноз и Layer](models.md) |
| Сколько заказать в расчёте на 30 посетителей? | [Линейная регрессия](regression.md) и [модели для счётных данных](generalized-models.md) |
| Сколько заказать, если известны только прошлые продажи? | [Временные ряды с @foldy/forecast](../../../forecast/docs/ru/README.md) |
| Какая неделя сильнее всего повлияла на модель? | [Влияние наблюдений и проверка остатков](diagnostics.md) |
| Как учесть связь между днями одной недели? | [Кластерный бутстреп, гистограммы и PCA](resampling.md) |

## Уточните, какие строки попали в расчёт

У рассмотренных методов вызовы `Stats.describe(frame, options)` и `frame.pipe(Stats.describe(options))` возвращают один и тот же ленивый Effect. Подключайте исполнителя один раз на границе приложения. Требования и ошибки источника сохраняются в типе Effect. Если нужно несколько раз проанализировать меняющийся источник локально, получите общий снимок через [Frame.withMaterialized](../../../frame/docs/ru/execution.md).

- Селекторы оставляют в проекции только нужные поля. Исполнитель выполняет запрос, затем статистические методы работают с собранными наблюдениями в памяти. Фильтруйте заранее и указывайте `maxRows`. При превышении лимита получите `OutputLimitExceeded` **до** удаления пропусков. Без лимита размер результата не ограничен.
- По умолчанию пропуск в любом выбранном столбце исключает наблюдение целиком. Пары и признаки остаются согласованными. Проверяйте `n` и `dropped` или задайте `missing: "fail"`. Сам факт отсутствия значения может быть важен. Удаление строк не устраняет смещение выборки.
- Бесконечность и NaN в полных строках дают `StatsError`. Если указано поле `row`, строки отсчитываются от единицы в результате проекции. `column` обозначает роль или имя признака. Для равномерного временного ряда нужны полные наблюдения.

Условия применения отдельных методов собраны в [справочнике](stats-api.md). Работу с CSV, JSONL и Parquet показывает [отчёт по четырём источникам](source-parity.md).
