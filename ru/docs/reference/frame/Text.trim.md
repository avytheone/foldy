# Text.trim

`@foldy/frame` · function

Убирает по краям строки пробельные символы и переводы строк по правилам ECMAScript. Внутренние пробелы сохраняет.

```ts
import { Text } from "@foldy/frame"
```

```text
Text.trim($.sku)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Text } from "@foldy/frame"

const rows = Frame.fromRows([{ sku: " ß " }, { sku: " " }, { sku: null }])
const plan = rows.pipe(Frame.select($ => {
  const clean = Text.trim($.sku)
  return { upper: Text.upper(clean), lower: Text.lower(clean) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Результат

```json
[{"upper":"SS","lower":"ß"},{"upper":"","lower":""},{"upper":null,"lower":null}]
```

## Поведение

Фаза строки или группы сохраняется. Отсутствующее свойство, `undefined` и `null` дают `null`. При известном входе результат известен.

Из одних пробелов получается `""`. Если в приложении это пропуск, примените `Frame.ifElse` в следующей проекции. Оба исполнителя удаляют U+FEFF и сохраняют U+0085.

## TypeScript

```ts
<A extends Input, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, string>, P>
```

### Типы из сигнатуры

```ts
type Input = string | null | undefined;
```

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [На какой день пришлась поправка?](/foldy/ru/docs/examples/frame/preparation.md)

[`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/text.ts#L6)
