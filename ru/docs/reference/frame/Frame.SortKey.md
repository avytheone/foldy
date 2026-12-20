# Frame.SortKey

`@foldy/frame` · type

Скалярное выражение и направление. По умолчанию фаза — строка. Верните ключи в порядке приоритета, по возможности с уникальным последним ключом. Для `Frame.orderBy` нужен хотя бы один ключ. Если выносите функцию отдельно, сохраните эту гарантию через `satisfies [Frame.SortKey, ...Frame.SortKey[]]`.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.SortKey`

## TypeScript

```ts
interface SortKey<out P extends ExprPhase = "row"> {
    readonly expression: Expr<Literal, P>;
    readonly direction: "asc" | "desc";
}
```

- [`Frame.SortKey.expression`](/foldy/ru/docs/reference/frame/Frame.SortKey/#member-expression) — Выражение, вычисляемое для сравнения строк. Необязательное числовое поле перед сортировкой приведите к допустимому типу через `expr.fillNull`.
- [`Frame.SortKey.direction`](/foldy/ru/docs/reference/frame/Frame.SortKey/#member-direction) — По возрастанию или убыванию. Локальный исполнитель в обоих направлениях помещает пропуски в конец.

### Другие пути импорта

- `import type { SortKey } from "@foldy/frame/adapter"` · `SortKey`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { id: number, score?: number }
const data = Frame.fromRows<Row>([
  { id: 2, score: 8 }, { id: 3 }, { id: 1, score: 8 },
])
const order = ($: Frame.Fields<Row>) => [
  $.score.fillNull(null).desc(), $.id.asc(),
] satisfies [Frame.SortKey, ...Frame.SortKey[]]
const plan = data.pipe(Frame.orderBy(order))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"id":1,"score":8},{"id":2,"score":8},{"id":3}]
```

## См. также

- [Отфильтровать строки и вычислить столбец](/foldy/ru/docs/transform-rows.md)

[`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L24)
