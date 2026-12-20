# Quality.diff

`@foldy/quality` · function

Вычитает ранние показатели из поздних по именам. Не запускает запросы и не устанавливает соответствие между строками.

```ts
import { Quality } from "@foldy/quality"
```

```text
Quality.diff(before, after)
```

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

## Поведение

Имена, политика пропусков и область измерения должны совпадать. Порядок полей может измениться. По изменению числа разных значений нельзя узнать, какие ключи совпали. Сгруппируйте строки по очищенному ключу и соедините группы со строками, у которых есть устойчивые идентификаторы.

## TypeScript

```ts
<K extends string>(before: Profile<K>, after: Profile): Difference<K> | IncompatibleProfiles
```

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)

[`Quality.Difference`](/foldy/ru/docs/reference/quality/Quality.Difference.md) · [`Quality.IncompatibleProfiles`](/foldy/ru/docs/reference/quality/Quality.IncompatibleProfiles.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Quality.Profile`](/foldy/ru/docs/reference/quality/Quality.Profile-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/diff.ts#L18)
