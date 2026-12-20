# WholePartitionWindow

`@foldy/frame/adapter` · type

Объект, предоставляемый при `frame: "whole-partition"`. Метод `max` пропускает неизвестные наблюдения и возвращает `null` для раздела из одних пропусков. Задать порядок нельзя.

```ts
import type { WholePartitionWindow } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface WholePartitionWindow {
    max<A extends Ordered | null>(value: Expr<A>): Expr<A | null>;
}
```

- [`WholePartitionWindow.max`](/foldy/ru/docs/reference/frame/adapter/WholePartitionWindow/#member-max) — Возвращает каждой строке максимум известных значений в разделе, в том числе строкам без измерения. В разделе без единого измерения вернётся `null`.

### Типы из сигнатуры

```ts
type Ordered = number | bigint | string;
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

[`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`LagWindow`](/foldy/ru/docs/reference/frame/adapter/LagWindow.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L305)
