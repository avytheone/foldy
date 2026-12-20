# Quality.Profile

`@foldy/quality` · type

Результат измерения запроса. Имена выбранных столбцов сохраняются даже при отсутствии строк.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Profile`

## TypeScript

```ts
interface Profile<K extends string = string> {
    readonly scope: "all";
    readonly missingPolicy: "nullish";
    readonly rows: number;
    readonly columns: Readonly<Record<K, ColumnProfile>>;
}
```

- [`Quality.Profile.scope`](/foldy/ru/docs/reference/quality/Quality.Profile-type/#member-scope) — Все строки результата запроса с учётом предыдущих фильтров и ограничений.
- [`Quality.Profile.missingPolicy`](/foldy/ru/docs/reference/quality/Quality.Profile-type/#member-missingPolicy) — Отсутствующее свойство, `undefined` и `null` считаются пропуском. Ноль, `false` и пустая строка известны.
- [`Quality.Profile.rows`](/foldy/ru/docs/reference/quality/Quality.Profile-type/#member-rows) — Общее число строк, включая строки с пропусками.
- [`Quality.Profile.columns`](/foldy/ru/docs/reference/quality/Quality.Profile-type/#member-columns) — По одному измерению на каждое выбранное имя, даже для пустого входа.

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

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

[`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Quality.ColumnProfile`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/profile.ts#L13)
