# Text.upper

`@foldy/frame` · function

Переводит текст в верхний регистр. Разные ключи после преобразования могут совпасть.

```ts
import { Text } from "@foldy/frame"
```

```text
Text.upper($.sku)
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

Регистр меняется без привязки к языку и без нормализации Unicode. Длина строки может измениться. У Polars свои таблицы Unicode. Сверьте на обоих исполнителях алфавиты, которые входят в ваши ключи.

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

[`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Text.lower`](/foldy/ru/docs/reference/frame/Text.lower.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/text.ts#L11)
