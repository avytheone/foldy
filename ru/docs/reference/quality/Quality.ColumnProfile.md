# Quality.ColumnProfile

`@foldy/quality` · type

Пять показателей одного столбца. При сравнении те же ключи содержат изменения со знаком.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.ColumnProfile`

## TypeScript

```ts
interface ColumnProfile {
    readonly known: number;
    readonly missing: number;
    readonly missingRate: number | null;
    readonly distinctKnown: number;
    readonly duplicates: number;
}
```

- [`Quality.ColumnProfile.known`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile/#member-known) — Число ячеек с известным значением, включая повторы.
- [`Quality.ColumnProfile.missing`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile/#member-missing) — Число строк минус число известных значений.
- [`Quality.ColumnProfile.missingRate`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile/#member-missingRate) — Число пропусков, делённое на число всех строк. Доля от 0 до 1. При нуле строк результат `null`.
- [`Quality.ColumnProfile.distinctKnown`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile/#member-distinctKnown) — Число различных известных значений. Если все ячейки пропущены, результат равен нулю.
- [`Quality.ColumnProfile.duplicates`](/foldy/ru/docs/reference/quality/Quality.ColumnProfile/#member-duplicates) — Число известных значений минус число различных известных значений. Три одинаковых значения дают два повтора.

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

[`Quality.Profile`](/foldy/ru/docs/reference/quality/Quality.Profile-type.md) · [`Quality.Difference`](/foldy/ru/docs/reference/quality/Quality.Difference.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/profile.ts#L5)
