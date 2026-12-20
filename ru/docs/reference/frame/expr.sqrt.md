# expr.sqrt

`@foldy/frame` · member

Вычисляет неотрицательный квадратный корень. Ноль допустим.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.sqrt()
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.sqrt(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0},{"result":2},{"result":null}]
```

## Поведение

Пропуск даёт `null`. Неконечный аргумент или выход за область определения приводит к `Frame.DataViolation` с правилом `numeric-domain`. Для неконечного результата правило — `numeric-range`. Локально результат переходит в Float64 даже в точном режиме. В Polars применяйте функцию к строкам, а после сводки добавьте отдельную проекцию.

## TypeScript

```ts
<L extends Numeric>(this: Expr<L, P>): Expr<number | NullIf<L>, P>
```

### Типы из сигнатуры

```ts
type Numeric = number | Missing;
```

```ts
type Missing = null | undefined;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## Диагностика

- [`numeric-domain`](/foldy/ru/docs/troubleshooting/#numeric-domain) — Проверьте конечность операндов. Для `expr.log` нужен положительный аргумент, для `expr.sqrt` — неотрицательный. Используйте `Frame.ifElse`.
- [`numeric-range`](/foldy/ru/docs/troubleshooting/#numeric-range) — Численная функция дала неконечное значение. Проверьте порядок величин, единицы и особенно вход `expr.exp`.

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Проверить прогноз на следующих сменах](/foldy/ru/docs/examples/stats/holdout.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.exp`](/foldy/ru/docs/reference/frame/expr.exp.md) · [`expr.log`](/foldy/ru/docs/reference/frame/expr.log.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L135)
