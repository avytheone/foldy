# Frame.orderBy

`@foldy/frame` · function

Сортирует строки по выражениям в порядке приоритета. Перед выбором по позиции добавьте последним уникальный ключ.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.orderBy(plan, $ => [$.score.desc(), $.id.asc()])
plan.pipe(Frame.orderBy($ => [$.score.desc(), $.id.asc()]))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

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

### Прямой вызов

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
const plan = Frame.orderBy(data, order)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"id":1,"score":8},{"id":2,"score":8},{"id":3}]
```

## Поведение

Функция возвращает непустой кортеж ключей. Локальный исполнитель накапливает строки, при равенстве сохраняет входной порядок и ставит пропуски в конец в обоих направлениях. Для `score?: number` используйте `$.score.fillNull(null).desc()`. Тип ключа допускает `null` и исключает `undefined`. Ключ `NaN` даёт `unordered-sort-key`. Пустой список ключей приводит к `Frame.InvalidPlan`.

Тип строки, ошибки и сервисы сохраняются. Пустой вход не даёт строк. Для поддерживаемых скалярных ключей оба исполнителя сохраняют порядок при равенстве, ставят пропуски в конец и сравнивают строки по кодовым единицам UTF-16. Лимит ограничивает выдачу. Для сортировки может понадобиться весь вход.

## TypeScript

Перегрузка 1

```ts
<A extends object>(build: Build<A, NonEmpty<SortKey>>): Transform<A>
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, NonEmpty<SortKey>>): Frame<A, E, R>
```

### Типы из сигнатуры

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

### Другие пути импорта

- `import type { orderBy } from "@foldy/frame/adapter"` · `typeof orderBy`

## Диагностика

- [`unordered-sort-key`](/foldy/ru/docs/troubleshooting/#unordered-sort-key) — Ключ сортировки дал NaN. Проверьте или исправьте выражение перед `Frame.orderBy`.

## См. также

- [Строки и выражения](/foldy/ru/docs/queries.md)

- [Что заканчивается на полке?](/foldy/ru/docs/examples/frame/shelf.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L280)
