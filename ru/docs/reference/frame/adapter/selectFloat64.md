# selectFloat64

`@foldy/frame/adapter` · function

Строит проекцию выражений по входным значениям, приведённым к binary64. Выход — ленивый фрейм с динамическими именами столбцов.

```ts
import { selectFloat64 } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  rowExpressionScope, selectFloat64, type RowExpressionScope, type ScopedColumns,
} from "@foldy/frame/adapter"

const input: RowExpressionScope<{ x: number }> = rowExpressionScope()
const columns: ScopedColumns = {
  scope: input.scope, entries: [["y", input.fields.x.mul(2)]],
}
const plan = selectFloat64(Frame.fromRows([{ x: 2 }]), columns)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"y":4}]
```

## Поведение

Граница адаптера сохраняет ошибки и сервисы источника. Пропуски допустимы. В этой проекции конечность результата не проверяется. В точном локальном плане значения округляются перед вычислением. Для обычной типизированной проекции используйте `Frame.select`.

## TypeScript

```ts
<E, R>(input: Frame<object, E, R>, columns: ScopedColumns): Frame<Readonly<Record<string, unknown>>, E, R>
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md) · [`extendFloat64`](/foldy/ru/docs/reference/frame/adapter/extendFloat64.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L56)
