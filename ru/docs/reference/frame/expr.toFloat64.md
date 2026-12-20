# expr.toFloat64

`@foldy/frame` · member

Округляет текущее числовое выражение до binary64 перед следующими операциями. Локально различие `undefined` и `null` сохраняется.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.div(3).toFloat64()
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.div(3).toFloat64(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0},{"result":1.3333333333333333},{"result":null}]
```

## Поведение

В точном локальном плане так можно выбрать момент округления. Обычные числа уже представлены в binary64. Следующая точная операция отталкивается от округлённого числа.

## TypeScript

```ts
<L extends Numeric>(this: Expr<L, P>): Expr<number | Extract<L, Missing>, P>
```

### Типы из сигнатуры

```ts
type Numeric = number | Missing;
```

```ts
type Missing = null | undefined;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.withArithmetic`](/foldy/ru/docs/reference/frame/Frame.withArithmetic.md) · [`expr.asString`](/foldy/ru/docs/reference/frame/expr.asString.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L120)
