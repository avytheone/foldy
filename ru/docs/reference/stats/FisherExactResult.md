# FisherExactResult

`@foldy/stats` · type

В `observed` по строкам идут группы, по столбцам — исходы, везде сначала true, затем false. Для [[a, b], [c, d]] выборочное отношение шансов и статистика равны ad / bc. Возможна бесконечность, которая при сериализации в JSON станет `null`.

```ts
import type { FisherExactResult } from "@foldy/stats"
```

## TypeScript

```ts
interface FisherExactResult extends TestResult {
    readonly alternative: Alternative;
    readonly oddsRatio: number;
    readonly observed: Table2x2;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`FisherExactResult.n`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-n) — Число строк, вошедших в расчёт.
- [`FisherExactResult.dropped`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`FisherExactResult.pValue`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`FisherExactResult.alternative`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`FisherExactResult.observed`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-observed) — В `[[a, b], [c, d]]` первая строка соответствует группе `true`, вторая — `false`. Первая ячейка каждой строки содержит число успехов.
- [`FisherExactResult.oddsRatio`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-oddsRatio) — Выборочное отношение шансов `ad / bc`. Если b или c равны нулю, возможно `Infinity`. Перед записью в JSON проверьте `Number.isFinite`, иначе бесконечность превратится в `null`.
- [`FisherExactResult.statistic`](/foldy/ru/docs/reference/stats/FisherExactResult/#member-statistic) — Совпадает с `oddsRatio`. Точное p-значение рассчитывается по таблицам с теми же итогами строк и столбцов.

### Типы из сигнатуры

```ts
type Table2x2 = readonly [
    readonly [
        number,
        number
    ],
    readonly [
        number,
        number
    ]
];
```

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

## См. также

- [Приглашения и покупки](/foldy/ru/docs/proportions.md)

[`Stats.fisherExact`](/foldy/ru/docs/reference/stats/Stats.fisherExact.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L61)
