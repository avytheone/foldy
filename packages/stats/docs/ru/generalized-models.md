# Количество и вероятность

Когда результат — количество событий, **пуассоновская регрессия** оценивает, сколько их ожидать при заданных условиях. Записывайте вместе условия и число событий, включая нули. Для ответа «да» или «нет» в одной попытке нужна модель вероятности.

<!-- idea:poisson -->

Сколько пластинок продаст магазин? Какова вероятность покупки у одного посетителя? На оба вопроса можно ответить с помощью обобщённой линейной модели и привычного API фреймов.

## Сколько экземпляров заказать

Для неотрицательных целых значений используйте `family: "poisson"`. Модель описывает натуральный логарифм условного среднего. В нашем примере все смены длятся одинаково. Предполагаем, что в эти двенадцать смен запас не ограничивал продажи.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visitors: 18, sales: 2 }, { visitors: 32, sales: 10 }, { visitors: 28, sales: 9 },
  { visitors: 40, sales: 9 }, { visitors: 22, sales: 6 }, { visitors: 42, sales: 13 },
  { visitors: 29, sales: 8 }, { visitors: 25, sales: 7 }, { visitors: 45, sales: 13 },
  { visitors: 21, sales: 7 }, { visitors: 34, sales: 8 }, { visitors: 27, sales: 9 },
])

class Orders extends Stats.Glm("side-b/ShiftOrders", {
  version: 1, family: "poisson",
  requires: { visitors: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ traffic: $.visitors }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Orders.fit(shifts)
  const mean = yield* Stats.estimate(fit, { predictors: { traffic: 30 } })
  const orders = yield* Distribution.poisson({ rate: mean.estimate })
  return { mean, risk: orders.survival(8), stock: yield* orders.quantile(0.9) }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

При 30 посетителях оценка среднего — около **8,01** продажи. 95%-й интервал для этого среднего — **от 6,53 до 9,82**. Если оценка интенсивности верна, для покрытия спроса в 90% смен магазину нужны **12 копий**. В расчёт подставлена одна оценка интенсивности. Её собственная неопределённость здесь не учитывается.

[Сравните три плана](../../examples/count-forecast.ts).

| Предположение | Ожидаемые заказы | Риск при восьми копиях | Запас для 90% |
| --- | ---: | ---: | ---: |
| Первая прикидка | 6,00 | 15,3% | 9 |
| Общая интенсивность для обычных смен | 8,42 | 46,5% | 12 |
| Интенсивность при 30 посетителях | 8,01 | 40,8% | 12 |

Распределение Пуассона предполагает равенство условной дисперсии и условного среднего. Посмотрите на `pearsonChiSquare / dfResidual` и остатки. При большом разбросе или избытке нулевых смен прогноз может ввести в заблуждение.

## Сравните смены разной длины

**Экспозиция** показывает, сколько было возможностей для события. Рядом с числом событий запишите длительность наблюдения или размер группы. Это должно быть положительное число. Так можно сравнить частоту за разные периоды и спрогнозировать количество на новый срок.

<!-- idea:exposure -->

Через месяц в Side B за кабиной иногда стал дежурить консультант. С ним за **6 часов продали 18 пластинок**, без него за **10 часов продали 20**. Чтобы выбрать режим работы на следующую неделю, сравните продажи за одинаковое время.

<!-- interactive -->

В `exposure` укажите время, за которое наблюдали продажи. Пуассоновская модель прибавляет к линейному предиктору `log(hours)` с фиксированным коэффициентом 1. При постоянном темпе продаж за вдвое большую смену ожидается вдвое больше продаж. Передавайте положительную длительность в исходных единицах. Foldy сам возьмёт логарифм.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { host: false, hours: 2, sales: 4 }, { host: false, hours: 3, sales: 5 },
  { host: false, hours: 2, sales: 6 }, { host: false, hours: 3, sales: 5 },
  { host: true, hours: 1, sales: 2 }, { host: true, hours: 2, sales: 6 },
  { host: true, hours: 1, sales: 4 }, { host: true, hours: 2, sales: 6 },
])

class HourlySales extends Stats.Glm("side-b/HourlySales", {
  version: 1, family: "poisson", as: "expected",
  requires: { host: Schema.Boolean, hours: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ staffed: Frame.ifElse($.host, 1, 0) }),
  exposure: $ => $.hours,
}) {}

const report = Effect.gen(function*() {
  const fit = yield* HourlySales.fit(shifts)
  const hour = yield* Stats.estimate(fit, { predictors: { staffed: 1 } })
  const shift = yield* Stats.estimate(fit, { predictors: { staffed: 1 }, exposure: 3 })
  return [hour.estimate, shift.estimate, Math.exp(fit.coefficients.staffed.estimate)]
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

С консультантом ожидается **3 продажи в час** и **9 за три часа**. Без него — **2 продажи в час**. Отношение интенсивностей равно **1,5**, но приближённый 95%-й интервал от **0,79 до 2,84** включает единицу. Данные допускают одинаковый темп продаж. Выбор смен с консультантом зависит и от расписания, поэтому из сравнения нельзя заключить, что разницу вызвал именно он.

[Рассчитайте оба расписания](../../examples/booth-hours.ts). `fit.predict(schedule)` повторно использует выражение длительности, заданное при обучении. При [новой привязке признаков](https://www.statsmodels.org/stable/generated/statsmodels.genmod.generalized_linear_model.GLM.predict.html) экспозиция по умолчанию равна единице. Чтобы получить ожидаемое количество за каждую новую смену, вместе с `predictors` укажите `exposure: $ => $.hours`. Сохраняйте те же единицы времени, что и при обучении.

## Вероятность для одного посетителя

**Логистическая регрессия** оценивает вероятность события в одной попытке. В каждой строке нужны условия и исход «да» или «нет». Ответ — вероятность от нуля до единицы. При какой вероятности действовать, решаете вы.

<!-- idea:logistic -->

Используйте `family: "binomial"`, если для каждого испытания известен логический результат или число 0/1. Логит-связь позволяет моделировать логарифм шансов. Логический признак явно закодируйте через `Frame.ifElse`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visits = Frame.fromRows(Array.from({ length: 13 }, (_, i) => ({
  invited: i < 8,
  bought: i < 6 || i === 8,
})))
class Purchase extends Stats.Glm("side-b/Purchase", {
  version: 1, family: "binomial", as: "probability",
  requires: { invited: Schema.Boolean }, trainOnly: { bought: Schema.Boolean },
  response: $ => $.bought,
  predictors: $ => ({ invitation: Frame.ifElse($.invited, 1, 0) }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Purchase.fit(visits)
  const invited = yield* Stats.estimate(fit, { predictors: { invitation: 1 } })
  const others = yield* Stats.estimate(fit, { predictors: { invitation: 0 } })
  const oddsRatio = Math.exp(fit.coefficients.invitation.estimate)
  return { invited: invited.estimate, others: others.estimate, oddsRatio }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Когда в модели есть только свободный член и индикатор приглашения, прогнозы воспроизводят доли из выборки — **0,75** и **0,20**. Экспонента коэффициента при приглашении даёт отношение шансов **12**. В столь небольшом эксперименте вместе с оценками покажите [точный тест](proportions.md).

## Прочитайте результат

- `fit.coefficients`, `Stats.contrast` и `Stats.wald` работают **в шкале функции связи**. Экспонента коэффициента пуассоновской регрессии показывает, во сколько раз изменится ожидаемое количество при увеличении признака на единицу и неизменных остальных признаках.
- `Stats.estimate` переводит прогноз и границы интервала **в шкалу отклика**. `fit.predict` добавляет к строкам условные средние или вероятности. Прогнозные интервалы для отдельных наблюдений доступны только в классическом МНК.
- Интервалы и p-значения для коэффициентов опираются на асимптотическую нормальность. Правдоподобие, AIC и BIC помогают сравнивать модели с сопоставимыми функциями правдоподобия, построенные на одних наблюдениях для одного отклика. Сначала сверьте `n` и состав строк.

## Если модель не сходится

Для оценки используется [итеративно перевзвешенный метод наименьших квадратов](https://www.statsmodels.org/stable/generated/statsmodels.genmod.generalized_linear_model.GLM.fit.html) с QR-разложением и делением шага пополам. Если покупают все приглашённые и никто из остальных, коэффициент логистической регрессии может расти неограниченно. Прежде чем менять `maxIterations` или `tolerance`, проверьте разделимость выборки и дублирующие признаки. В `StatsError` различаются `NoConvergence`, `SingularDesign` и постоянный отклик без конечной оценки свободного члена.

При стандартной настройке со свободным членом нулевые значения во всех строках для модели Пуассона или единственный исход для биномиальной модели дают `ConstantSample`. С `intercept: false` у того же отклика может существовать конечное решение, которое зависит от значений признаков. Убирайте свободный член только при содержательном обосновании такого ограничения.

[Зачем здесь магазин пластинок? Введение в практикум Side B](../../../frame/docs/ru/side-b.md)
