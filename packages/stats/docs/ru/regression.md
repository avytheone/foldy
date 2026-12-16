# Прогноз продаж

В следующую пятницу в магазине ждут 30 посетителей. Сколько пластинок они купят? Для оценки среднего за много таких пятниц и для одной конкретной смены нужны разные интервалы.

## Выберите прогноз

Каждая точка — обычная смена. Линия оценивает средние продажи при заданном числе посетителей. Сравните две закрашенные полосы.

<!-- interactive -->

Для 30 посетителей обе оценки равны **8,34**. 95%-й интервал для среднего — примерно **от 7,35 до 9,33**. У новой смены есть собственный случайный разброс, поэтому 95%-й прогнозный интервал шире, примерно **от 4,78 до 11,90**. Оба расчёта считают, что посетителей будет ровно 30. Ошибка в прогнозе посещаемости добавит неопределённости.

## Постройте одну модель для двух вопросов

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visitors: 18, sales: 2 }, { visitors: 32, sales: 10 }, { visitors: 28, sales: 9 },
  { visitors: 40, sales: 9 }, { visitors: 22, sales: 6 }, { visitors: 42, sales: 13 },
  { visitors: 29, sales: 8 }, { visitors: 25, sales: 7 }, { visitors: 45, sales: 13 },
  { visitors: 21, sales: 7 }, { visitors: 34, sales: 8 }, { visitors: 27, sales: 9 },
])

class Sales extends Stats.Ols("side-b/Friday", {
  version: 1, as: "expectedSales",
  requires: { visitors: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ traffic: $.visitors }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Sales.fit(shifts)
  const predictors = { traffic: 30 }
  const mean = yield* Stats.estimate(fit, { predictors })
  const next = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
  return { slope: fit.coefficients.traffic, mean, next }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`Sales.fit` оценивает [объявленную модель](models.md) методом наименьших квадратов. Наклон равен примерно **0,30 пластинки на посетителя**. Дополнительные десять посетителей связаны с ростом продаж примерно на три пластинки. Модель построена по сменам с достаточным запасом и посещаемостью от 18 до 45 человек. За пределами этого диапазона продолжение прямой требует обоснования.

Свободный член — прогноз при нулевой посещаемости. За пределами данных он может оказаться неправдоподобным. Задавайте `intercept: false`, только если прямая должна проходить через начало координат. Линейная модель может предсказать отрицательное количество. [Регрессия Пуассона](generalized-models.md) даёт положительное среднее.

## Примените модель к расписанию

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visitors: 18, sales: 2 }, { visitors: 32, sales: 10 }, { visitors: 28, sales: 9 },
  { visitors: 40, sales: 9 }, { visitors: 22, sales: 6 }, { visitors: 42, sales: 13 },
  { visitors: 29, sales: 8 }, { visitors: 25, sales: 7 }, { visitors: 45, sales: 13 },
  { visitors: 21, sales: 7 }, { visitors: 34, sales: 8 }, { visitors: 27, sales: 9 },
])
const schedule = Frame.fromRows([{ slot: "early", visitors: 25 }, { slot: "late", visitors: 40 }])
class Sales extends Stats.Ols("side-b/Friday", {
  version: 1, as: "expectedSales",
  requires: { visitors: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ traffic: $.visitors }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Sales.fit(shifts)
  return yield* Frame.collect(fit.predict(schedule))
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

В `Stats.estimate` передайте числа в единицах признаков модели. Вызов `fit.predict(schedule)` добавит в ленивый фрейм столбец `expectedSales`. Для этого достаточно поля `visitors`. Если в расписании оно называется `expected`, задайте привязку явно через `Stats.predict(fit, schedule, { as: "expectedSales", predictors: $ => ({ traffic: $.expected }) })`. Укажите все признаки и выберите свободное имя результата. Обработайте пропуски и неконечные значения до расчёта.

[Полный пример](../../examples/forecast.ts) обучается на обычных сменах и даёт прогноз по новому расписанию. Модель можно использовать и после закрытия снимка. План, который всё ещё читает снимок, нужно выполнить в пределах его области действия.

## Проверьте несколько коэффициентов

В [traffic.ts](../../examples/traffic.ts) после закрытия известны и посещаемость, и число прослушиваний. Эти признаки меняются вместе. Каждый отдельный интервал включает ноль, а совместный тест даёт **F(2, 9) = 8,28** и **p = 0,0091**. По этим данным легче судить о паре признаков, чем о каждом в отдельности.

- `Stats.contrast(fit, { weights: { visitors: 10, plays: 3 } })` оценивает одновременную прибавку десяти посетителей и трёх прослушиваний. Оценка равна 2,66 продажи с широким интервалом. Неуказанные веса равны нулю.
- `Stats.wald(fit, [{ weights: { visitors: 1 } }, { weights: { plays: 1 } }])` проверяет гипотезу, что оба наклона равны нулю. Ограничения должны быть линейно независимы. В МНК используется F-распределение, в обобщённой линейной модели — хи-квадрат.
- Если в утренний прогноз включить показатель, известный лишь после закрытия, произойдёт утечка данных из будущего. Для заказа используйте модель только с посещаемостью.

## На каких предпосылках строятся интервалы

Классический вывод опирается на правильно заданную линейную зависимость среднего и независимые ошибки с общей дисперсией. Для точных интервалов на малой выборке нужна также нормальность ошибок. При `covariance: "HC3"` для оценки неопределённости коэффициентов используются [остатки с поправкой на рычаг наблюдения](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.HC3_se.html). Сами оценки сохраняются, для отдельных тестов используется t-распределение. Вывод с HC3 приближённый. Поправка не устраняет зависимость во времени и не восстанавливает спрос после исчерпания запаса.

При расчёте признаки масштабируются, затем применяется QR-разложение отражениями Хаусхолдера с выбором ведущего столбца. При неполном ранге матрицы метод вернёт ошибку. Прежде чем доверять узкому интервалу, проверьте [влиятельные строки и остатки](diagnostics.md).

Если все точки с машинной точностью лежат на оценённой прямой, остаточный разброс принимается равным нулю. Foldy считает погрешностью округления норму остатков не более `8 × Number.EPSILON × p` от нормы отклика. Здесь `p` — число оцениваемых коэффициентов. При наличии свободного члена отклик центрируется. Общий F-тест, p-значения коэффициентов, логарифм правдоподобия, AIC и BIC в этом случае равны `null`. Точное совпадение на обучающих строках ещё не говорит о точности прогноза для новой смены.
