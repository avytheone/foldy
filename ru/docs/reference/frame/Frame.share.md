# Frame.share

`@foldy/frame` · function

Делит число истинных ответов на число известных ответов. Возвращает долю от нуля до единицы.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.share($.x.gt(0))
```

Результат `Frame.Expr<number | null, "group">`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.share($.x.gt(0)),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0.5}]
```

## Поведение

В примере истинен один из двух известных ответов. При делении на `Frame.count()` получится доля от всех строк — одна из трёх. На пустом входе или при одних пропусках результат равен `null`. Условие `expr.isNull` всегда даёт известный ответ.

## TypeScript

```ts
(predicate: Expr<Predicate>): Expr<Numeric, "group">
```

### Типы из сигнатуры

```ts
type Predicate = boolean | null | undefined;
```

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import type { share } from "@foldy/frame/adapter"` · `typeof share`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)
- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L47)
