# Stats.fitDistribution

`@foldy/stats` · function

Оценивает параметры методом максимального правдоподобия и возвращает готовое распределение. Литеральный тип `family` сохраняет имена параметров.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.fitDistribution(data, options)
data.pipe(Stats.fitDistribution(options))
```

Результат `Analysis<DistributionFit<F>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type DistributionFit, type FitDistributionOptions, type FitFamily,
} from "@foldy/stats"

const data = Frame.fromRows([{ ok: true }, { ok: false }])
const family = "bernoulli" satisfies FitFamily
const options: FitDistributionOptions<Frame.Row<typeof data>, typeof family> = { family, value: $ => $.ok }
const read = data.pipe(
  Stats.fitDistribution(options),
  Effect.provide(Frame.local),
)
const result: DistributionFit<typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify(result.parameters))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type DistributionFit, type FitDistributionOptions, type FitFamily,
} from "@foldy/stats"

const data = Frame.fromRows([{ ok: true }, { ok: false }])
const family = "bernoulli" satisfies FitFamily
const options: FitDistributionOptions<Frame.Row<typeof data>, typeof family> = { family, value: $ => $.ok }
const read = Stats.fitDistribution(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: DistributionFit<typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify(result.parameters))
```

### Результат обоих вариантов

```json
{"probability":0.5}
```

## Поведение

Для `normal` допустимы конечные числа. Для `logNormal`, `gamma` и `weibull` нужны положительные значения, для `exponential` допустим и ноль. Семейство `beta` требует значения строго между 0 и 1. Для `poisson` берите неотрицательные безопасные целые числа, для `bernoulli` — 0 и 1 или логические значения. Для Пуассона среднее также не должно превышать 100 000 000, иначе конструктор распределения даст `InvalidArgument`.

Выборка должна быть непустой. При нулевом разбросе нельзя подобрать нормальное или логнормальное распределение и оценить параметры формы. У одних нулевых времён ожидания нет конечной экспоненциальной интенсивности. В этих случаях возникает `ConstantSample`. Возможны также ошибки наблюдений, переполнение и отсутствие сходимости.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object, F extends FitFamily>(options: WithFields<FitDistributionOptions<A, F>>): <E, R>(input: Frame<A, E, R>) => Analysis<DistributionFit<F>, E, R>
```

Перегрузка 2

```ts
<F extends FitFamily, V extends Focus<number | null | (NoInfer<F> extends "bernoulli" ? boolean : never)>>(options: SampleOptions & { readonly family: F; readonly value: V; }): <E, R>(input: Frame<FieldRow<V>, E, R>) => Analysis<DistributionFit<F>, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R, F extends FitFamily>(input: Frame<A, E, R>, options: WithFields<FitDistributionOptions<NoInfer<A>, F>>): Analysis<DistributionFit<F>, E, R>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

- [Оставить время следующему посетителю](/foldy/ru/docs/examples/stats/listening-time.md)
- [Пересмотреть объём заказа](/foldy/ru/docs/examples/stats/count-forecast.md)

[`FitDistributionOptions`](/foldy/ru/docs/reference/stats/FitDistributionOptions.md) · [`FitFamily`](/foldy/ru/docs/reference/stats/FitFamily.md) · [`DistributionFit`](/foldy/ru/docs/reference/stats/DistributionFit.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L113)
