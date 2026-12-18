# Проверить два коэффициента вместе

Число прослушиваний растёт вместе с посещаемостью. Совместный тест обнаруживает связь, хотя каждый отдельный интервал с поправкой HC3 включает ноль.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/traffic.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [pilot.ts](/foldy/ru/docs/examples/stats/pilot.md)

[stats/examples/traffic.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/traffic.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"

// This is a retrospective model. Both predictors are measured during a shift.
class Traffic extends Stats.Ols("side-b/Traffic", {
  version: 1,
  requires: { visitors: Schema.Number, plays: Schema.Number },
  trainOnly: { booth: Schema.Number },
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors, plays: $.plays }),
  covariance: "HC3",
}) {}

export const traffic = Effect.gen(function*() {
  const fit = yield* Traffic.fit(regular)
  const joint = yield* Stats.wald(fit, [{ weights: { visitors: 1 } }, { weights: { plays: 1 } }])
  const busierShift = yield* Stats.contrast(fit, { weights: { visitors: 10, plays: 3 } })
  return {
    visitors: fit.coefficients.visitors, plays: fit.coefficients.plays,
    joint, busierShift,
  }
})

if (import.meta.main) console.log(await Effect.runPromise(traffic.pipe(Effect.provide(Frame.local))))
```

Коэффициент показывает, как сдвинется прогноз, если увеличить один признак на единицу. Контраст объединяет коэффициенты для конкретного сценария. Совместный тест проверяет сразу несколько условий. Сначала определитесь с вопросом и единицами измерения.

[Прогноз продаж](/foldy/ru/docs/regression.md)

## API в коде

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Stats.wald`](/foldy/ru/docs/reference/stats/Stats.wald.md) · [`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
