# StatsErrorReason

`@foldy/stats` · type

Конечный набор причин статистических ошибок. Используйте для исчерпывающего разбора `error.reason` независимо от текста сообщения.

```ts
import type { StatsErrorReason } from "@foldy/stats"
```

## TypeScript

```ts
type StatsErrorReason = "InvalidArgument" | "InvalidObservation" | "InsufficientData" | "ConstantSample" | "SingularDesign" | "NoConvergence" | "NumericRange" | "SelectorFailed";
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type StatsError, type StatsErrorReason } from "@foldy/stats"

const data = Frame.fromRows<{ x: number }>([])
const read = data.pipe(
  Stats.describe({ value: $ => $.x }),
  Effect.catchTag("StatsError", (e: StatsError) => {
    const reason: StatsErrorReason = e.reason
    return Effect.succeed(reason)
  }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
"InsufficientData"
```

## Поведение

Сначала проверьте аргументы и выбор полей. При `ConstantSample` нужен разброс. Причина `SingularDesign` указывает на зависимые признаки или ограничения. При `NoConvergence` возможны разделимость классов или исчерпание числа итераций. При `NumericRange` проверьте единицы, масштабы и конечность результата.

## Диагностика

- [`StatsError.InvalidArgument`](/foldy/ru/docs/troubleshooting/#StatsError.InvalidArgument) — Проверьте параметры, включая границы вероятностей, обработку пропусков, лимиты итераций и имена методов.
- [`StatsError.InvalidObservation`](/foldy/ru/docs/troubleshooting/#StatsError.InvalidObservation) — Проверьте выбранное поле, допустимость значения, повторы идентификаторов и пропуски в ряду ключей времени.
- [`StatsError.InsufficientData`](/foldy/ru/docs/troubleshooting/#StatsError.InsufficientData) — Посчитайте полные строки в каждой группе или доступные периоды при первом прогнозе.
- [`StatsError.ConstantSample`](/foldy/ru/docs/troubleshooting/#StatsError.ConstantSample) — Проверьте разброс после фильтрации, включая разброс внутри групп или разности в парах.
- [`StatsError.SingularDesign`](/foldy/ru/docs/troubleshooting/#StatsError.SingularDesign) — Ищите избыточные признаки, одинаковые столбцы, второй свободный член или зависимые ограничения.
- [`StatsError.NoConvergence`](/foldy/ru/docs/troubleshooting/#StatsError.NoConvergence) — Проверьте разделимость, масштаб и выбор модели до увеличения числа итераций.
- [`StatsError.NumericRange`](/foldy/ru/docs/troubleshooting/#StatsError.NumericRange) — Проверьте крайние значения, единицы и представимость шага будущих ключей времени.
- [`StatsError.SelectorFailed`](/foldy/ru/docs/troubleshooting/#StatsError.SelectorFailed) — Посмотрите исходную причину и функцию выбора указанного поля.

## См. также

- [Найти причину ошибки запроса](/foldy/ru/docs/troubleshooting.md)

[`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L3)
