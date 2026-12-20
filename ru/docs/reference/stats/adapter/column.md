# column

`@foldy/stats/adapter` · function

Применяет селектор или оптику к переданным выражениям полей. Задайте имя роли для диагностики. Неверный вход или отсутствие узла выражения дают `InvalidArgument`.

```ts
import { column } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { column } from "@foldy/stats/adapter"

const data = Frame.fromRows([{ seconds: 90 }, { seconds: 120 }])
type Row = Frame.Row<typeof data>
const plan = data.pipe(Frame.select(fields => {
  const duration = column<Row, number>($ => $.seconds, fields, "duration")
  return { minutes: duration.div(60) }
}))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"minutes":1.5},{"minutes":2}]
```

## Поведение

Используйте поля текущей проекции. Выражение из другой области `rowExpressionScope` может подходить по типу и всё же не пройти проверку плана. Селектор вызывается при построении проекции. Деление происходит при чтении.

## TypeScript

```ts
<A extends object, V>(input: Reader<(fields: Frame.Fields<A>) => Frame.Expr<V>>, fields: Frame.Fields<A>, name: string): Expr<V>
```

### Типы из сигнатуры

```ts
type Reader<F> = F | FieldReader<F>;
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`selecting`](/foldy/ru/docs/reference/stats/adapter/selecting.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`rowExpressionScope`](/foldy/ru/docs/reference/frame/adapter/rowExpressionScope.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L75)
