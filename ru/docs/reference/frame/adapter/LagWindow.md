# LagWindow

`@foldy/frame/adapter` · type

Второй аргумент функции упорядоченного окна. Метод `lag` читает предыдущую строку раздела. Если её нет, ответ равен `null`. Выражение принадлежит этому окну.

```ts
import type { LagWindow } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface LagWindow {
    lag<A>(value: Expr<A>): Expr<A | null>;
}
```

- [`LagWindow.lag`](/foldy/ru/docs/reference/frame/adapter/LagWindow/#member-lag) — Возвращает предыдущее значение в порядке окна. У первой строки будет `null`. Пропущенное значение занимает своё место. Разрешите совпадения в `orderBy`.

## Исполняемый пример

[Подготовьте окружение](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в корне и выполните `bun main.ts`.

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

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L289)
