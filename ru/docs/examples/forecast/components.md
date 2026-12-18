# Объяснить субботний пик

Модель Хольта — Уинтерса прибавляет к уровню и росту за шесть дней субботнюю поправку 3,58. Прогноз на субботу составляет 9,55 копии.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/forecast/examples/components.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [relay.ts](/foldy/ru/docs/examples/forecast/relay.md)

[forecast/examples/components.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/components.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { daily, history } from "./relay.ts"

export class Demand extends Forecast.HoltWinters("side-b/Demand", {
  ...daily, version: 1, period: 7,
}) {}

// Demand continues the trend without damping. Its first stored seasonal
// effect belongs to the next day after training, here a Monday.
export const components = Effect.gen(function*() {
  const model = yield* Demand.fit(history)
  const { level, slope, season } = model.parameters
  const days = yield* Frame.collect(yield* model.predict({ horizon: 7 }))
  return days.map(({ time, horizon, prediction }) => ({
    time, horizon, level, trend: slope * horizon,
    weekday: season[horizon - 1]!, prediction,
  }))
})

if (import.meta.main) console.table(await Effect.runPromise(components.pipe(Effect.provide(Frame.local))))
```

Тренд — устойчивый рост или спад. Сезонность — повторяющийся по расписанию рисунок. Метод Хольта учитывает уровень и тренд. Метод Хольта — Уинтерса добавляет поправку для каждого места в цикле. Чтобы их оценить, понадобятся несколько полных циклов.

[Откуда берётся субботний пик](/foldy/ru/docs/smoothing.md)

## API в коде

[`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
