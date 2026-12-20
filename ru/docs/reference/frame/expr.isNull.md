# expr.isNull

`@foldy/frame` · member

Даёт `true` для `null`, `undefined` и отсутствующего поля. Ноль, `false`, пустая строка и `NaN` считаются известными значениями.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.isNull()
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.isNull(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":false},{"result":false},{"result":true}]
```

## TypeScript

```ts
(): Expr<boolean, P>
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [На какой день пришлась поправка?](/foldy/ru/docs/examples/frame/preparation.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L90)
