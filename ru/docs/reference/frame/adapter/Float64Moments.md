# Float64Moments

`@foldy/frame/adapter` · class

Изменяемый накопитель первых и вторых моментов конечных чисел binary64. Каждый экземпляр изначально пуст. Исключайте пропуски до вызова `add`.

```ts
import { Float64Moments } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Float64Moments } from "@foldy/frame/adapter"

const state = new Float64Moments()
state.add(1, 2)
state.add(3, 6)
const gaps = new Float64Moments()
gaps.addDifference(3, 1)
const population = state.finish({
  operator: "variance", value: { _tag: "Literal", value: 1 }, ddof: 0,
})
console.log(JSON.stringify({
  count: state.count, mean: state.mean(), sampleVariance: state.variance(),
  difference: state.difference(gaps), population, sd: state.stdDev(0),
  covariance: state.covariance(), r: state.correlation(),
}))
```

Результат

```json
{"count":2,"mean":2,"sampleVariance":2,"difference":0,"population":1,"sd":1,"covariance":4,"r":1}
```

## Поведение

Для каждой полной пары вызывайте `add(x, y)`. Для наблюдения разности есть `addDifference(x, y)`. Метод `difference(other, offset)` вычитает другое среднее или число и смещение, по умолчанию нулевое. Для дисперсии, стандартного отклонения и ковариации по умолчанию `ddof = 1`. При нехватке данных или нулевом разбросе для корреляции ответ равен `null`.

## TypeScript

```ts
new (): Float64Moments
```

```ts
addDifference: (x: number, y: number) => void
add: (x: number, y?: number) => void
count: number
mean: () => number | null
difference: (other: Float64Moments | number, offset?: number) => number | null
variance: (ddof?: number) => number | null
stdDev: (ddof?: number) => number | null
covariance: (ddof?: number) => number | null
correlation: () => number | null
finish: (spec: MomentSpec) => number | null
```

- [`Float64Moments.add`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-add) — Добавляет одно конечное `x`. Для парных статистик при каждом вызове передавайте конечное `y`. Пропускайте неполные пары до обновления состояния.
- [`Float64Moments.addDifference`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-addDifference) — Добавляет одно значение x − y до округления. Получается одномерная выборка разностей, для которой можно оценить разброс.
- [`Float64Moments.count`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-count) — Число добавленных наблюдений с момента создания. Начальное значение — ноль.
- [`Float64Moments.mean`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-mean) — Возвращает среднее по x или `null` для пустого накопителя.
- [`Float64Moments.difference`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-difference) — Вычитает опорное значение или среднее другой выборки, затем смещение (по умолчанию ноль). Если одна из выборок пуста, вернётся `null`.
- [`Float64Moments.variance`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-variance) — Делит сумму квадратов отклонений x от среднего на `count - ddof`. По умолчанию `ddof` равен 1. Если наблюдений не больше `ddof`, результат равен `null`. До вызова проверьте, что поправка целая и неотрицательная.
- [`Float64Moments.stdDev`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-stdDev) — Вычисляет стандартное отклонение x в исходных единицах. По умолчанию `ddof` равен 1. Если наблюдений не больше `ddof`, результат равен `null`. До вызова проверьте, что поправка целая и неотрицательная.
- [`Float64Moments.covariance`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-covariance) — Вычисляет ковариацию по парам. По умолчанию `ddof` равен 1. Если наблюдений не больше `ddof`, результат равен `null`. До вызова проверьте, что поправка целая и неотрицательная.
- [`Float64Moments.correlation`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-correlation) — Корреляция Пирсона для парной выборки. Возвращает `null` для пустой выборки или при нулевом разбросе хотя бы по одной оси.
- [`Float64Moments.finish`](/foldy/ru/docs/reference/frame/adapter/Float64Moments/#member-finish) — Выбирает итоговую статистику по `MomentSpec`. Для уже накопленных измерений использует только операцию и поправку. Вычислите выражения и вызовите `validateMoment` до расчёта.

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Float64Moments.pairwise`](/foldy/ru/docs/reference/frame/adapter/Float64Moments.pairwise.md) · [`validateMoment`](/foldy/ru/docs/reference/frame/adapter/validateMoment.md) · [`Frame.variance`](/foldy/ru/docs/reference/frame/Frame.variance.md) · [`MomentSpec`](/foldy/ru/docs/reference/frame/adapter/MomentSpec.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/moments.ts#L17)
