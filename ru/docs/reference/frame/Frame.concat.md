# Frame.concat

`@foldy/frame` · function

Складывает строки одного или нескольких совместимых фреймов в порядке аргументов, сохраняя повторы. Передайте все фреймы в один вызов.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.concat(a, b, c)
```

Результат `Frame<RowA | RowB | RowC, EA | EB | EC, RA | RB | RC>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const a = Frame.fromRows([{ id: 1 }])
const b = Frame.fromRows([{ id: 2 }])
const plan = Frame.concat(a, b, a)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"id":1},{"id":2},{"id":1}]
```

## Поведение

Имена столбцов должны совпасть, их порядок может отличаться. Автоматического приведения и заполнения нет. Согласуйте имена и типы через `Frame.select`. Тип строки — объединение. Каждый вход добавляет свои ошибки и сервисы. Пустой совместимый вход не добавляет строк.

Вызов `Frame.check` может сопоставить объявленные имена. Если имена неизвестны, расхождение обнаружится при чтении, иногда в конце потока. Объявите необязательные поля в схеме, если в целой порции может не оказаться одного из них. В Polars нужны и совместимые физические типы.

## TypeScript

```ts
<const T extends NonEmpty<AnyFrame>>(...frames: T): Frame<Frame.Row<T[number]>, Frame.Error<T[number]>, Frame.Services<T[number]>>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type AnyFrame = Query<object, null, unknown, unknown>;
```

### Другие пути импорта

- `import type { concat } from "@foldy/frame/adapter"` · `typeof concat`

## См. также

- [Соединение и сравнение](/foldy/ru/docs/combine.md)

- [Что пропустили при пересчёте?](/foldy/ru/docs/examples/frame/outer-reconciliation.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Принять выгрузку после сбоя](/foldy/ru/docs/examples/frame/concat.md)

[`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.dropDuplicates`](/foldy/ru/docs/reference/frame/Frame.dropDuplicates.md) · [`Query`](/foldy/ru/docs/reference/frame/adapter/Query.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L36)
