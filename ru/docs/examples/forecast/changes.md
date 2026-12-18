# Найти недельный ритм в ошибках прогноза

Проверьте 49 прогнозов на день вперёд. У ARIMA(1,1,1) корреляция ошибок с разницей в семь дней около 0,59. Сравните с сезонной моделью на тех же днях.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/forecast/examples/changes.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [relay.ts](/foldy/ru/docs/examples/forecast/relay.md)
- [components.ts](/foldy/ru/docs/examples/forecast/components.md)

[forecast/examples/changes.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/changes.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Stats } from "@foldy/stats"
import { Demand } from "./components.ts"
import { daily, history } from "./relay.ts"

// Model day-to-day changes using yesterday's change and yesterday's innovation.
export class Changes extends Forecast.Arima("side-b/Changes", {
  ...daily, version: 1, order: [1, 1, 1],
}) {}

export const check = Effect.gen(function*() {
  const training = history.pipe(Frame.limit(77))
  const model = yield* training.pipe(Forecast.fit(Changes))
  const diagnostics = Effect.fnUntraced(function*(candidate: typeof Changes | typeof Demand) {
    const { predictions } = yield* candidate.backtest(training, { initial: 28, horizon: 1 })
    const { lags } = yield* Stats.autocorrelation(predictions, {
      time: $ => $.time, value: $ => $.error, lags: 7,
    })
    return lags
  })
  return { parameters: model.parameters, changes: yield* diagnostics(Changes), seasonal: yield* diagnostics(Demand) }
})

if (import.meta.main) {
  const { parameters, changes, seasonal } = await Effect.runPromise(check.pipe(Effect.provide(Frame.local)))
  console.log(parameters)
  console.table(changes.map(({ lag, acf }, i) => ({ lag, arima: acf, holtWinters: seasonal[i]!.acf })))
}
```

В очереди скопились задачи. Сколько их будет через минуту? Авторегрессия строит прогноз по прошлым значениям той же величины. Если очередь обычно убывает постепенно, её длина сейчас подсказывает, чего ждать через минуту.

[Как авторегрессия использует прошлое](/foldy/ru/docs/arima.md)

## API в коде

[`Forecast.Arima`](/foldy/ru/docs/reference/forecast/Forecast.Arima.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
