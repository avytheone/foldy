# StatsError

`@foldy/stats` · class

Обработайте тег `StatsError` и проверьте `reason`. Необязательный номер `row` начинается с единицы. Перед чтением имени роли или признака проверьте `typeof error.column === "string"`. Когда поле не задано, Bun 1.4.4 может вернуть числовую позицию из Error вопреки объявлению `column?: string`.

```ts
import { StatsError } from "@foldy/stats"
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

Отдельно обработайте ошибки источника и исполнителя. Неверная вероятность даёт `InvalidArgument`, неконечное наблюдение — `InvalidObservation`, слишком мало полных строк — `InsufficientData`. При исключении в селекторе исходная ошибка может сохраниться в `cause`.

## TypeScript

```ts
new (args: { readonly message: string; readonly reason: StatsErrorReason; readonly row?: number; readonly column?: string; readonly cause?: unknown; }): StatsError
```

```ts
message: string
cause?: unknown
_tag: "StatsError"
reason: StatsErrorReason
row?: number
column?: string
```

- [`StatsError._tag`](/foldy/ru/docs/reference/stats/StatsError/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`StatsError.message`](/foldy/ru/docs/reference/stats/StatsError/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`StatsError.reason`](/foldy/ru/docs/reference/stats/StatsError/#member-reason) — Код ошибки анализа. При `InsufficientData` проверьте число полных наблюдений, при `SingularDesign` — зависимость признаков.
- [`StatsError.row`](/foldy/ru/docs/reference/stats/StatsError/#member-row) — Если поле заполнил считыватель выборки, это позиция во входной проекции до исключения пропусков, начиная с единицы. Более ранние фильтры могут менять позицию.
- [`StatsError.column`](/foldy/ru/docs/reference/stats/StatsError/#member-column) — Имя столбца в проекции. Если поле не задано, Bun может вернуть на объекте ошибки числовую позицию в исходном коде. Проверяйте `typeof error.column === "string"`.
- [`StatsError.cause`](/foldy/ru/docs/reference/stats/StatsError/#member-cause) — Необязательное исходное исключение, например при сбое в пользовательской функции выбора.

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

[`StatsErrorReason`](/foldy/ru/docs/reference/stats/StatsErrorReason.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L6)
