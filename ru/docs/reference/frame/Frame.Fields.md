# Frame.Fields

`@foldy/frame` · type

Отображает строковые ключи типа строки в выражения. Этот тип получает параметр `$` в запросе.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Fields`

## TypeScript

```ts
type Fields<A extends object> = {
    readonly [K in FieldName<A>]-?: FieldExpr<A[K]>;
};
```

### Типы из сигнатуры

```ts
type FieldName<A> = Extract<keyof A, string>;
```

```ts
type FieldExpr<A> = Expr<A> & (NonNullable<A> extends object ? NonNullable<A> extends ReadonlyArray<unknown> ? unknown : {
    readonly [K in Exclude<FieldName<NonNullable<A>>, keyof Expr<unknown>>]-?: FieldExpr<NonNullable<A>[K] | (A & (null | undefined))>;
} : unknown);
```

### Другие пути импорта

- `import type { Fields } from "@foldy/frame/adapter"` · `Fields`
- `import type { Fields } from "@foldy/frame/selection"` · `Fields`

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

## Поведение

Для необязательного свойства выражение всё равно существует, но значение может быть `undefined`. У вложенного поля учитывается пропуск у родителя. У массивов вложенные поля недоступны. Имена вложенных свойств, совпадающие с методами выражений, исключены. Объект `$` работает через Proxy. Называйте поля явно, не копируйте его через spread.

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L204)
