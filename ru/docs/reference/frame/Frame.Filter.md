# Frame.Filter

`@foldy/frame` · function

Возвращает класс с именованным условием по декодированным столбцам. Имя видно в плане.

```ts
import { Frame } from "@foldy/frame"
```

```text
class Active extends Frame.Filter("Active", options) {}
plan.pipe(Frame.where(Active))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Active extends Frame.Filter("Active", {
  requires: { balance: Schema.Number },
  where: $ => $.balance.gt(0),
}) {}
const plan = Frame.fromRows([
  { id: 1, balance: 0 }, { id: 2, balance: 4 },
]).pipe(Frame.where(Active))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"id":2,"balance":4}]
```

## Поведение

Поле `requires` ограничивает тип входа без декодирования. Функция `where` строит по этим полям логическое выражение, которое может допускать пропуск. Передайте сам класс в `Frame.where`. Дополнительные столбцы и исходные требования сохранятся. Строку оставляет только `true`.

## TypeScript

```ts
<const C extends ColumnSchemas>(name: string, options: { readonly requires: C; readonly where: Predicate<RequiredColumns<C>>; }): NamedFilter<RequiredColumns<C>>
```

### Типы из сигнатуры

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

### Другие пути импорта

- `import type { Filter } from "@foldy/frame/adapter"` · `typeof Filter`

## См. также

- [Повторно использовать типизированное преобразование](/foldy/ru/docs/reuse-transform.md)

- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)
- [Перенести отчёт на Parquet](/foldy/ru/docs/examples/polars/parquet-report.md)

[`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`NamedFilter`](/foldy/ru/docs/reference/frame/adapter/NamedFilter.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L138)
