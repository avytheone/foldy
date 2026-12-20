# Quality.ColumnRules

`@foldy/quality` · type

Независимые ограничения для измеренного столбца. Пропущенное правило не проверяется.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.ColumnRules`

## TypeScript

```ts
interface ColumnRules {
    readonly required?: boolean;
    readonly unique?: boolean;
    readonly maxMissingRate?: number;
}
```

- [`Quality.ColumnRules.required`](/foldy/ru/docs/reference/quality/Quality.ColumnRules/#member-required) — Требовать известное значение в каждой строке. По умолчанию `false`.
- [`Quality.ColumnRules.unique`](/foldy/ru/docs/reference/quality/Quality.ColumnRules/#member-unique) — Отклонять повторы среди известных значений. Пропуски не участвуют. По умолчанию `false`.
- [`Quality.ColumnRules.maxMissingRate`](/foldy/ru/docs/reference/quality/Quality.ColumnRules/#member-maxMissingRate) — Верхняя граница от 0 до 1 включительно. При нуле строк статус `no-data`. Опустите для отключения проверки.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows<{ code: string }>([])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("code"), Effect.provide(Frame.local)))
const code: Quality.ColumnRules = { maxMissingRate: 0.1 }
const rules: Quality.Rules<"code"> = { minRows: 1, columns: { code } }
const report: Quality.Report<"code"> = Quality.assess(profile, rules)
const checks: readonly Quality.Check<"code">[] = report.checks
console.log(JSON.stringify({ passed: report.passed, checks }))
```

Результат

```json
{"passed":false,"checks":[{"rule":"minRows","status":"fail","actual":0,"expected":1},{"rule":"maxMissingRate","column":"code","status":"no-data","actual":null,"expected":0.1}]}
```

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

[`Quality.Rules`](/foldy/ru/docs/reference/quality/Quality.Rules.md) · [`Quality.Check`](/foldy/ru/docs/reference/quality/Quality.Check.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L3)
