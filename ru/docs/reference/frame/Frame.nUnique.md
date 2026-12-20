# Frame.nUnique

`@foldy/frame` · function

Считает разные скалярные значения в группе. По умолчанию пропускает `null`, `undefined` и отсутствующие поля.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.nUnique($.x, { includeNull: true })
```

Результат `Frame.Expr<number, "group">`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.nUnique($.x, { includeNull: true }),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":3}]
```

## Поведение

При `includeNull: true` все встретившиеся пропуски считаются одной категорией. В примере без этой опции получилось бы два. Пустой вход даёт ноль. Локальный исполнитель хранит множество известных значений. Объекты недопустимы (`non-scalar-aggregate-input`).

## TypeScript

```ts
(value: Expr<Literal | undefined>, { includeNull }?: { readonly includeNull?: boolean; }): Expr<number, "group">
```

### Другие пути импорта

- `import type { nUnique } from "@foldy/frame/adapter"` · `typeof nUnique`

## Диагностика

- [`non-scalar-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-scalar-aggregate-input) — Для `Frame.nUnique` нужны скалярные значения. Выберите идентификатор внутри объекта.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L40)
