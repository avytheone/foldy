# Quality

`@foldy/quality` · namespace

Измеряйте скалярные столбцы, сравнивайте результаты и решайте, при каких нарушениях стоит остановиться.

```ts
import { Quality } from "@foldy/quality"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = input.pipe(Quality.profile("sku", "fee"))
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))
```

Результат

```json
{"sku":{"known":2,"missing":0,"missingRate":0,"distinctKnown":1,"duplicates":1},"missingFees":1}
```

## TypeScript

[`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Quality.ColumnProfile`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile.md) · [`Quality.Profile`](/foldy/ru/docs/reference/quality/Quality.Profile-type.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.Check`](/foldy/ru/docs/reference/quality/Quality.Check.md) · [`Quality.ColumnRules`](/foldy/ru/docs/reference/quality/Quality.ColumnRules.md) · [`Quality.Rules`](/foldy/ru/docs/reference/quality/Quality.Rules.md) · [`Quality.Report`](/foldy/ru/docs/reference/quality/Quality.Report.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Quality.Difference`](/foldy/ru/docs/reference/quality/Quality.Difference.md) · [`Quality.IncompatibleProfiles`](/foldy/ru/docs/reference/quality/Quality.IncompatibleProfiles.md) · [`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md)

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

[`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/api.ts#L1)
