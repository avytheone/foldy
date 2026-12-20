# Quality.Rules

`@foldy/quality` · type

Ограничения таблицы и столбцов. Доступные имена столбцов определяются профилем.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Rules`

## TypeScript

```ts
interface Rules<K extends string = string> {
    readonly minRows?: number;
    readonly columns?: Readonly<Partial<Record<K, ColumnRules>>>;
}
```

- [`Quality.Rules.minRows`](/foldy/ru/docs/reference/quality/Quality.Rules/#member-minRows) — Неотрицательное целое в безопасном диапазоне. Опустите для отключения проверки. Укажите 1, чтобы запретить пустой вход.
- [`Quality.Rules.columns`](/foldy/ru/docs/reference/quality/Quality.Rules/#member-columns) — Используйте только имена измеренных столбцов. Опустите для отключения проверок столбцов.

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

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)

[`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.ColumnRules`](/foldy/ru/docs/reference/quality/Quality.ColumnRules.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L9)
