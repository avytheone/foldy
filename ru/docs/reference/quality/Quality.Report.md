# Quality.Report

`@foldy/quality` · type

Все проверки и список нарушений. В отчёте есть счётчики и границы без значений из исходных строк.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Report`

## TypeScript

```ts
interface Report<K extends string = string> {
    readonly passed: boolean;
    readonly checks: ReadonlyArray<Check<K>>;
    readonly violations: ReadonlyArray<Check<K> & {
        readonly status: "fail";
    }>;
}
```

- [`Quality.Report.passed`](/foldy/ru/docs/reference/quality/Quality.Report/#member-passed) — Истина при отсутствии нарушений. Отсутствие данных для проверки доли само по себе не блокирует загрузку.
- [`Quality.Report.checks`](/foldy/ru/docs/reference/quality/Quality.Report/#member-checks) — Все включённые проверки в определённом порядке, в том числе доли без знаменателя.
- [`Quality.Report.violations`](/foldy/ru/docs/reference/quality/Quality.Report/#member-violations) — Только проверки со статусом `fail`, в том же порядке.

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

[`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.Check`](/foldy/ru/docs/reference/quality/Quality.Check.md) · [`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L22)
