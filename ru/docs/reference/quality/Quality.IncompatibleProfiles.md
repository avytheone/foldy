# Quality.IncompatibleProfiles

`@foldy/quality` · type

Несовпадение параметров измерений. Прежде чем оценивать изменения, проверьте причину и оба значения.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.IncompatibleProfiles`

## TypeScript

```ts
interface IncompatibleProfiles {
    readonly _tag: "IncompatibleProfiles";
    readonly reason: "columns" | "missingPolicy" | "scope";
    readonly before: string | readonly string[];
    readonly after: string | readonly string[];
}
```

- [`Quality.IncompatibleProfiles._tag`](/foldy/ru/docs/reference/quality/Quality.IncompatibleProfiles/#member-_tag) — Профили не прошли проверку совместимости.
- [`Quality.IncompatibleProfiles.reason`](/foldy/ru/docs/reference/quality/Quality.IncompatibleProfiles/#member-reason) — Первое несовпадение области измерения, политики пропусков или набора имён.
- [`Quality.IncompatibleProfiles.before`](/foldy/ru/docs/reference/quality/Quality.IncompatibleProfiles/#member-before) — Прежняя настройка или список имён.
- [`Quality.IncompatibleProfiles.after`](/foldy/ru/docs/reference/quality/Quality.IncompatibleProfiles/#member-after) — Новая настройка или список имён.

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

[`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Quality.Profile`](/foldy/ru/docs/reference/quality/Quality.Profile-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/diff.ts#L10)
