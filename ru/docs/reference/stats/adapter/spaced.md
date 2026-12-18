# spaced

`@foldy/stats/adapter` · function

Проверяет один возрастающий шаг с допуском на округление, зависящим от начала ряда и соседних ключей. Допуск ограничен четвертью шага. Для одинаковых ключей всегда возвращает false.

```ts
import { spaced } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Подготовьте окружение](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в корне и выполните `bun main.ts`.

```ts
import { spaced } from "@foldy/stats/adapter"

const ok = spaced(0.2, 0.1 + 0.2, 0.1, 0)
console.log(JSON.stringify(ok))
```

Результат

```json
true
```

## TypeScript

```ts
(previous: number, current: number, step: number, origin: number): boolean
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`orderedSeries`](/foldy/ru/docs/reference/stats/adapter/orderedSeries.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/time.ts#L5)
