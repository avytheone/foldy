# Frame.ExprPhase

`@foldy/frame` · type

Разделяет вычисление на строку и вычисление на группу. Защищает от случайного использования поля строки в агрегатной проекции.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.ExprPhase`

## TypeScript

```ts
type ExprPhase = "row" | "group";
```

### Другие пути импорта

- `import type { ExprPhase } from "@foldy/frame/adapter"` · `ExprPhase`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { x: number }
type Phase = Extract<Frame.ExprPhase, "row">
const above = ($: Frame.Fields<Row>): Frame.Expr<boolean, Phase> =>
  $.x.gt(0)
const plan = Frame.fromRows([{ x: 1 }, { x: 0 }]).pipe(
  Frame.summarize($ => ({ n: Frame.countWhere(above($)) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"n":1}]
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L6)
