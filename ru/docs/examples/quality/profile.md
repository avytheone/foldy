# Каждый артикул указывает на одну строку?

В четырёх строках один пропуск. Один и тот же артикул встречается трижды, поэтому повторов два.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/quality/examples/profile.ts
```

[quality/examples/profile.ts](https://github.com/avytheone/foldy/blob/main/packages/quality/examples/profile.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows([{ sku: "A" }, { sku: "A" }, { sku: "A" }, { sku: null }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("sku"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, {
  minRows: 1,
  columns: { sku: { required: true, unique: true } },
})
console.log(JSON.stringify({ rows: profile.rows, ...profile.columns.sku, passed: report.passed }))
```

Повторяющееся значение учитывается один раз среди различных значений. Каждое последующее вхождение даёт один повтор. Пропуски считаются отдельно. Поэтому можно сделать идентификатор необязательным и при этом требовать уникальности каждого указанного кода.

[Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md)
