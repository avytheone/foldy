# Quality.Difference

`@foldy/quality` · type

Изменения счётчиков и долей со знаком. Положительное изменение доли пропусков означает, что они стали встречаться чаще.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Difference`

## TypeScript

```ts
interface Difference<K extends string = string> {
    readonly _tag: "Difference";
    readonly rateUnit: "fraction";
    readonly rows: number;
    readonly columns: Readonly<Record<K, ColumnProfile>>;
}
```

- [`Quality.Difference._tag`](/foldy/ru/docs/reference/quality/Quality.Difference/#member-_tag) — Перед чтением изменений убедитесь, что тег равен `Difference`.
- [`Quality.Difference.rateUnit`](/foldy/ru/docs/reference/quality/Quality.Difference/#member-rateUnit) — Доля. Изменение на 0,2 означает рост на 20 процентных пунктов.
- [`Quality.Difference.rows`](/foldy/ru/docs/reference/quality/Quality.Difference/#member-rows) — Из нового числа строк вычитается прежнее. При потере строк результат отрицательный.
- [`Quality.Difference.columns`](/foldy/ru/docs/reference/quality/Quality.Difference/#member-columns) — Изменения каждого показателя по формуле «после минус до». При нуле строк в любом профиле изменение доли равно `null`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows([{ code: "A" }, { code: null }])
const measure = Quality.profile("code")
const run = Effect.gen(function*() {
  const before = yield* rows.pipe(measure)
  const after = yield* rows.pipe(Frame.requireValues("code"), measure)
  const change: Quality.Difference<"code"> | Quality.IncompatibleProfiles = Quality.diff(before, after)
  if (change._tag === "IncompatibleProfiles") return change.reason
  return { rows: change.rows, rate: change.columns.code.missingRate, unit: change.rateUnit }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

Результат

```json
{"rows":-1,"rate":-0.5,"unit":"fraction"}
```

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

[`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Quality.ColumnProfile`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/diff.ts#L3)
