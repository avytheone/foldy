# expr.asString

`@foldy/frame` · member

Преобразует скаляр в текст. Пропуск остаётся `null`.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.asString()
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.asString(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":"0"},{"result":"4"},{"result":null}]
```

## Поведение

Локальное преобразование использует `String` из JavaScript. Точные дроби сначала округляются до binary64. Для валюты и регионального формата оформите текст после чтения.

## TypeScript

```ts
<L extends Cell>(this: Expr<L, P>): Expr<string | NullIf<L>, P>
```

### Типы из сигнатуры

```ts
type Cell = Literal | undefined;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.toFloat64`](/foldy/ru/docs/reference/frame/expr.toFloat64.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L139)
