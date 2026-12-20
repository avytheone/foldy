# Frame.countWhere

`@foldy/frame` · function

Считает истинные ответы в каждой группе. Ложь и пропуски дают нулевой вклад.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.countWhere($.x.gt(0))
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
  result: Frame.countWhere($.x.gt(0)),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":1}]
```

## Поведение

Для размера выборки за средним используйте `Frame.countWhere($.x.isNotNull())`. Без группировки пустой вход даёт ноль. Условие действует внутри агрегата, поэтому остальные агрегаты сводки видят все строки.

## TypeScript

```ts
(predicate: Expr<Predicate>): Expr<number, "group">
```

### Типы из сигнатуры

```ts
type Predicate = boolean | null | undefined;
```

### Другие пути импорта

- `import type { countWhere } from "@foldy/frame/adapter"` · `typeof countWhere`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)
- [Посчитать долгие доставки](/foldy/ru/docs/examples/stats/lead-times.md)
- [Кабина на месте полки](/foldy/ru/docs/examples/stats/pilot.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L35)
