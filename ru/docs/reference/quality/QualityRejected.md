# QualityRejected

`@foldy/quality` · class

Приложение явно отклонило измеренный результат. Ошибка содержит исходный отчёт.

```ts
import { QualityRejected } from "@foldy/quality"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"

const rows = Frame.fromRows([{ id: 1 }, { id: 1 }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("id"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, { columns: { id: { unique: true } } })
const error: QualityRejected<"id"> = await Effect.runPromise(Effect.flip(Quality.enforce(report)))
console.log(JSON.stringify({ tag: error._tag, violations: error.report.violations }))
```

Результат

```json
{"tag":"QualityRejected","violations":[{"rule":"unique","column":"id","status":"fail","actual":1,"expected":0}]}
```

## TypeScript

```ts
new <K extends string = string>(args: { readonly report: Report<K>; }): QualityRejected<K>
```

```ts
message: string
_tag: "QualityRejected"
report: Report<K>
```

- [`QualityRejected._tag`](/foldy/ru/docs/reference/quality/QualityRejected/#member-_tag) — Перехватите `QualityRejected` в канале ошибок Effect.
- [`QualityRejected.message`](/foldy/ru/docs/reference/quality/QualityRejected/#member-message) — Краткое сообщение с числом нарушений.
- [`QualityRejected.report`](/foldy/ru/docs/reference/quality/QualityRejected/#member-report) — Исходный отчёт со всеми проверками и нарушениями.

## Диагностика

- [`QualityRejected`](/foldy/ru/docs/troubleshooting/#QualityRejected) — В `report.violations` указаны фактические значения и границы. Перед записью проверьте [правила](/foldy/ru/docs/quality.md) и исходные данные. Только `Quality.enforce` превращает отчёт с нарушениями в эту ошибку.

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

[`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md) · [`Quality.Report`](/foldy/ru/docs/reference/quality/Quality.Report.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/enforce.ts#L4)
