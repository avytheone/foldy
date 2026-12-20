# Quality.enforce

`@foldy/quality` · function

Возвращает Effect с результатом `void` при успехе и ошибкой `QualityRejected` при нарушениях. Сервисы и чтение не нужны.

```ts
import { Quality } from "@foldy/quality"
```

```text
yield* Quality.enforce(report)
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

## Поведение

Выполните проверку перед открытием приёмника. Если источник меняется, проверяйте и записывайте строки в одной области действия снимка.

## TypeScript

```ts
<K extends string>(report: Report<K>): Effect.Effect<void, QualityRejected<K>>
```

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)

[`Quality.Report`](/foldy/ru/docs/reference/quality/Quality.Report.md) · [`QualityRejected`](/foldy/ru/docs/reference/quality/QualityRejected.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/enforce.ts#L11)
