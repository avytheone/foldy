# Какая неделя изменила прогноз?

На премьеру пришли шестьдесят посетителей, а продали лишь четыре пластинки. Построим модель по всем тринадцати сменам, чтобы понять, насколько этот вечер повлиял на прогноз продаж.

## Найдите влиятельное наблюдение

```ts
import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visitors = [18, 32, 28, 40, 22, 42, 29, 25, 45, 21, 34, 27, 60]
const sales = [2, 10, 9, 9, 6, 13, 8, 7, 13, 7, 8, 9, 4]
const shifts = Frame.fromRows(visitors.map((visitors, i) => ({
  week: i + 1, visitors, sales: sales[i]!,
})))
const report = Effect.gen(function*() {
  const { diagnostics } = yield* Stats.olsInfluence(shifts, {
    key: $ => $.week, response: $ => $.sales,
    predictors: $ => ({ traffic: $.visitors }),
  })
  return yield* diagnostics.pipe(
    Rows.orderBy($ => [$.cooksDistance.desc()]),
    Frame.limit(1),
    Frame.collect,
  )
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

На первом месте **неделя 13**. Прогноз равен 10,15 продажи, остаток составляет 4 − 10,15 = **−6,15**. Рычаг наблюдения — **0,54**, расстояние Кука — **4,99**.

- `leverage` показывает, насколько необычны значения признаков в этой выборке. Это диагональный элемент матрицы проекции.
- `studentized` делит остаток на оценку его стандартного отклонения по полной модели.
- `pressResidual` — разность между фактом и прогнозом модели, обученной без этой строки. Для премьеры она равна **−13,34**. Модели без премьеры пришлось бы далеко выйти за привычный диапазон посещаемости.
- `cooksDistance` показывает, насколько меняются предсказанные значения при исключении одного наблюдения. Изучите строки с большими значениями. Удалять их только по формальному порогу рискованно.

`Stats.olsInfluence` читает обучающий источник один раз и возвращает модель и **локальный** фрейм диагностики. Задайте уникальный `key`, чтобы связать результат с исходными записями. Во фрейм попадают только полные наблюдения. Если модель обучалась с исполнителем Polars, для чтения диагностики подключите `Frame.local`. [Определения мер влияния в МНК](https://www.statsmodels.org/stable/generated/statsmodels.stats.outliers_influence.OLSInfluence.html).

## Проверьте связь соседних недель

Мы знаем, что на премьере закончились пластинки. Для прогноза обычных смен заново оценим модель на двенадцати сопоставимых неделях. В [weekly-errors.ts](../../examples/weekly-errors.ts) остатки сразу передаются в `Stats.autocorrelation`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visitors = [18, 32, 28, 40, 22, 42, 29, 25, 45, 21, 34, 27]
const sales = [2, 10, 9, 9, 6, 13, 8, 7, 13, 7, 8, 9]
const shifts = Frame.fromRows(visitors.map((visitors, i) => ({
  week: i + 1, visitors, sales: sales[i]!,
})))
const report = Effect.gen(function*() {
  const { diagnostics } = yield* Stats.olsInfluence(shifts, {
    key: $ => $.week, response: $ => $.sales,
    predictors: $ => ({ traffic: $.visitors }),
  })
  return yield* Stats.autocorrelation(diagnostics, {
    time: $ => $.key, value: $ => $.residual, lags: 3,
  })
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`time` — числовой ключ. Строки сортируются по времени, затем проверяется равномерность шага. По умолчанию `step` равен единице. Разрыв, дубликат или пропуск измерения приводят к ошибке. Если незаметно пропустить неделю, изменится смысл первого лага.

- `acf` сопоставляет значения, разнесённые на заданный лаг. В знаменателе используется общая сумма квадратов отклонений. Для остатков обычных смен автокорреляция на первом лаге около **−0,38**.
- `pacf` измеряет линейную связь, оставшуюся после учёта промежуточных лагов. Foldy использует уравнения Юла — Уокера с нескорректированными автоковариациями.
- `ljungBox` накапливает взвешенные квадраты автокорреляций до указанного лага включительно. Для приближённого p-значения используется распределение хи-квадрат с `lag - modelDf` степенями свободы. Если их не больше нуля, возвращается `null`. В `modelDf` указывайте число степеней свободы, затраченных на оценку модели временного ряда. [Тест Льюнга — Бокса в statsmodels](https://www.statsmodels.org/stable/generated/statsmodels.stats.diagnostic.acorr_ljungbox.html).

Двенадцати точек достаточно, чтобы наметить дальнейшую проверку на более длинном ряду. Большое p-значение не доказывает независимость.

## Проверьте предположение о распределении

`Stats.jarqueBera` ищет отклонения асимметрии и эксцесса от значений для нормального распределения. Используются нескорректированные центральные моменты и приближение распределением хи-квадрат для больших выборок. В `Stats.describe` оценки формы скорректированы, поэтому числа отличаются.

`Stats.kolmogorovSmirnov` сравнивает эмпирическую функцию распределения с **непрерывным законом, заданным независимо от выборки**. Для примера сгенерируем данные из известного распределения и сравним с тем же фиксированным законом.

```ts
import { Effect, Random } from "effect"
import { Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"

const report = Effect.gen(function*() {
  const law = yield* Distribution.normal()
  const draws = yield* law.sample(500).pipe(Random.withSeed("calibration"))
  const frame = Frame.fromRows(draws.map(value => ({ value })))
  return yield* Stats.kolmogorovSmirnov(frame, { value: $ => $.value, distribution: law })
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`location` — наблюдаемое значение в точке максимального расхождения. Положительный `sign` означает, что эмпирическая функция распределения там выше теоретической. Расчёт p-значения двусторонний и асимптотический. Совпадающие наблюдения ставят под сомнение непрерывность. Если оценить параметры по этим же данным, распределение статистики при нулевой гипотезе тоже изменится. Не используйте это p-значение для нормальной кривой, подогнанной по той же выборке, или для дискретного числа пластинок. [Условия одновыборочного теста Колмогорова — Смирнова](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ks_1samp.html).
