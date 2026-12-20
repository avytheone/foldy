# PositionSelection

`@foldy/frame/selection` · type

Запрос позиций до выбора полей. Вызовите `.select` и примените через `Frame.select`. Позиции относятся к текущему порядку строк.

```ts
import type { PositionSelection } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface PositionSelection {
    readonly select: SelectFields<object, false>;
}
```

- [`PositionSelection.select`](/foldy/ru/docs/reference/frame/selection/PositionSelection/#member-select) — Передайте непустой фиксированный список оптик полей, чтобы завершить выбор. Результат подходит для `Frame.select`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection, type PositionSelection } from "@foldy/frame/selection"

const Row = Schema.Struct({ id: Schema.Number }).pipe(Selection.withOptics)
const id = Row.optic($ => $.id)
const input = Frame.fromRows([{ id: 1 }, { id: 2 }])
const pick = (rows: PositionSelection) =>
  input.pipe(Frame.select(rows.select(id)), Frame.collect)
const read = Effect.all([
  pick(Selection.slice(0, 1)), pick(Selection.takeAt([-1])),
]).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[[{"id":1}],[{"id":2}]]
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Selection.slice`](/foldy/ru/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/ru/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`SelectFields`](/foldy/ru/docs/reference/frame/selection/SelectFields.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L35)
