# Frame.count

`@foldy/frame` · function

Считает все строки, включая строки без известных значений. Общий счётчик пустой таблицы равен нулю.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.count()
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
  result: Frame.count(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":3}]
```

## Поведение

После соединения счётчик покажет число полученных строк. Если нужны исходные ключи, используйте `Frame.nUnique`. При группировке в сводку попадут только встретившиеся ключи.

## TypeScript

```ts
(): Expr<number, "group">
```

### Другие пути импорта

- `import type { count } from "@foldy/frame/adapter"` · `typeof count`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)
- [Составить план отчёта по Parquet](/foldy/ru/docs/examples/io/parquet.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L30)
