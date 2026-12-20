# orderedSeries

`@foldy/stats/adapter` · function

Сортирует ключи времени вместе с соответствующими измерениями, сохраняя исходные массивы. Одинаковые ключи или неравномерный шаг дают `InvalidObservation`. Для пустого входа получаются два пустых массива.

```ts
import { orderedSeries } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { orderedSeries } from "@foldy/stats/adapter"

const days = orderedSeries([3, 1, 2], [12, 9, 10], 1)
console.log(JSON.stringify(days))
```

Результат

```json
{"time":[1,2,3],"value":[9,10,12]}
```

## Поведение

Передавайте полные конечные массивы равной длины и положительный конечный шаг. Функция предполагает, что эти проверки уже выполнило чтение выборки.

## TypeScript

```ts
(time: readonly number[], value: readonly number[], step: number): { time: number[]; value: number[]; }
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`spaced`](/foldy/ru/docs/reference/stats/adapter/spaced.md) · [`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/time.ts#L11)
