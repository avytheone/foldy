# Quality.Check

`@foldy/quality` · type

Результат одного правила. При отсутствии знаменателя проверка доли имеет отдельный статус `no-data`.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Check`

## TypeScript

```ts
type Check<K extends string = string> = {
    readonly expected: number;
} & (({
    readonly status: "pass" | "fail";
    readonly actual: number;
} & ({
    readonly rule: "minRows";
    readonly column?: never;
} | {
    readonly rule: "required" | "unique" | "maxMissingRate";
    readonly column: K;
})) | {
    readonly status: "no-data";
    readonly rule: "maxMissingRate";
    readonly column: K;
    readonly actual: null;
});
```

- [`Quality.Check.rule`](/foldy/ru/docs/reference/quality/Quality.Check/#member-rule) — Стабильный код правила, совпадающий с именем настройки.
- [`Quality.Check.status`](/foldy/ru/docs/reference/quality/Quality.Check/#member-status) — Успех, нарушение или `no-data` для доли пропусков при нуле строк.
- [`Quality.Check.column`](/foldy/ru/docs/reference/quality/Quality.Check/#member-column) — Имя измеренного столбца. У общей проверки `minRows` поля нет.
- [`Quality.Check.actual`](/foldy/ru/docs/reference/quality/Quality.Check/#member-actual) — Число строк, пропусков, повторов или доля пропусков в зависимости от правила. При нуле строк доля равна `null`.
- [`Quality.Check.expected`](/foldy/ru/docs/reference/quality/Quality.Check/#member-expected) — Минимум строк или максимум доли пропусков, включая границу. Обязательность и уникальность допускают ноль исключений.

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

[`Quality.Report`](/foldy/ru/docs/reference/quality/Quality.Report.md) · [`Quality.ColumnRules`](/foldy/ru/docs/reference/quality/Quality.ColumnRules.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L14)
