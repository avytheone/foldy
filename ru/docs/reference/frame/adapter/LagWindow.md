# LagWindow

`@foldy/frame/adapter` · type

Второй аргумент функции упорядоченного окна. Поддерживает смещения, заполнение в обоих направлениях и нумерацию строк. Каждое выражение принадлежит только этому окну.

```ts
import type { LagWindow } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface LagWindow {
    lag<A>(value: Expr<A>, offset?: number): Expr<A | null>;
    lead<A>(value: Expr<A>, offset?: number): Expr<A | null>;
    forwardFill<A>(value: Expr<A>): Expr<Filled<A>>;
    backwardFill<A>(value: Expr<A>): Expr<Filled<A>>;
    rowNumber(): Expr<number>;
}
```

- [`LagWindow.lag`](/foldy/ru/docs/reference/frame/adapter/LagWindow/#member-lag) — Отсчитывает строки назад вместе с пропусками. Расстояние задаётся положительным безопасным целым числом, по умолчанию 1. За границей раздела вернётся `null`.
- [`LagWindow.lead`](/foldy/ru/docs/reference/frame/adapter/LagWindow/#member-lead) — Отсчитывает строки вперёд вместе с пропусками. Расстояние задаётся положительным безопасным целым числом, по умолчанию 1. За границей раздела вернётся `null`.
- [`LagWindow.forwardFill`](/foldy/ru/docs/reference/frame/adapter/LagWindow/#member-forwardFill) — Сохраняет текущее значение или переносит последнее известное в пределах раздела. До первого замера остаётся `null`.
- [`LagWindow.backwardFill`](/foldy/ru/docs/reference/frame/adapter/LagWindow/#member-backwardFill) — Сохраняет текущее значение или берёт следующее известное в пределах раздела. После последнего замера остаётся `null`. Учитывайте риск заглянуть в будущее.
- [`LagWindow.rowNumber`](/foldy/ru/docs/reference/frame/adapter/LagWindow/#member-rowNumber) — Нумерует строки каждого раздела с 1. При полном совпадении ключей присваивает разные номера в порядке входа.

### Типы из сигнатуры

```ts
type Filled<A> = A extends null | undefined ? null : A;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { LagWindow, WholePartitionWindow } from "@foldy/frame/adapter"

const read = Frame.fromRows([{ t: 1, x: 7 }, { t: 2, x: 4 }]).pipe(
  Frame.window({
    partitionBy: () => [], orderBy: $ => [$.t.asc()],
    derive: ($, w: LagWindow) => ({ previous: w.lag($.x) }),
  }),
  Frame.window({
    partitionBy: () => [], frame: "whole-partition",
    derive: ($, w: WholePartitionWindow) => ({ peak: w.max($.x) }),
  }),
  Frame.select($ => ({ previous: $.previous, peak: $.peak })),
  Frame.collect, Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"previous":null,"peak":7},{"previous":7,"peak":7}]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`WholePartitionWindow`](/foldy/ru/docs/reference/frame/adapter/WholePartitionWindow.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L292)
