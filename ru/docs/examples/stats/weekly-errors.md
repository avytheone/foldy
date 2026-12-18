# Найти смену, которая сильнее всего влияет на модель

Расстояние Кука максимально в вечер премьеры. Посмотрите на 12 обычных недель отдельно и проверьте, связаны ли ошибки соседних недель.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/weekly-errors.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [pilot.ts](/foldy/ru/docs/examples/stats/pilot.md)

[stats/examples/weekly-errors.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/weekly-errors.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot, regular } from "./pilot.ts"

// The launch is a different selling condition. Use the full fit to measure
// its influence, then look for serial structure on ordinary weeks alone.
export const errors = Effect.gen(function*() {
  const { diagnostics } = yield* pilot.pipe(Stats.olsInfluence({
    key: $ => $.week, response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
  }))
  const mostInfluential = yield* diagnostics.pipe(
    Frame.orderBy($ => [$.cooksDistance.desc()]),
    Frame.limit(1),
    Frame.collect,
  )
  const { diagnostics: weekly } = yield* regular.pipe(Stats.olsInfluence({
    key: $ => $.week, response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
  }))
  const serial = yield* Stats.autocorrelation(weekly, { time: $ => $.key, value: $ => $.residual, lags: 3 })
  return { mostInfluential: mostInfluential[0], lags: serial.lags }
})

if (import.meta.main) console.log(await Effect.runPromise(errors.pipe(Effect.provide(Frame.local))))
```

Диагностика модели помогает понять, где прогноз подводит. Остаток — разница между фактом и оценкой модели для строки обучения. Влиятельная строка способна заметно изменить саму модель. Сначала проверьте, как получили эту запись.

[Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

## API в коде

[`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
