# WilcoxonResult

`@foldy/stats` · type

В `positive` и `negative` записаны суммы рангов. Двусторонний тест возвращает в `statistic` их минимум, односторонний — сумму положительных рангов. Число ранжированных пар равно `n - zeros`.

```ts
import type { WilcoxonResult } from "@foldy/stats"
```

## TypeScript

```ts
interface WilcoxonResult extends RankResult {
    readonly zeros: number;
    readonly positive: number;
    readonly negative: number;
}
```

```ts
alternative: Alternative
method: "exact" | "asymptotic"
continuity: boolean
statistic: number
pValue: number
n: number
dropped: number
```

- [`WilcoxonResult.n`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-n) — Число строк, вошедших в расчёт.
- [`WilcoxonResult.dropped`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`WilcoxonResult.pValue`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-pValue) — При точной двусторонней проверке Foldy удваивает меньшую из двух хвостовых вероятностей и ограничивает результат единицей. В оба хвоста входит наблюдаемое значение U для Манна — Уитни или `positive` для Вилкоксона. При асимптотическом расчёте применяется нормальное приближение.
- [`WilcoxonResult.alternative`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`WilcoxonResult.method`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-method) — Как вычислено p-значение после выбора в режиме `auto`. Точный перебор проводится при данных рангах, приближение учитывает совпадения.
- [`WilcoxonResult.continuity`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-continuity) — Применялась ли поправка на половину единицы при нормальном приближении. При точном расчёте всегда `false`.
- [`WilcoxonResult.zeros`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-zeros) — Полные пары с нулевой разностью. В ранжировании участвуют `n − zeros` пар.
- [`WilcoxonResult.positive`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-positive) — Сумма рангов модулей разностей для пар с `x − y > 0`.
- [`WilcoxonResult.negative`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-negative) — Сумма рангов для пар с `x − y < 0`. Сама сумма неотрицательна.
- [`WilcoxonResult.statistic`](/foldy/ru/docs/reference/stats/WilcoxonResult/#member-statistic) — Для двусторонней проверки берётся меньшая сумма рангов. Для обоих односторонних вариантов выводится `positive`.

### Типы из сигнатуры

```ts
interface RankResult extends TestResult {
    readonly alternative: Alternative;
    readonly method: Exclude<RankMethod, "auto">;
    readonly continuity: boolean;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WilcoxonResult } from "@foldy/stats"

const data = Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])
const read = data.pipe(
  Stats.wilcoxon({ x: $ => $.x, y: $ => $.y }),
  Effect.provide(Frame.local),
)
const result: WilcoxonResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.zeros, result.statistic]))
```

Результат

```json
["exact",1,0]
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`RankMethod`](/foldy/ru/docs/reference/stats/RankMethod.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L25)
