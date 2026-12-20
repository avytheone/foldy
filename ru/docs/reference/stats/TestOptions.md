# TestOptions

`@foldy/stats` · type

Общая настройка направления проверки. Его смысл зависит от статистики и порядка переданных ролей.

```ts
import type { TestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface TestOptions {
    readonly alternative?: Alternative;
}
```

- [`TestOptions.alternative`](/foldy/ru/docs/reference/stats/TestOptions/#member-alternative) — Варианты `less` и `greater` задают одностороннюю проверку. Выберите направление до просмотра результатов. По умолчанию `"two-sided"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = data.pipe(
  Stats.fisherExact({ group: $ => $.a, success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

Результат

```json
[[[2,1],[1,2]],4]
```

## Поведение

До просмотра результата выберите `alternative` — `"two-sided"` по умолчанию, `"less"` или `"greater"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md) · [`ConfidenceOptions`](/foldy/ru/docs/reference/stats/ConfidenceOptions.md) · [`Stats.fisherExact`](/foldy/ru/docs/reference/stats/Stats.fisherExact.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L6)
