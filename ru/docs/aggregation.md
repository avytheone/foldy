# Группы и квантили

**Группа** собирает строки с одинаковым ключом. **Агрегат** даёт по ним один ответ, например количество, сумму или среднее. Сначала решите, чему должна соответствовать одна строка результата.

**Группировка**. Три сборки упали в проектах A, A и B. Что считать на панели?

- Все сбои → 3 сбоя. Общий счётчик показывает, сколько сборок нужно разобрать.
- По проектам → A → 2 · B → 1. У каждого проекта свой счётчик. Теперь можно распределить работу между двумя командами.

Relay встречается в трёх чеках. Продано четыре копии. Один чек принадлежит участнику клуба, а у другого потерялась отметка о членстве. Какую долю продаж дали участники?

## Выберите единицу подсчёта

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", units: 2, member: true },
  { title: "Relay", units: 1, member: null },
  { title: "Relay", units: 1, member: false },
])

const report = sales.pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({
    receipts: Frame.count(),
    copies: Frame.sum($.units),
    amongKnown: Frame.share($.member),
    amongAll: Frame.ratio(Frame.countWhere($.member), Frame.count()),
  })),
)
console.table(await Effect.runPromise(Frame.collect(report).pipe(Effect.provide(Frame.local))))
```

`groupBy` задаёт ключи. `summarize` возвращает по строке на ключ. В группе много исходных строк, поэтому каждое выражение должно указывать, как объединять значения.

| Столбец | Relay | Откуда число |
| --- | ---: | --- |
| `receipts` | 3 | `count` считает строки. |
| `copies` | 4 | `Frame.sum` складывает количество копий. |
| `amongKnown` | 0,5 | Из двух известных отметок одна положительная. |
| `amongAll` | ⅓ | Один подтверждённый участник на три чека. |

Обе доли относятся к чекам. Если важны **экземпляры**, складывайте количество пластинок. Подтверждённый участник купил две из четырёх, поэтому его доля в штуках равна 50%. [Сравнить с Orbit](/foldy/ru/docs/examples/frame/groups.md).

## Пропуски и пустой вход

- `Frame.countWhere` считает истинные условия. `Frame.nUnique` считает разные значения и пропускает пустые, если не задать `includeNull: true`.
- `sum`, `mean`, `min`, `max` и `quantile` пропускают пустые значения, учитывают ноль и возвращают `null`, если ничего не известно. Общая сводка пустой таблицы даёт строку с нулевым счётчиком. С группировкой строк не будет.
- `Frame.weightedMean($.price, { weight: $.units })` даёт одинаковый вес каждому экземпляру. Пары с пропуском и нулевой вес ничего не добавляют. Отрицательный вес при известном значении даёт ошибку. Без положительного веса результат равен `null`.

Суммам и средним нужны конечные значения. Минимум, максимум и квантили отвергают `NaN`. Интерполяция между бесконечностями разных знаков даёт `DataViolation`. Неверные параметры квантили выявляются при [проверке плана](/foldy/ru/docs/execution.md) даже для пустой таблицы.

## Измерьте разброс и связь

Среднее время ответа у двух систем может совпасть, а ожидание в одной из них каждый раз разное. **Стандартное отклонение** показывает, насколько сильно значения разбросаны вокруг среднего. Для времени в миллисекундах оно тоже будет в миллисекундах. **Дисперсия** измеряет разброс в квадрате этих единиц. На неё особенно сильно влияют большие отклонения.

**Дисперсия и стандартное отклонение**. Два датчика в среднем отвечают за 10 мс. Насколько стабильны замеры?

- 9, 10, 11 мс → 1 мс. Выборочное стандартное отклонение невелико. Все замеры близки к среднему.
- 1, 10, 19 мс → 9 мс. Выборочное стандартное отклонение в девять раз больше. За тем же средним скрываются сильные колебания.

Как меняется число прослушиваний? Больше ли продают в смены, когда больше слушают? Оба вопроса можно задать в одной сводке, даже если некоторые наблюдения неполные.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shifts = Frame.fromRows([
  { room: "A", plays: 1, sales: 6 },
  { room: "A", plays: null, sales: 100 },
  { room: "A", plays: 2, sales: 4 },
  { room: "A", plays: 3, sales: null },
])
const report = shifts.pipe(
  Frame.groupBy($ => ({ room: $.room })),
  Frame.summarize($ => ({
    variance: Frame.variance($.plays),
    sd: Frame.stdDev($.plays),
    covariance: Frame.covariance($.plays, $.sales),
    r: Frame.correlation($.plays, $.sales),
  })),
  Frame.collect,
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Известны три числа прослушиваний — 1, 2 и 3. Выборочная дисперсия и стандартное отклонение равны **1**. Полных пар только две — (1, 6) и (2, 4). Здесь ковариация и корреляция Пирсона равны **−1**. Двух пар хватает для иллюстрации арифметики, но для выводов о магазине их мало.

Для дисперсии, стандартного отклонения и ковариации делитель равен `n - ddof`. Укажите `{ ddof: 0 }` для генеральной совокупности или оставьте выборочную поправку 1. При `n ≤ ddof` результат равен `null`. При постоянном столбце или числе полных пар меньше двух корреляция равна null. Если в расчёт попадает неконечное число, возникает `DataViolation`.

В этих агрегатах можно напрямую использовать столбец типа `sales?: number`. Отсутствующие поля, `undefined` и `null` пропускаются. Для ковариации и корреляции при пропуске с любой стороны исключается вся пара. Нулевые продажи остаются наблюдением.

Локальные агрегаты хранят накопленные суммы и произведения без самих строк. Для p-значений, ранговых методов и матриц на общей выборке используйте [Stats.correlation](/foldy/ru/docs/correlation.md).

## Оцените срок доставки

**Квантиль** отвечает на вопрос «во сколько времени укладывается заданная доля запросов?». Для этого нужны длительности отдельных запросов. Медиана отмечает середину отсортированного списка, а 95-й процентиль, или p95, помогает оценить долгие ожидания. Некоторые запросы идут ещё дольше.

**Медиана и квантили**. Пять сборок заняли 1, 2, 3, 4 и 20 минут. На какое время ориентироваться?

- Медиана → 3 минуты. Столько заняла средняя по порядку сборка. Длительность самой медленной почти не влияет на ответ.
- 75-й процентиль → 4 минуты. При линейной интерполяции попадаем на четвёртую сборку. Из этих пяти за четыре минуты успели четыре.
- Максимум → 20 минут. Уложились все наблюдавшиеся сборки. Следующая всё ещё может идти дольше.

Четыре поставки заняли 2, 4, 10 и 20 дней. У пятой нет даты поступления. Какой срок покрыл хотя бы 90% известных поставок?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const days = Frame.fromValues([2, 4, null, 10, 20])
const p90 = Frame.quantile(days, 0.9, { method: "nearestRank", empty: "null" })
console.log(await Effect.runPromise(p90.pipe(Effect.provide(Frame.local))))
```

[Запустите оба метода](/foldy/ru/docs/examples/frame/quantile.md). `nearestRank` берёт наблюдаемое значение с номером `max(1, ceil(p × n))`, считая с единицы. Четвёртое значение равно **20**. `linear` использует позицию `(n − 1) × p` с нуля, здесь 2,7. Интерполяция от 10 до 20 даёт **17**. В этот расчётный срок уложились только три поставки.

Для столбца возьмите `Frame.series(shipments, $ => $.days)`. Для расчёта по каждому поставщику добавьте `Frame.quantile($.days, 0.9, { method: "linear" })` в сводку. Вероятность должна быть конечной, от 0 до 1 включительно.

В обычном режиме Float64 ближайший ранг определяется по шкале функции распределения. Например, 0,28 выбирает седьмое из 25 наблюдений, хотя прямое умножение даёт 7,000000000000001. В [точном режиме](/foldy/ru/docs/arithmetic.md) используется точное двоичное значение вероятности.

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.variance`](/foldy/ru/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/ru/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/ru/docs/reference/frame/Frame.correlation.md) · [`Frame.fromValues`](/foldy/ru/docs/reference/frame/Frame.fromValues.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md)
